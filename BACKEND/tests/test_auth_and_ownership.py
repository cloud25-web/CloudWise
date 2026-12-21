import os
import sys
import unittest
from datetime import datetime, timedelta, timezone
from pathlib import Path
from unittest.mock import patch

import jwt
from fastapi import HTTPException
from fastapi.security import HTTPAuthorizationCredentials

BACKEND_DIR = Path(__file__).resolve().parent.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from main import (
    compare_saved_scenarios,
    create_scenario,
    edit_scenario,
    health,
    login,
    read_current_user,
    read_scenario,
    read_scenarios,
    remove_scenario,
    signup,
)
from schema.auth import UserLogin, UserSignup
from schema.workload import Workload
from services.auth import (
    DuplicateEmailError,
    create_access_token,
    decode_access_token,
    get_current_user,
    hash_password,
    verify_password,
)


def _sample_workload(name="Test App"):
    return Workload(
        application_name=name,
        users=100,
        storage_gb=20,
        data_out_gb=10,
        os_control_required=False,
        data_on_campus=False,
        traffic_curve=None,
        traffic_template="college_erp",
    )


class TestAuthAndOwnership(unittest.TestCase):
    def setUp(self):
        self._env_patch = patch.dict(
            os.environ,
            {
                "JWT_SECRET_KEY": "test-only-random-secret-key-for-unit-tests-1234567890",
                "JWT_ALGORITHM": "HS256",
                "JWT_ACCESS_TOKEN_EXPIRE_MINUTES": "60",
            },
        )
        self._env_patch.start()

    def tearDown(self):
        self._env_patch.stop()

    def test_password_hashing_and_verification(self):
        plain = "StrongPass123!"
        hashed = hash_password(plain)

        self.assertNotEqual(hashed, plain)
        self.assertTrue(hashed.startswith("$2"))
        self.assertTrue(verify_password(plain, hashed))
        self.assertFalse(verify_password("WrongPass!", hashed))
        self.assertFalse(verify_password("", hashed))

    def test_jwt_create_decode_and_expiry(self):
        token = create_access_token(42, "alice@example.com")
        payload = decode_access_token(token)

        self.assertEqual(payload["sub"], "42")
        self.assertEqual(payload["email"], "alice@example.com")
        self.assertIn("exp", payload)
        self.assertIn("iat", payload)

        # Expired token must fail decoding and return 401 in get_current_user
        expired = jwt.encode(
            {
                "sub": "42",
                "email": "alice@example.com",
                "exp": datetime.now(timezone.utc) - timedelta(minutes=5),
            },
            os.environ["JWT_SECRET_KEY"],
            algorithm="HS256",
        )
        with self.assertRaises(HTTPException) as ctx:
            get_current_user(HTTPAuthorizationCredentials(scheme="Bearer", credentials=expired))
        self.assertEqual(ctx.exception.status_code, 401)

    def test_get_current_user_rejects_missing_or_invalid_token(self):
        with self.assertRaises(HTTPException) as ctx:
            get_current_user(None)
        self.assertEqual(ctx.exception.status_code, 401)

        with self.assertRaises(HTTPException) as ctx:
            get_current_user(
                HTTPAuthorizationCredentials(scheme="Bearer", credentials="not-a-real-jwt")
            )
        self.assertEqual(ctx.exception.status_code, 401)

    def test_signup_login_and_duplicate_rejection(self):
        alice = {
            "id": 1,
            "name": "Alice",
            "email": "alice@example.com",
            "created_at": "2026-12-21T10:00:00",
        }

        with patch("main.create_user", return_value=alice):
            res = signup(
                UserSignup(name="  Alice  ", email="ALICE@Example.com", password="Password123!")
            )
        self.assertEqual(res["token_type"], "bearer")
        self.assertEqual(res["user"]["email"], "alice@example.com")
        self.assertNotIn("hashed_password", res["user"])
        self.assertEqual(decode_access_token(res["access_token"])["sub"], "1")

        # Duplicate email -> 409 Conflict
        with patch("main.create_user", side_effect=DuplicateEmailError("Duplicate")):
            with self.assertRaises(HTTPException) as ctx:
                signup(
                    UserSignup(name="Alice 2", email="alice@example.com", password="Password123!")
                )
        self.assertEqual(ctx.exception.status_code, 409)

        # Login succeeds
        with patch("main.authenticate_user", return_value=alice):
            login_res = login(UserLogin(email="alice@example.com", password="Password123!"))
        self.assertEqual(login_res["user"]["id"], 1)
        self.assertTrue(bool(login_res["access_token"]))

        # Wrong password -> 401
        with patch("main.authenticate_user", return_value=None):
            with self.assertRaises(HTTPException) as ctx:
                login(UserLogin(email="alice@example.com", password="WrongPassword!"))
        self.assertEqual(ctx.exception.status_code, 401)

    def test_get_current_user_returns_authenticated_user(self):
        alice = {
            "id": 1,
            "name": "Alice",
            "email": "alice@example.com",
            "created_at": "2026-12-21T10:00:00",
        }
        token = create_access_token(1, "alice@example.com")
        creds = HTTPAuthorizationCredentials(scheme="Bearer", credentials=token)

        with patch("services.auth.get_user_by_id", return_value=alice):
            current = get_current_user(creds)

        self.assertEqual(current, alice)
        self.assertEqual(read_current_user(current), alice)

    def test_scenario_endpoints_enforce_user_id_isolation(self):
        alice = {"id": 1, "name": "Alice", "email": "alice@example.com"}
        bob = {"id": 2, "name": "Bob", "email": "bob@example.com"}
        workload = _sample_workload("Alice App")
        alice_row = (
            10,
            "Alice App",
            100,
            20.0,
            10.0,
            False,
            False,
            None,
            "college_erp",
            "2026-12-21T10:00:00",
        )

        # In-memory store keyed by scenario id with owner user_id
        store = {}

        def fake_save(w, uid):
            sid = 10
            store[sid] = (uid, alice_row)
            return {"id": sid, "created_at": alice_row[9]}

        def fake_list(uid):
            return [row for owner, row in store.values() if owner == uid]

        def fake_get(sid, uid):
            entry = store.get(sid)
            if entry is None or entry[0] != uid:
                return None
            return entry[1]

        def fake_update(sid, w, uid):
            entry = store.get(sid)
            if entry is None or entry[0] != uid:
                return None
            updated_row = (
                sid,
                w.application_name,
                w.users,
                w.storage_gb,
                w.data_out_gb,
                w.os_control_required,
                w.data_on_campus,
                w.traffic_curve,
                w.traffic_template,
                alice_row[9],
            )
            store[sid] = (uid, updated_row)
            return updated_row

        def fake_delete(sid, uid):
            entry = store.get(sid)
            if entry is None or entry[0] != uid:
                return None
            del store[sid]
            return sid

        with (
            patch("main.save_scenario", side_effect=fake_save),
            patch("main.get_all_scenarios", side_effect=fake_list),
            patch("main.get_scenario_by_id", side_effect=fake_get),
            patch("main.update_scenario", side_effect=fake_update),
            patch("main.delete_scenario", side_effect=fake_delete),
            patch("services.scenario_comparison.get_scenario_by_id", side_effect=fake_get),
        ):
            # Alice creates & accesses her own scenario
            created = create_scenario(workload, current_user=alice)
            self.assertEqual(created["id"], 10)
            self.assertEqual(len(read_scenarios(current_user=alice)["scenarios"]), 1)
            self.assertEqual(read_scenario(10, current_user=alice)["scenario"][0], 10)

            # Bob cannot list, view, edit, compare, or delete Alice's scenario
            self.assertEqual(read_scenarios(current_user=bob)["scenarios"], [])
            with self.assertRaises(HTTPException) as ctx:
                read_scenario(10, current_user=bob)
            self.assertEqual(ctx.exception.status_code, 404)

            with self.assertRaises(HTTPException) as ctx:
                edit_scenario(10, _sample_workload("Hacked"), current_user=bob)
            self.assertEqual(ctx.exception.status_code, 404)

            with self.assertRaises(HTTPException) as ctx:
                compare_saved_scenarios(10, 10, current_user=bob)
            self.assertEqual(ctx.exception.status_code, 404)

            with self.assertRaises(HTTPException) as ctx:
                remove_scenario(10, current_user=bob)
            self.assertEqual(ctx.exception.status_code, 404)

            # Alice can still update, compare, and delete her own scenario
            updated = edit_scenario(10, _sample_workload("Alice Updated"), current_user=alice)
            self.assertEqual(updated["scenario"][1], "Alice Updated")
            compared = compare_saved_scenarios(10, 10, current_user=alice)
            self.assertEqual(compared["scenario_1"]["id"], 10)
            deleted = remove_scenario(10, current_user=alice)
            self.assertEqual(deleted["id"], 10)

    def test_existing_health_endpoint_unchanged(self):
        self.assertEqual(health()["status"], "healthy")


if __name__ == "__main__":
    unittest.main()

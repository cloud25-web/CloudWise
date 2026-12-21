import os
from datetime import datetime, timedelta, timezone

import bcrypt
import jwt
import psycopg
from dotenv import load_dotenv
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from database import get_db_connection

load_dotenv()

bearer_scheme = HTTPBearer(auto_error=False)


class DuplicateEmailError(Exception):
    """Raised when attempting to register an email that already exists."""


def _get_jwt_secret() -> str:
    secret = os.getenv("JWT_SECRET_KEY")
    if not secret:
        raise RuntimeError("JWT_SECRET_KEY is not configured")
    return secret


def _get_jwt_algorithm() -> str:
    return os.getenv("JWT_ALGORITHM", "HS256")


def _get_token_expire_minutes() -> int:
    raw = os.getenv("JWT_ACCESS_TOKEN_EXPIRE_MINUTES", "60")
    try:
        minutes = int(raw)
        return minutes if minutes > 0 else 60
    except ValueError:
        return 60


def hash_password(plain_password: str) -> str:
    password_bytes = plain_password.encode("utf-8")
    salt = bcrypt.gensalt()
    return bcrypt.hashpw(password_bytes, salt).decode("utf-8")


def verify_password(plain_password: str, hashed_password: str) -> bool:
    if not plain_password or not hashed_password:
        return False
    try:
        return bcrypt.checkpw(
            plain_password.encode("utf-8"),
            hashed_password.encode("utf-8"),
        )
    except (ValueError, TypeError):
        return False


def create_access_token(user_id: int, email: str) -> str:
    secret = _get_jwt_secret()
    algorithm = _get_jwt_algorithm()
    expire_minutes = _get_token_expire_minutes()

    now = datetime.now(timezone.utc)
    payload = {
        "sub": str(user_id),
        "email": email,
        "iat": now,
        "exp": now + timedelta(minutes=expire_minutes),
    }
    return jwt.encode(payload, secret, algorithm=algorithm)


def decode_access_token(token: str) -> dict:
    secret = _get_jwt_secret()
    algorithm = _get_jwt_algorithm()
    return jwt.decode(token, secret, algorithms=[algorithm])


def _row_to_user(row) -> dict:
    return {
        "id": row[0],
        "name": row[1],
        "email": row[2],
        "created_at": row[3],
    }


def create_user(name: str, email: str, password: str) -> dict:
    normalized_email = email.strip().lower()
    hashed_password = hash_password(password)

    connection = get_db_connection()

    try:
        with connection.cursor() as cursor:
            cursor.execute("""
                INSERT INTO users (name, email, hashed_password)
                VALUES (%s, %s, %s)
                RETURNING id, name, email, created_at
            """, (name.strip(), normalized_email, hashed_password))

            created = cursor.fetchone()
            connection.commit()
            return _row_to_user(created)

    except psycopg.errors.UniqueViolation:
        connection.rollback()
        raise DuplicateEmailError("An account with this email already exists")

    except psycopg.Error:
        connection.rollback()
        raise RuntimeError("Could not create user in the database")

    finally:
        connection.close()


def get_user_by_id(user_id: int) -> dict | None:
    connection = get_db_connection()

    try:
        with connection.cursor() as cursor:
            cursor.execute("""
                SELECT id, name, email, created_at
                FROM users
                WHERE id = %s
            """, (user_id,))

            row = cursor.fetchone()
            return _row_to_user(row) if row is not None else None

    finally:
        connection.close()


def authenticate_user(email: str, password: str) -> dict | None:
    normalized_email = email.strip().lower()
    connection = get_db_connection()

    try:
        with connection.cursor() as cursor:
            cursor.execute("""
                SELECT id, name, email, hashed_password, created_at
                FROM users
                WHERE email = %s
            """, (normalized_email,))

            row = cursor.fetchone()
            if row is None:
                return None

            if not verify_password(password, row[3]):
                return None

            return {
                "id": row[0],
                "name": row[1],
                "email": row[2],
                "created_at": row[4],
            }

    finally:
        connection.close()


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
) -> dict:
    unauthorized = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Authentication required or token is invalid",
        headers={"WWW-Authenticate": "Bearer"},
    )

    if credentials is None or credentials.scheme.lower() != "bearer" or not credentials.credentials:
        raise unauthorized

    try:
        payload = decode_access_token(credentials.credentials)
    except RuntimeError as error:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(error),
        )
    except jwt.PyJWTError:
        raise unauthorized

    sub = payload.get("sub")
    if sub is None:
        raise unauthorized

    try:
        user_id = int(sub)
    except (TypeError, ValueError):
        raise unauthorized

    try:
        user = get_user_by_id(user_id)
    except RuntimeError as error:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(error),
        )

    if user is None:
        raise unauthorized

    return user

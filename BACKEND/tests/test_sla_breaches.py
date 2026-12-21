import sys
import unittest
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from main import get_elasticity
from schema.workload import Workload
from services.elasticity import (
    simulate_elasticity,
    simulate_paas_elasticity,
    summarize_sla_breaches,
)
from utils.traffic import TRAFFIC_TEMPLATES


class TestSlaBreachReporting(unittest.TestCase):
    def test_sudden_spike_iaas_vs_paas_breach_hours(self):
        # 50 RPS fits in 1 instance for all tiers; 500 RPS spikes far above 1 instance.
        traffic = [50, 500, 500, 500, 500, 500, 50]

        small = simulate_elasticity(traffic, 100)   # 70 RPS effective
        medium = simulate_elasticity(traffic, 200)  # 140 RPS effective
        large = simulate_elasticity(traffic, 400)   # 280 RPS effective
        paas = simulate_paas_elasticity(traffic)    # 105 RPS effective, +1/hr max

        # IaaS jumps to required count after 1-hour delay -> only hour 1 breaches
        for series in (small, medium, large):
            summary = summarize_sla_breaches(series)
            self.assertEqual(summary["breach_hours"], [1])
            self.assertEqual(summary["total_breach_hours"], 1)
            self.assertTrue(all(entry["sla_breach"] == (not entry["handled"]) for entry in series))

        # PaaS adds 1 instance per hour -> breaches at hours 1, 2, 3, and 4
        paas_summary = summarize_sla_breaches(paas)
        self.assertEqual(paas_summary["breach_hours"], [1, 2, 3, 4])
        self.assertEqual(paas_summary["total_breach_hours"], 4)
        self.assertTrue(all(entry["sla_breach"] == (not entry["handled"]) for entry in paas))

    def test_exact_70_percent_boundary_is_not_a_breach(self):
        # At 70% target utilisation: Small=70, Medium=140, Large=280, PaaS=105
        self.assertEqual(
            summarize_sla_breaches(simulate_elasticity([70, 70], 100)),
            {"breach_hours": [], "total_breach_hours": 0},
        )
        self.assertEqual(
            summarize_sla_breaches(simulate_elasticity([70.1, 70], 100)),
            {"breach_hours": [0], "total_breach_hours": 1},
        )
        self.assertEqual(
            summarize_sla_breaches(simulate_paas_elasticity([105, 105])),
            {"breach_hours": [], "total_breach_hours": 0},
        )
        self.assertEqual(
            summarize_sla_breaches(simulate_paas_elasticity([105.1, 105])),
            {"breach_hours": [0], "total_breach_hours": 1},
        )

    def test_no_breaches_on_low_sustained_traffic(self):
        traffic = [10] * 24
        for series in (
            simulate_elasticity(traffic, 100),
            simulate_elasticity(traffic, 200),
            simulate_elasticity(traffic, 400),
            simulate_paas_elasticity(traffic),
        ):
            self.assertEqual(
                summarize_sla_breaches(series),
                {"breach_hours": [], "total_breach_hours": 0},
            )

    def test_empty_curve(self):
        self.assertEqual(
            summarize_sla_breaches(simulate_elasticity([], 100)),
            {"breach_hours": [], "total_breach_hours": 0},
        )

    def test_endpoint_returns_sla_breaches_for_all_four_options(self):
        curve = [50] + [500] * 5 + [50] * 18
        workload = Workload(
            application_name="SLA Test",
            users=100,
            storage_gb=10,
            data_out_gb=10,
            os_control_required=False,
            data_on_campus=False,
            traffic_curve=curve,
            traffic_template=None,
        )

        response = get_elasticity(workload)
        self.assertIn("sla_breaches", response)
        for key in ("small_vm", "medium_vm", "large_vm", "paas"):
            self.assertIn(key, response)
            self.assertIn(key, response["sla_breaches"])
            summary = response["sla_breaches"][key]
            expected_hours = [e["hour"] for e in response[key] if e["sla_breach"]]
            self.assertEqual(summary["breach_hours"], expected_hours)
            self.assertEqual(summary["total_breach_hours"], len(expected_hours))

        self.assertEqual(response["sla_breaches"]["small_vm"]["total_breach_hours"], 1)
        self.assertEqual(response["sla_breaches"]["paas"]["breach_hours"], [1, 2, 3, 4])
        self.assertEqual(response["sla_breaches"]["paas"]["total_breach_hours"], 4)

    def test_templates_consistency(self):
        for name in ("college_erp", "food_delivery"):
            curve = TRAFFIC_TEMPLATES[name]
            workload = Workload(
                application_name=name,
                users=100,
                storage_gb=10,
                data_out_gb=10,
                os_control_required=False,
                data_on_campus=False,
                traffic_curve=None,
                traffic_template=name,
            )
            response = get_elasticity(workload)
            for key in ("small_vm", "medium_vm", "large_vm", "paas"):
                series = response[key]
                self.assertEqual(len(series), 24)
                for entry in series:
                    self.assertEqual(
                        entry["sla_breach"],
                        entry["traffic"] > entry["available_capacity"],
                    )
                    self.assertEqual(entry["sla_breach"], not entry["handled"])
                expected = [e["hour"] for e in series if e["sla_breach"]]
                self.assertEqual(response["sla_breaches"][key]["breach_hours"], expected)
                self.assertEqual(
                    response["sla_breaches"][key]["total_breach_hours"],
                    len(expected),
                )


if __name__ == "__main__":
    unittest.main()

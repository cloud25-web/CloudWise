import sys
import unittest
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from config.settings import DAYS_PER_MONTH, PAAS_CAPACITY, PAAS_PRICE, TARGET_UTILISATION
from services.cost_calculator import (
    calculate_instances,
    calculate_paas_cost,
    simulate_instances,
    simulate_paas_instances,
)
from services.elasticity import simulate_elasticity, simulate_paas_elasticity
from utils.traffic import TRAFFIC_TEMPLATES


class TestPaasScaling(unittest.TestCase):
    def test_sudden_spike_from_1_to_5_scales_one_instance_per_hour(self):
        # PaaS effective capacity = 150 * 0.70 = 105 RPS per instance
        # 50 RPS -> 1 required instance; 500 RPS -> ceil(500 / 105) = 5 required instances
        traffic = [50, 500, 500, 500, 500, 500, 500]

        required = [calculate_instances(r, PAAS_CAPACITY) for r in traffic]
        self.assertEqual(required, [1, 5, 5, 5, 5, 5, 5])

        active = simulate_paas_instances(traffic)
        self.assertEqual(active, [1, 1, 2, 3, 4, 5, 5])

    def test_iaas_scaling_remains_unchanged_on_sudden_spike(self):
        traffic = [50, 500, 500, 500, 500, 500, 500]

        iaas_active = simulate_instances(traffic, PAAS_CAPACITY)
        self.assertEqual(iaas_active, [1, 1, 5, 5, 5, 5, 5])

    def test_sustained_demand(self):
        low_traffic = [50, 80, 100, 105, 60]
        self.assertEqual(simulate_paas_instances(low_traffic), [1, 1, 1, 1, 1])

        # Starts at 300 RPS -> 3 required instances sustained from hour 0
        high_traffic = [300, 300, 300, 300, 300]
        self.assertEqual(simulate_paas_instances(high_traffic), [1, 2, 3, 3, 3])

    def test_falling_demand_scales_down_immediately(self):
        # Spikes to 5 required, reaches 5, then drops directly to 1 required
        traffic = [50, 500, 500, 500, 500, 500, 50, 50]
        self.assertEqual(simulate_paas_instances(traffic), [1, 1, 2, 3, 4, 5, 1, 1])

    def test_falling_demand_mid_ramp_stops_without_overshoot(self):
        # Hour 1 & 2 demand 5 instances, then Hour 3 drops to 2 required (200 RPS)
        traffic = [50, 500, 500, 200, 200, 50]
        self.assertEqual(simulate_paas_instances(traffic), [1, 1, 2, 2, 2, 1])

    def test_zero_traffic_maintains_minimum_one_instance(self):
        self.assertEqual(simulate_paas_instances([0, 0, 0, 0]), [1, 1, 1, 1])

    def test_empty_traffic_curve(self):
        self.assertEqual(simulate_paas_instances([]), [])

    def test_paas_cost_uses_corrected_hourly_instances(self):
        traffic = [50, 500, 500, 500, 500, 500, 50]
        expected_instances = [1, 1, 2, 3, 4, 5, 1]
        expected_cost = sum(expected_instances) * PAAS_PRICE * DAYS_PER_MONTH

        self.assertEqual(simulate_paas_instances(traffic), expected_instances)
        self.assertEqual(calculate_paas_cost(traffic), expected_cost)

        # Ensure it differs from jump-scaling IaaS logic
        jump_cost = sum(simulate_instances(traffic, PAAS_CAPACITY)) * PAAS_PRICE * DAYS_PER_MONTH
        self.assertLess(expected_cost, jump_cost)

    def test_paas_elasticity_matches_one_at_a_time_scaling(self):
        traffic = [50, 500, 500, 500, 500, 500, 50]
        results = simulate_paas_elasticity(traffic)
        effective_capacity = PAAS_CAPACITY * TARGET_UTILISATION

        self.assertEqual([r["active_instances"] for r in results], [1, 1, 2, 3, 4, 5, 1])
        self.assertEqual([r["required_instances"] for r in results], [1, 5, 5, 5, 5, 5, 1])
        self.assertEqual(
            [r["available_capacity"] for r in results],
            [i * effective_capacity for i in [1, 1, 2, 3, 4, 5, 1]],
        )
        self.assertEqual(
            [r["handled"] for r in results],
            [True, False, False, False, False, True, True],
        )

    def test_iaas_elasticity_default_simulator_unchanged(self):
        traffic = [50, 500, 500, 500, 500, 500, 50]
        results = simulate_elasticity(traffic, 100)
        self.assertEqual(
            [r["active_instances"] for r in results],
            simulate_instances(traffic, 100),
        )

    def test_existing_templates(self):
        for name in ["college_erp", "food_delivery"]:
            curve = TRAFFIC_TEMPLATES[name]
            instances = simulate_paas_instances(curve)
            self.assertEqual(len(instances), 24)
            self.assertTrue(all(i >= 1 for i in instances))
            for prev_inst, next_inst in zip(instances, instances[1:]):
                self.assertLessEqual(next_inst - prev_inst, 1)
            self.assertEqual(
                calculate_paas_cost(curve),
                sum(instances) * PAAS_PRICE * DAYS_PER_MONTH,
            )


if __name__ == "__main__":
    unittest.main()

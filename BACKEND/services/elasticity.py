from config.settings import (
    TARGET_UTILISATION,
    MIN_INSTANCES
)

from services.cost_calculator import (
    calculate_instances,
    simulate_instances
)


def simulate_elasticity(traffic_curve, capacity):

    active_instances = simulate_instances(
        traffic_curve, capacity
    )

    results = []

    effective_capacity = capacity * TARGET_UTILISATION

    for hour, requests in enumerate(traffic_curve):

        instances = active_instances[hour]

        available_capacity = (
            instances * effective_capacity
        )

        required_instances = calculate_instances(
            requests, capacity
        )

        results.append({
            "hour": hour,
            "traffic": requests,
            "required_instances": required_instances,
            "active_instances": instances,
            "available_capacity": available_capacity,
            "handled": requests <= available_capacity
        })

    return results
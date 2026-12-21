from config.settings import (
    TARGET_UTILISATION,
    MIN_INSTANCES,
    PAAS_CAPACITY
)

from services.cost_calculator import (
    calculate_instances,
    simulate_instances,
    simulate_paas_instances
)


def simulate_elasticity(traffic_curve, capacity, simulator=simulate_instances):

    active_instances = simulator(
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

        handled = requests <= available_capacity

        results.append({
            "hour": hour,
            "traffic": requests,
            "required_instances": required_instances,
            "active_instances": instances,
            "available_capacity": available_capacity,
            "handled": handled,
            "sla_breach": not handled
        })

    return results


def summarize_sla_breaches(simulation_results):

    breach_hours = [
        entry["hour"]
        for entry in simulation_results
        if entry["sla_breach"]
    ]

    return {
        "breach_hours": breach_hours,
        "total_breach_hours": len(breach_hours)
    }


def simulate_paas_elasticity(traffic_curve):

    return simulate_elasticity(
        traffic_curve,
        PAAS_CAPACITY,
        simulator=simulate_paas_instances
    )
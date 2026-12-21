from config.settings import (
    STORAGE_PRICE,
    DATA_TRANSFER_PRICE,
    VM_PRICES,
    VM_CAPACITY,
    TARGET_UTILISATION,
    MIN_INSTANCES
)
import math

from config.settings import DAYS_PER_MONTH

from config.settings import RESERVED_DISCOUNT, HOURS_PER_MONTH

from config.settings import PAAS_PRICE, PAAS_CAPACITY

from config.settings import SAAS_PRICE_PER_USER

from config.settings import (
    ON_PREMISE_COST,
    ON_PREMISE_MONTHLY_MAINTENANCE,
    ON_PREMISE_LIFESPAN,
    ON_PREMISE_CAPACITY
)

def calculate_all_costs(workload):

    traffic = workload.get_traffic_curve()

    storage_cost = calculate_storage_cost(workload.storage_gb)
    transfer_cost = calculate_transfer_cost(workload.data_out_gb)

    iaas_costs = {}

    for vm_size in ["small", "medium", "large"]:

        on_demand = calculate_iaas_compute_cost(
            traffic, vm_size
        )

        reserved = calculate_reserved_iaas_cost(
            traffic, vm_size
        )

        iaas_costs[vm_size] = {
            "on_demand": {
                "compute": on_demand,
                "storage": storage_cost,
                "data_transfer": transfer_cost,
                "total": on_demand + storage_cost + transfer_cost
            },

            "reserved": {
                "compute": reserved,
                "storage": storage_cost,
                "data_transfer": transfer_cost,
                "total": reserved + storage_cost + transfer_cost
            }
        }

    paas = calculate_paas_cost(traffic)
    saas = calculate_saas_cost(workload.users)
    on_premise = calculate_on_premise_cost(traffic)

    return {
        "iaas_comparison": iaas_costs,

        "paas": {
            "compute": paas,
            "storage": storage_cost,
            "data_transfer": transfer_cost,
            "total": paas + storage_cost + transfer_cost
        },

        "saas": {
            "subscription": saas,
            "total": saas
        },

        "on_premise": {
            "compute": on_premise,
            "storage": storage_cost,
            "data_transfer": transfer_cost,
            "total": on_premise + storage_cost + transfer_cost
        }
    }


def calculate_on_premise_cost(traffic_curve):

    # Monthly hardware cost (spread over 36 months)
    hardware_monthly = ON_PREMISE_COST / ON_PREMISE_LIFESPAN

    # Monthly power and maintenance
    maintenance = ON_PREMISE_MONTHLY_MAINTENANCE

    # Check whether the infrastructure can handle peak traffic
    peak_traffic = max(traffic_curve)

    required_instances = calculate_instances(
        peak_traffic,
        ON_PREMISE_CAPACITY
    )

    if required_instances > 1:
        hardware_monthly *= required_instances

    total_cost = hardware_monthly + maintenance

    return total_cost


def calculate_saas_cost(users):

    monthly_cost = users * SAAS_PRICE_PER_USER

    return monthly_cost


def calculate_paas_cost(traffic_curve):

    hourly_instances = simulate_paas_instances(
        traffic_curve, PAAS_CAPACITY
    )

    total_hourly_cost = sum(
        instances * PAAS_PRICE
        for instances in hourly_instances
    )

    monthly_cost = total_hourly_cost * DAYS_PER_MONTH

    return monthly_cost


def calculate_reserved_iaas_cost(traffic_curve, vm_size):

    capacity = VM_CAPACITY[vm_size]
    hourly_price = VM_PRICES[vm_size]

    peak_instances = max(
        calculate_instances(requests, capacity)
        for requests in traffic_curve
    )

    discounted_price = hourly_price * (1 - RESERVED_DISCOUNT)

    monthly_cost = (
        peak_instances
        * discounted_price
        * HOURS_PER_MONTH
    )

    return monthly_cost


def calculate_iaas_compute_cost(traffic_curve, vm_size):

    capacity = VM_CAPACITY[vm_size]
    hourly_price = VM_PRICES[vm_size]

    hourly_instances = simulate_instances(
        traffic_curve, capacity
    )

    total_hourly_cost = sum(
        instances * hourly_price
        for instances in hourly_instances
    )

    monthly_cost = total_hourly_cost * DAYS_PER_MONTH

    return monthly_cost



def calculate_storage_cost(storage_gb):
    return storage_gb * STORAGE_PRICE


def calculate_transfer_cost(data_out_gb):
    return data_out_gb * DATA_TRANSFER_PRICE

def calculate_instances(requests_per_second, capacity):

    effective_capacity = capacity * TARGET_UTILISATION

    instances = math.ceil(requests_per_second / effective_capacity)

    return max(instances, MIN_INSTANCES)


def simulate_instances(traffic_curve, capacity):

    active_instances = MIN_INSTANCES
    hourly_instances = []

    for requests in traffic_curve:

        required = calculate_instances(requests, capacity)

        # Scale down immediately if demand decreases
        if required < active_instances:
            active_instances = required

        # Current hour uses currently active instances
        hourly_instances.append(active_instances)

        # Scale up only for the next hour
        if required > active_instances:
            active_instances = required

    return hourly_instances


def simulate_paas_instances(traffic_curve, capacity=PAAS_CAPACITY):

    active_instances = MIN_INSTANCES
    hourly_instances = []

    for requests in traffic_curve:

        required = calculate_instances(requests, capacity)

        # Scale down immediately if demand decreases
        if required < active_instances:
            active_instances = required

        # Current hour uses currently active instances
        hourly_instances.append(active_instances)

        # PaaS adds at most one instance per hour, effective from the next hour
        if required > active_instances:
            active_instances += 1

    return hourly_instances
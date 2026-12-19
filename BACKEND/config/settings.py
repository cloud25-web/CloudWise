
# CloudWise - ABES Cloud Configuration

# System Parameters
TARGET_UTILISATION = 0.70
MIN_INSTANCES = 1
SCALE_UP_DELAY = 1
HOURS_PER_MONTH = 720
DAYS_PER_MONTH = 30

# IaaS Pricing (per hour)
VM_PRICES = {
    "small": 4,
    "medium": 8,
    "large": 16
}

# IaaS Instance Capacity (requests per second)
VM_CAPACITY = {
    "small": 100,
    "medium": 200,
    "large": 400
}

# Reserved IaaS Discount
RESERVED_DISCOUNT = 0.40

# PaaS
PAAS_PRICE = 6
PAAS_CAPACITY = 150

# SaaS
SAAS_PRICE_PER_USER = 150

# On-Premise
ON_PREMISE_COST = 240000
ON_PREMISE_MONTHLY_MAINTENANCE = 3000
ON_PREMISE_LIFESPAN = 36
ON_PREMISE_CAPACITY = 400

# Additional Costs
STORAGE_PRICE = 2
DATA_TRANSFER_PRICE = 5

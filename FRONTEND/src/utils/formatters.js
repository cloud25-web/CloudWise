/**
 * Format a numeric value as Indian Rupees (₹).
 * Whole rupee amounts display without decimals (e.g. ₹750);
 * fractional amounts preserve 2 decimal places (e.g. ₹752.50).
 */
export function formatINR(value, maximumFractionDigits) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return '—'
  }
  const num = Number(value)
  const hasFraction = Math.abs(num - Math.trunc(num)) > 1e-9
  const maxDigits = maximumFractionDigits ?? (hasFraction ? 2 : 0)
  const minDigits = maximumFractionDigits === undefined && hasFraction ? 2 : 0

  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: maxDigits,
    minimumFractionDigits: minDigits,
  }).format(num)
}

/**
 * Compact INR formatting for Recharts Y-axis ticks.
 */
export function formatCompactINR(value) {
  const num = Number(value)
  if (Number.isNaN(num)) return '₹0'
  if (num >= 10000000) return `₹${(num / 10000000).toFixed(1)}Cr`
  if (num >= 100000) return `₹${(num / 100000).toFixed(1)}L`
  if (num >= 1000) return `₹${(num / 1000).toFixed(num % 1000 === 0 ? 0 : 1)}k`
  return `₹${Math.round(num)}`
}

export function formatHour(hour) {
  const h = String(hour).padStart(2, '0')
  return `${h}:00`
}

export function formatDateTime(timestamp) {
  if (!timestamp) return '—'
  const date = new Date(timestamp)
  if (Number.isNaN(date.getTime())) return String(timestamp)
  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date)
}

export const TEMPLATE_LABELS = {
  college_erp: 'College ERP',
  food_delivery: 'Food Delivery',
}

export function getTrafficSourceLabel(workload) {
  if (!workload) return '—'
  if (workload.traffic_template) {
    return TEMPLATE_LABELS[workload.traffic_template] || workload.traffic_template
  }
  return 'Custom 24-Hour Curve'
}

export const VM_META = {
  small: {
    key: 'small',
    elasticityKey: 'small_vm',
    label: 'Small VM',
    capacity: 100,
    effectiveCapacity: 70,
    hourlyRate: 4,
    description: '100 RPS capacity · ₹4/hr',
  },
  medium: {
    key: 'medium',
    elasticityKey: 'medium_vm',
    label: 'Medium VM',
    capacity: 200,
    effectiveCapacity: 140,
    hourlyRate: 8,
    description: '200 RPS capacity · ₹8/hr',
  },
  large: {
    key: 'large',
    elasticityKey: 'large_vm',
    label: 'Large VM',
    capacity: 400,
    effectiveCapacity: 280,
    hourlyRate: 16,
    description: '400 RPS capacity · ₹16/hr',
  },
}

/**
 * Derive reserved instance sizing strictly from the actual backend elasticity
 * simulation (`POST /api/elasticity`) and cost response (`POST /api/cost/compare`).
 * Never hardcodes instance counts or peak traffic.
 */
export function getReservedSizing(elasticity, costs, vmSize = 'small') {
  const meta = VM_META[vmSize]
  const reservedCost = costs?.iaas_comparison?.[vmSize]?.reserved
  const series = elasticity?.[meta?.elasticityKey]

  if (!meta || !reservedCost || !Array.isArray(series) || series.length === 0) {
    return null
  }

  const peakInstances = Math.max(...series.map((point) => Number(point.required_instances ?? 0)))
  const peakTraffic = Math.max(...series.map((point) => Number(point.traffic ?? 0)))
  if (peakInstances <= 0) return null

  const totalCompute = Number(reservedCost.compute ?? 0)
  const perInstanceMonthly = totalCompute / peakInstances
  const discountedHourlyRate = perInstanceMonthly / 720
  const effectiveCapacity = Number(series[0]?.available_capacity ?? 0) / Number(series[0]?.active_instances || 1)

  return {
    vmSize,
    label: meta.label,
    hourlyRate: meta.hourlyRate,
    discountedHourlyRate,
    effectiveCapacity: effectiveCapacity > 0 ? effectiveCapacity : meta.effectiveCapacity,
    nominalCapacity: meta.capacity,
    peakTraffic,
    peakInstances,
    perInstanceMonthly,
    totalCompute,
    storage: Number(reservedCost.storage ?? 0),
    dataTransfer: Number(reservedCost.data_transfer ?? 0),
    total: Number(reservedCost.total ?? 0),
    hoursPerMonth: 720,
    discountPercent: 40,
  }
}

/**
 * Transform the exact backend POST /api/cost/compare payload into the 5 pricing options
 * for display. Does not perform any pricing calculation — only maps backend fields.
 */
export function buildFiveOptionRows(costs, vmSize = 'small', elasticity = null) {
  if (!costs?.iaas_comparison?.[vmSize]) return []

  const iaas = costs.iaas_comparison[vmSize]
  const paas = costs.paas
  const saas = costs.saas
  const onPrem = costs.on_premise
  const reservedSizing = getReservedSizing(elasticity, costs, vmSize)

  const rows = [
    {
      id: 'on_demand_iaas',
      label: 'On-demand IaaS',
      shortLabel: 'On-demand',
      detail: `${VM_META[vmSize].label} (${VM_META[vmSize].capacity} RPS)`,
      compute: Number(iaas.on_demand.compute ?? 0),
      storage: Number(iaas.on_demand.storage ?? 0),
      dataTransfer: Number(iaas.on_demand.data_transfer ?? 0),
      total: Number(iaas.on_demand.total ?? 0),
      isSubscription: false,
    },
    {
      id: 'reserved_iaas',
      label: 'Reserved IaaS',
      shortLabel: 'Reserved',
      detail: reservedSizing
        ? `${reservedSizing.peakInstances} ${VM_META[vmSize].label}${reservedSizing.peakInstances === 1 ? '' : 's'} × ${formatINR(reservedSizing.perInstanceMonthly)}/mo · 40% off · 720 hrs`
        : `${VM_META[vmSize].label} · 40% discount · 720 hrs`,
      compute: Number(iaas.reserved.compute ?? 0),
      storage: Number(iaas.reserved.storage ?? 0),
      dataTransfer: Number(iaas.reserved.data_transfer ?? 0),
      total: Number(iaas.reserved.total ?? 0),
      isSubscription: false,
    },
    {
      id: 'paas',
      label: 'PaaS',
      shortLabel: 'PaaS',
      detail: 'Managed platform (150 RPS)',
      compute: Number(paas.compute ?? 0),
      storage: Number(paas.storage ?? 0),
      dataTransfer: Number(paas.data_transfer ?? 0),
      total: Number(paas.total ?? 0),
      isSubscription: false,
    },
    {
      id: 'saas',
      label: 'SaaS',
      shortLabel: 'SaaS',
      detail: 'Per-user subscription (₹150/user)',
      compute: Number(saas.subscription ?? 0),
      storage: 0,
      dataTransfer: 0,
      total: Number(saas.total ?? 0),
      isSubscription: true,
    },
    {
      id: 'on_premise',
      label: 'On-premise',
      shortLabel: 'On-premise',
      detail: 'Amortised hardware + maintenance',
      compute: Number(onPrem.compute ?? 0),
      storage: Number(onPrem.storage ?? 0),
      dataTransfer: Number(onPrem.data_transfer ?? 0),
      total: Number(onPrem.total ?? 0),
      isSubscription: false,
    },
  ]

  const minTotal = Math.min(...rows.map((r) => r.total))
  return rows.map((row) => ({
    ...row,
    isCheapest: row.total === minTotal,
  }))
}

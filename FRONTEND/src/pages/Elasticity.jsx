import { useState } from 'react'
import {
  ComposedChart,
  Area,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts'
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Gauge,
  Layers,
  TrendingUp,
} from 'lucide-react'
import AlertBanner from '../components/AlertBanner'
import EmptyState from '../components/EmptyState'
import StatCard from '../components/StatCard'
import { useWorkload } from '../context/WorkloadContext'
import { formatHour, VM_META } from '../utils/formatters'

const ELASTICITY_OPTIONS = {
  small: {
    ...VM_META.small,
    shortLabel: 'Small VM',
    category: 'IaaS',
    color: '#80A77F',
    scalingRule: 'Scales to required instances after a 1-hour delay',
  },
  medium: {
    ...VM_META.medium,
    shortLabel: 'Medium VM',
    category: 'IaaS',
    color: '#5F855E',
    scalingRule: 'Scales to required instances after a 1-hour delay',
  },
  large: {
    ...VM_META.large,
    shortLabel: 'Large VM',
    category: 'IaaS',
    color: '#292B28',
    scalingRule: 'Scales to required instances after a 1-hour delay',
  },
  paas: {
    key: 'paas',
    elasticityKey: 'paas',
    label: 'PaaS',
    shortLabel: 'PaaS',
    category: 'Managed Platform',
    capacity: 150,
    effectiveCapacity: 105,
    hourlyRate: 6,
    description: '150 RPS capacity · ₹6/hr',
    color: '#B45B40',
    scalingRule: 'Adds at most 1 instance per hour with a 1-hour delay',
  },
}

const OPTION_KEYS = ['small', 'medium', 'large', 'paas']

function CapacityTooltip({ active, payload }) {
  if (!active || !payload?.length) return null
  const row = payload[0].payload
  return (
    <div className="rounded-xl border border-[#D9A18C] bg-white p-3.5 text-xs shadow-lg">
      <div className="flex items-center justify-between gap-4">
        <p className="font-bold text-[#292B28]">{row.hourLabel}</p>
        <span
          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
            row.isBreach
              ? 'bg-[#B45B40]/15 text-[#974830]'
              : 'bg-[#E8EFE5] text-[#3F5F3E]'
          }`}
        >
          {row.isBreach ? 'SLA Breach' : 'Handled'}
        </span>
      </div>
      <div className="mt-2 space-y-1">
        <div className="flex justify-between gap-5">
          <span className="text-[#292B28]/65">Traffic</span>
          <span className="font-semibold text-[#292B28]">{row.traffic} RPS</span>
        </div>
        <div className="flex justify-between gap-5">
          <span className="text-[#292B28]/65">Available Capacity</span>
          <span className="font-semibold text-[#5F855E]">
            {row.available_capacity} RPS
          </span>
        </div>
        <div className="flex justify-between gap-5">
          <span className="text-[#292B28]/65">Active / Required</span>
          <span className="font-semibold text-[#B45B40]">
            {row.active_instances} / {row.required_instances} instances
          </span>
        </div>
      </div>
    </div>
  )
}

function InstancesTooltip({ active, payload }) {
  if (!active || !payload?.length) return null
  const row = payload[0].payload
  return (
    <div className="rounded-xl border border-[#D9A18C] bg-white p-3.5 text-xs shadow-lg">
      <p className="font-bold text-[#292B28]">{row.hourLabel}</p>
      <div className="mt-2 space-y-1">
        <div className="flex justify-between gap-5">
          <span className="text-[#292B28]/65">Required Instances</span>
          <span className="font-semibold text-[#B45B40]">{row.required_instances}</span>
        </div>
        <div className="flex justify-between gap-5">
          <span className="text-[#292B28]/65">Active Instances</span>
          <span className="font-semibold text-[#5F855E]">{row.active_instances}</span>
        </div>
        <div className="flex justify-between gap-5">
          <span className="text-[#292B28]/65">Traffic</span>
          <span className="font-semibold text-[#292B28]">{row.traffic} RPS</span>
        </div>
      </div>
    </div>
  )
}

function ComparisonTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-xl border border-[#D9A18C] bg-white p-3.5 text-xs shadow-lg">
      <p className="font-bold text-[#292B28]">{label}</p>
      <div className="mt-2 space-y-1">
        {payload.map((entry) => (
          <div key={entry.dataKey} className="flex justify-between gap-5">
            <span className="font-semibold" style={{ color: entry.color }}>
              {entry.name}
            </span>
            <span className="font-bold text-[#292B28]">
              {entry.value} {entry.value === 1 ? 'instance' : 'instances'}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

function Elasticity() {
  const { analysis, selectedVmSize, setSelectedVmSize } = useWorkload()
  const [selectedOption, setSelectedOption] = useState(selectedVmSize || 'small')

  if (!analysis?.elasticity) {
    return (
      <div className="animate-fade-in">
        <EmptyState
          icon={Activity}
          title="No elasticity simulation yet"
          description="Submit a workload in New Analysis to inspect 24-hour instance scaling, effective capacity, and the one-hour scale-up delay."
        />
      </div>
    )
  }

  const handleSelectOption = (key) => {
    setSelectedOption(key)
    if (key !== 'paas') {
      setSelectedVmSize(key)
    }
  }

  const optionMeta = ELASTICITY_OPTIONS[selectedOption] || ELASTICITY_OPTIONS.small
  const rawSeries = Array.isArray(analysis.elasticity[optionMeta.elasticityKey])
    ? analysis.elasticity[optionMeta.elasticityKey]
    : []
  const hasPaasData =
    Array.isArray(analysis.elasticity.paas) && analysis.elasticity.paas.length > 0
  const backendSlaSummary = analysis.elasticity.sla_breaches || null
  const data = rawSeries.map((point) => ({
    ...point,
    hourLabel: formatHour(point.hour),
    lagGap: point.required_instances > point.active_instances,
    isBreach:
      typeof point.sla_breach === 'boolean' ? point.sla_breach : !point.handled,
  }))

  const peakTraffic = data.length ? Math.max(...data.map((d) => d.traffic)) : 0
  const peakActive = data.length ? Math.max(...data.map((d) => d.active_instances)) : 0
  const peakRequired = data.length ? Math.max(...data.map((d) => d.required_instances)) : 0
  const selectedBreachSummary = backendSlaSummary?.[optionMeta.elasticityKey] ?? null
  const breachHourNumbers = selectedBreachSummary
    ? selectedBreachSummary.breach_hours
    : data.filter((d) => d.isBreach).map((d) => d.hour)
  const breachHourCount = selectedBreachSummary
    ? selectedBreachSummary.total_breach_hours
    : breachHourNumbers.length
  const lagHours = data.filter((d) => d.lagGap)

  const optionSummaries = OPTION_KEYS.map((key) => {
    const meta = ELASTICITY_OPTIONS[key]
    const series = Array.isArray(analysis.elasticity[meta.elasticityKey])
      ? analysis.elasticity[meta.elasticityKey]
      : []
    const available = series.length > 0
    const sla = backendSlaSummary?.[meta.elasticityKey] ?? null
    const breachHours = sla
      ? sla.breach_hours
      : series
          .filter((d) => (typeof d.sla_breach === 'boolean' ? d.sla_breach : !d.handled))
          .map((d) => d.hour)
    const breachCount = sla ? sla.total_breach_hours : breachHours.length
    return {
      ...meta,
      available,
      peakActive: available ? Math.max(...series.map((d) => d.active_instances)) : 0,
      peakRequired: available ? Math.max(...series.map((d) => d.required_instances)) : 0,
      breachHours,
      breachCount,
      totalHours: series.length || 24,
    }
  })

  const availableOptions = optionSummaries.filter((opt) => opt.available)
  const comparisonHours =
    availableOptions.length > 0
      ? (analysis.elasticity[availableOptions[0].elasticityKey] || []).map((point, idx) => {
          const row = { hour: point.hour, hourLabel: formatHour(point.hour) }
          availableOptions.forEach((opt) => {
            const entry = analysis.elasticity[opt.elasticityKey]?.[idx]
            if (entry) row[opt.key] = entry.active_instances
          })
          return row
        })
      : []

  return (
    <div className="animate-fade-in space-y-6">
      {!hasPaasData && (
        <AlertBanner
          type="info"
          title="PaaS elasticity data unavailable in this session"
          message="Your cached analysis does not include the new `paas` simulation field from /api/elasticity. Restart the updated FastAPI backend and re-run New Analysis to view PaaS scaling."
        />
      )}

      {/* Header + 4-option selector */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#D9A18C]/60 bg-white p-5 shadow-sm">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#292B28]/55">
            Elasticity Simulation · {analysis.workload.application_name}
          </p>
          <h3 className="text-lg font-bold text-[#292B28]">
            {optionMeta.label} — {optionMeta.capacity} RPS nominal / {optionMeta.effectiveCapacity} RPS at 70% target
          </h3>
          <p className="mt-0.5 text-xs text-[#292B28]/60">{optionMeta.scalingRule}</p>
        </div>

        <div className="inline-flex flex-wrap rounded-xl border border-[#D9A18C]/60 bg-[#FAFAF7] p-1">
          {OPTION_KEYS.map((key) => {
            const meta = ELASTICITY_OPTIONS[key]
            return (
              <button
                key={key}
                type="button"
                onClick={() => handleSelectOption(key)}
                className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                  selectedOption === key
                    ? 'bg-[#B45B40] text-white shadow-xs'
                    : 'text-[#292B28]/70 hover:text-[#292B28]'
                }`}
              >
                {meta.shortLabel} ({meta.capacity} RPS)
              </button>
            )
          })}
        </div>
      </div>

      {/* 4-Option Comparison Strip */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {optionSummaries.map((opt) => {
          const isSelected = selectedOption === opt.key
          return (
            <button
              key={opt.key}
              type="button"
              onClick={() => handleSelectOption(opt.key)}
              className={`rounded-2xl border p-4 text-left shadow-sm transition ${
                isSelected
                  ? 'border-[#B45B40] bg-[#E8EFE5]/50 ring-1 ring-[#B45B40]/25'
                  : 'border-[#D9A18C]/60 bg-white hover:border-[#80A77F]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-bold text-[#292B28]">{opt.label}</span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                    opt.key === 'paas'
                      ? 'bg-[#B45B40]/12 text-[#B45B40]'
                      : 'bg-[#E8EFE5] text-[#4A6B49]'
                  }`}
                >
                  {opt.key === 'paas' ? '1 / hr max' : opt.category}
                </span>
              </div>
              <p className="mt-0.5 text-[11px] text-[#292B28]/55">
                {opt.effectiveCapacity} RPS effective · ₹{opt.hourlyRate}/hr
              </p>

              {opt.available ? (
                <div className="mt-3 grid grid-cols-2 gap-2 border-t border-[#E8EFE5] pt-3 text-xs">
                  <div>
                    <p className="text-[10px] uppercase text-[#292B28]/50">Peak Active</p>
                    <p className="font-bold text-[#292B28]">
                      {opt.peakActive} / {opt.peakRequired} req
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] uppercase text-[#292B28]/50">SLA Breaches</p>
                    <p
                      className={`font-bold ${
                        opt.breachCount > 0 ? 'text-[#B45B40]' : 'text-[#4A6B49]'
                      }`}
                    >
                      {opt.breachCount} / {opt.totalHours}
                    </p>
                  </div>
                </div>
              ) : (
                <p className="mt-3 border-t border-[#E8EFE5] pt-3 text-[11px] text-[#292B28]/55">
                  Not included in cached response
                </p>
              )}
            </button>
          )
        })}
      </section>

      {data.length === 0 ? (
        <AlertBanner
          type="info"
          title={`No ${optionMeta.label} elasticity data returned`}
          message="Re-run New Analysis with the updated FastAPI backend running to load this option's 24-hour scaling curve."
        />
      ) : (
        <>
          {/* Summary KPIs */}
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              title="Peak Traffic"
              value={`${peakTraffic} RPS`}
              description="Highest hourly demand in window"
              icon={TrendingUp}
              accent="sage"
            />
            <StatCard
              title="Peak Active Instances"
              value={String(peakActive)}
              description={`Peak required: ${peakRequired} instance${peakRequired === 1 ? '' : 's'}`}
              icon={Layers}
              accent="sage"
            />
            <StatCard
              title={selectedOption === 'paas' ? 'Effective Capacity / Instance' : 'Effective Capacity / VM'}
              value={`${optionMeta.effectiveCapacity} RPS`}
              description={`70% of ${optionMeta.capacity} RPS nominal capacity`}
              icon={Gauge}
              accent="rust"
            />
            <StatCard
              title="SLA Breach Hours"
              value={`${breachHourCount} / ${data.length}`}
              description={
                breachHourCount > 0
                  ? 'Hours exceeding active effective capacity'
                  : `All ${data.length} hours handled within target`
              }
              icon={Clock}
              accent="rust"
            />
          </section>

          {/* Delay / SLA Breach insight banner */}
          <div
            className={`flex items-start gap-3 rounded-2xl border p-5 shadow-sm ${
              breachHourCount > 0
                ? 'border-[#B45B40]/50 bg-[#B45B40]/8'
                : 'border-[#80A77F]/60 bg-[#E8EFE5]/70'
            }`}
          >
            {breachHourCount > 0 ? (
              <AlertTriangle size={20} className="mt-0.5 shrink-0 text-[#B45B40]" />
            ) : (
              <CheckCircle2 size={20} className="mt-0.5 shrink-0 text-[#4A6B49]" />
            )}
            <div>
              <h4 className="text-sm font-bold text-[#292B28]">
                {breachHourCount > 0
                  ? `${breachHourCount} SLA breach hour${breachHourCount === 1 ? '' : 's'} due to the one-hour scale-up delay`
                  : `No SLA breaches across the entire ${data.length}-hour window`}
              </h4>
              <p className="mt-1 text-xs leading-relaxed text-[#292B28]/75">
                {breachHourCount > 0
                  ? `Traffic exceeded available effective capacity (70% rule) at ${breachHourNumbers
                      .map((h) => formatHour(h))
                      .join(', ')}. ${
                      selectedOption === 'paas'
                        ? 'PaaS adds at most one instance per hour, with each new instance serving traffic from the following hour, and scales down immediately when demand drops.'
                        : 'Because new instances take one hour to launch, CloudWise scaled up for the following hour while scaling down immediately after demand fell.'
                    }`
                  : `With ${optionMeta.label} (${optionMeta.effectiveCapacity} RPS effective per instance), demand stayed within currently active capacity every hour.`}
                {lagHours.length > breachHourCount
                  ? ` Note: ${lagHours.length} hour(s) had required instances higher than active instances.`
                  : ''}
              </p>
            </div>
          </div>

          {/* SLA Breach Summary across all options */}
          <section className="overflow-hidden rounded-2xl border border-[#D9A18C]/70 bg-white shadow-sm">
            <div className="border-b border-[#E8EFE5] px-6 py-4">
              <h3 className="text-base font-bold text-[#292B28]">
                SLA Breach Summary (All Options)
              </h3>
              <p className="text-xs text-[#292B28]/60">
                Exact hours where traffic exceeded active effective capacity (70% target utilisation) due to the one-hour scale-up delay
                {backendSlaSummary ? (
                  <>
                    {' '}· from <code className="rounded bg-[#E8EFE5] px-1">sla_breaches</code>
                  </>
                ) : (
                  ' · restart the updated backend & re-run analysis to include the dedicated sla_breaches summary field'
                )}
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E8EFE5] bg-[#FAFAF7] text-xs uppercase tracking-wide text-[#292B28]/60">
                    <th className="px-6 py-3 font-semibold">Option</th>
                    <th className="px-6 py-3 text-right font-semibold">Effective Cap.</th>
                    <th className="px-6 py-3 text-center font-semibold">Total Breach Hours</th>
                    <th className="px-6 py-3 font-semibold">Exact Breach Hours</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E8EFE5]">
                  {optionSummaries.map((opt) => (
                    <tr
                      key={opt.key}
                      onClick={() => handleSelectOption(opt.key)}
                      className={`cursor-pointer transition ${
                        selectedOption === opt.key ? 'bg-[#E8EFE5]/45' : 'hover:bg-[#FAFAF7]'
                      }`}
                    >
                      <td className="px-6 py-3.5">
                        <p className="font-semibold text-[#292B28]">{opt.label}</p>
                        <p className="text-[11px] text-[#292B28]/55">{opt.scalingRule}</p>
                      </td>
                      <td className="px-6 py-3.5 text-right text-xs font-medium text-[#292B28]">
                        {opt.effectiveCapacity} RPS
                      </td>
                      <td className="px-6 py-3.5 text-center">
                        {opt.available ? (
                          <span
                            className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-bold ${
                              opt.breachCount > 0
                                ? 'bg-[#B45B40]/15 text-[#974830]'
                                : 'bg-[#E8EFE5] text-[#3F5F3E]'
                            }`}
                          >
                            {opt.breachCount} / {opt.totalHours}
                          </span>
                        ) : (
                          <span className="text-xs text-[#292B28]/45">—</span>
                        )}
                      </td>
                      <td className="px-6 py-3.5">
                        {!opt.available ? (
                          <span className="text-xs text-[#292B28]/50">Not available</span>
                        ) : opt.breachHours.length === 0 ? (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-[#4A6B49]">
                            <CheckCircle2 size={13} /> None (0 breaches)
                          </span>
                        ) : (
                          <div className="flex flex-wrap gap-1.5">
                            {opt.breachHours.map((hour) => (
                              <span
                                key={hour}
                                className="rounded-md border border-[#D9A18C] bg-[#B45B40]/10 px-2 py-0.5 text-[11px] font-semibold text-[#974830]"
                              >
                                {formatHour(hour)}
                              </span>
                            ))}
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Chart 1: Traffic vs Effective Capacity */}
          <section className="rounded-2xl border border-[#D9A18C]/70 bg-white p-6 shadow-sm">
            <div className="mb-5">
              <h3 className="text-base font-bold text-[#292B28] sm:text-lg">
                24-Hour Traffic vs. Available Effective Capacity ({optionMeta.label})
              </h3>
              <p className="mt-0.5 text-xs text-[#292B28]/60">
                Compares hourly RPS demand against active instances × 70% capacity threshold
              </p>
            </div>

            <div className="h-[320px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={data} margin={{ top: 8, right: 16, left: 0, bottom: 8 }}>
                  <defs>
                    <linearGradient id="cwElastTraffic" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#80A77F" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#80A77F" stopOpacity={0.04} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E8EFE5" vertical={false} />
                  <XAxis
                    dataKey="hourLabel"
                    interval={2}
                    tick={{ fill: '#292B28', fontSize: 11 }}
                    axisLine={{ stroke: '#E8EFE5' }}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: '#292B28', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    width={48}
                  />
                  <Tooltip content={<CapacityTooltip />} />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Area
                    type="monotone"
                    dataKey="traffic"
                    name="Traffic (RPS)"
                    stroke="#5F855E"
                    strokeWidth={2.5}
                    fill="url(#cwElastTraffic)"
                  />
                  <Line
                    type="stepAfter"
                    dataKey="available_capacity"
                    name="Available Effective Capacity (RPS)"
                    stroke="#B45B40"
                    strokeWidth={2.5}
                    dot={{ r: 2.5, fill: '#B45B40' }}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </section>

          {/* Chart 2: Required vs Active Instances */}
          <section className="rounded-2xl border border-[#80A77F]/60 bg-white p-6 shadow-sm">
            <div className="mb-5">
              <h3 className="text-base font-bold text-[#292B28] sm:text-lg">
                Required vs. Active Instances per Hour ({optionMeta.label})
              </h3>
              <p className="mt-0.5 text-xs text-[#292B28]/60">
                {selectedOption === 'paas'
                  ? 'Shows PaaS scaling up one instance per hour with a one-hour delay and scaling down immediately'
                  : 'Visualises the one-hour lag when scaling up and immediate drop when scaling down'}
              </p>
            </div>

            <div className="h-[290px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data} margin={{ top: 8, right: 16, left: 0, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E8EFE5" vertical={false} />
                  <XAxis
                    dataKey="hourLabel"
                    interval={2}
                    tick={{ fill: '#292B28', fontSize: 11 }}
                    axisLine={{ stroke: '#E8EFE5' }}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fill: '#292B28', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    width={38}
                  />
                  <Tooltip content={<InstancesTooltip />} />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar
                    dataKey="required_instances"
                    name="Required Instances"
                    fill="#D9A18C"
                    radius={[5, 5, 0, 0]}
                  />
                  <Bar
                    dataKey="active_instances"
                    name="Active Instances"
                    fill="#80A77F"
                    radius={[5, 5, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          {/* Chart 3: Active Instances Comparison across all options */}
          {comparisonHours.length > 0 && (
            <section className="rounded-2xl border border-[#D9A18C]/70 bg-white p-6 shadow-sm">
              <div className="mb-5">
                <h3 className="text-base font-bold text-[#292B28] sm:text-lg">
                  Active Instances Comparison Across Options
                </h3>
                <p className="mt-0.5 text-xs text-[#292B28]/60">
                  Side-by-side 24-hour active instance counts from <code className="rounded bg-[#E8EFE5] px-1">POST /api/elasticity</code>
                </p>
              </div>

              <div className="h-[290px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={comparisonHours}
                    margin={{ top: 8, right: 16, left: 0, bottom: 8 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E8EFE5" vertical={false} />
                    <XAxis
                      dataKey="hourLabel"
                      interval={2}
                      tick={{ fill: '#292B28', fontSize: 11 }}
                      axisLine={{ stroke: '#E8EFE5' }}
                      tickLine={false}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fill: '#292B28', fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                      width={38}
                    />
                    <Tooltip content={<ComparisonTooltip />} />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    {availableOptions.map((opt) => (
                      <Line
                        key={opt.key}
                        type="stepAfter"
                        dataKey={opt.key}
                        name={opt.label}
                        stroke={opt.color}
                        strokeWidth={opt.key === 'paas' ? 2.8 : 2}
                        strokeDasharray={opt.key === 'medium' ? '5 3' : undefined}
                        dot={false}
                      />
                    ))}
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </section>
          )}

          {/* Hourly Breakdown Table */}
          <section className="overflow-hidden rounded-2xl border border-[#D9A18C]/70 bg-white shadow-sm">
            <div className="border-b border-[#E8EFE5] px-6 py-4">
              <h3 className="text-base font-bold text-[#292B28]">Hourly Scaling Log</h3>
              <p className="text-xs text-[#292B28]/60">
                Direct output from <code className="rounded bg-[#E8EFE5] px-1.5 py-0.5">POST /api/elasticity</code> ({optionMeta.elasticityKey})
              </p>
            </div>

            <div className="max-h-[420px] overflow-auto">
              <table className="w-full min-w-[680px] text-left text-sm">
                <thead className="sticky top-0 bg-[#FAFAF7] text-xs uppercase tracking-wide text-[#292B28]/60">
                  <tr className="border-b border-[#E8EFE5]">
                    <th className="px-6 py-3 font-semibold">Hour</th>
                    <th className="px-6 py-3 text-right font-semibold">Traffic (RPS)</th>
                    <th className="px-6 py-3 text-right font-semibold">Required</th>
                    <th className="px-6 py-3 text-right font-semibold">Active</th>
                    <th className="px-6 py-3 text-right font-semibold">Available Capacity</th>
                    <th className="px-6 py-3 text-center font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E8EFE5]">
                  {data.map((row) => (
                    <tr
                      key={row.hour}
                      className={row.isBreach ? 'bg-[#B45B40]/8' : 'hover:bg-[#FAFAF7]'}
                    >
                      <td className="px-6 py-2.5 font-semibold text-[#292B28]">
                        {row.hourLabel}
                      </td>
                      <td className="px-6 py-2.5 text-right text-[#292B28]">{row.traffic}</td>
                      <td className="px-6 py-2.5 text-right font-medium text-[#B45B40]">
                        {row.required_instances}
                      </td>
                      <td className="px-6 py-2.5 text-right font-medium text-[#5F855E]">
                        {row.active_instances}
                      </td>
                      <td className="px-6 py-2.5 text-right text-[#292B28]">
                        {row.available_capacity} RPS
                      </td>
                      <td className="px-6 py-2.5 text-center">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            row.isBreach
                              ? 'bg-[#B45B40]/15 text-[#974830]'
                              : 'bg-[#E8EFE5] text-[#3F5F3E]'
                          }`}
                        >
                          {row.isBreach ? (
                            <>
                              <AlertTriangle size={12} /> SLA Breach
                            </>
                          ) : (
                            <>
                              <CheckCircle2 size={12} /> Handled
                            </>
                          )}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  )
}

export default Elasticity

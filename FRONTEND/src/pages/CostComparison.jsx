import { useState } from 'react'
import { Award, Calculator, IndianRupee, Info } from 'lucide-react'
import CostChart from '../components/CostChart'
import EmptyState from '../components/EmptyState'
import { useWorkload } from '../context/WorkloadContext'
import {
  buildFiveOptionRows,
  formatINR,
  getReservedSizing,
  VM_META,
} from '../utils/formatters'

function CostComparison() {
  const { analysis, selectedVmSize, setSelectedVmSize } = useWorkload()
  const [chartMode, setChartMode] = useState('total') // total | stacked

  if (!analysis?.costs) {
    return (
      <div className="animate-fade-in">
        <EmptyState
          icon={IndianRupee}
          title="No cost comparison available yet"
          description="Run a workload analysis first to compare On-demand IaaS, Reserved IaaS, PaaS, SaaS, and On-premise pricing calculated by FastAPI."
        />
      </div>
    )
  }

  const { costs, elasticity, workload } = analysis
  const rows = buildFiveOptionRows(costs, selectedVmSize, elasticity)
  const reservedSizing = getReservedSizing(elasticity, costs, selectedVmSize)
  const cheapest = rows.find((r) => r.isCheapest)
  const mostExpensive = rows.reduce((max, r) => (r.total > max.total ? r : max), rows[0])
  const potentialSavings = mostExpensive && cheapest ? mostExpensive.total - cheapest.total : 0

  return (
    <div className="animate-fade-in space-y-6">
      {/* Top control bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#D9A18C]/60 bg-white p-5 shadow-sm">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#292B28]/55">
            Active Workload
          </p>
          <h3 className="text-lg font-bold text-[#292B28]">{workload.application_name}</h3>
          <p className="mt-0.5 text-xs text-[#292B28]/60">
            Select an IaaS VM tier to compare alongside PaaS, SaaS, and On-premise.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex rounded-xl border border-[#D9A18C]/60 bg-[#FAFAF7] p-1">
            {['small', 'medium', 'large'].map((size) => (
              <button
                key={size}
                type="button"
                onClick={() => setSelectedVmSize(size)}
                className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                  selectedVmSize === size
                    ? 'bg-[#B45B40] text-white shadow-xs'
                    : 'text-[#292B28]/70 hover:text-[#292B28]'
                }`}
              >
                {VM_META[size].label} ({VM_META[size].capacity} RPS)
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Cheapest option highlight banner */}
      {cheapest && (
        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[#80A77F] bg-[#E8EFE5]/75 p-5 shadow-sm sm:flex-row sm:items-center">
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#80A77F] text-white">
              <Award size={22} />
            </div>
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#3F5F3E]">
                Cheapest Option ({VM_META[selectedVmSize].label} tier)
              </span>
              <h4 className="text-xl font-extrabold text-[#292B28]">
                {cheapest.label} — {formatINR(cheapest.total)} / month
              </h4>
              <p className="text-xs text-[#292B28]/70">{cheapest.detail}</p>
            </div>
          </div>

          <div className="rounded-xl bg-white px-4 py-3 text-right ring-1 ring-[#80A77F]/35">
            <p className="text-[11px] font-medium text-[#292B28]/60">
              Saves vs. {mostExpensive.label}
            </p>
            <p className="text-lg font-extrabold text-[#B45B40]">
              {formatINR(potentialSavings)}
            </p>
          </div>
        </div>
      )}

      {/* Interactive Chart */}
      <CostChart
        data={rows}
        stacked={chartMode === 'stacked'}
        height={340}
        title={
          chartMode === 'stacked'
            ? 'Monthly Cost Breakdown by Component'
            : 'Monthly Total Cost Comparison'
        }
        subtitle={`Real backend output from POST /api/cost/compare (${VM_META[selectedVmSize].description})`}
        headerRight={
          <div className="inline-flex rounded-xl border border-[#E8EFE5] bg-[#FAFAF7] p-1 text-xs">
            <button
              type="button"
              onClick={() => setChartMode('total')}
              className={`rounded-lg px-3 py-1.5 font-semibold transition ${
                chartMode === 'total'
                  ? 'bg-white text-[#B45B40] shadow-xs'
                  : 'text-[#292B28]/60 hover:text-[#292B28]'
              }`}
            >
              Total
            </button>
            <button
              type="button"
              onClick={() => setChartMode('stacked')}
              className={`rounded-lg px-3 py-1.5 font-semibold transition ${
                chartMode === 'stacked'
                  ? 'bg-white text-[#B45B40] shadow-xs'
                  : 'text-[#292B28]/60 hover:text-[#292B28]'
              }`}
            >
              Breakdown
            </button>
          </div>
        }
      />

      {/* Reserved IaaS Transparency Breakdown */}
      {reservedSizing && (
        <section className="rounded-2xl border border-[#D9A18C] bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#B45B40]/10 text-[#B45B40]">
                <Calculator size={20} />
              </div>
              <div>
                <h3 className="text-base font-bold text-[#292B28]">
                  Reserved IaaS Pricing Breakdown ({reservedSizing.label})
                </h3>
                <p className="mt-0.5 text-xs text-[#292B28]/65">
                  Instance count is determined by peak traffic and the 70% target utilisation rule
                  using results from <code className="rounded bg-[#E8EFE5] px-1">POST /api/elasticity</code>.
                </p>
              </div>
            </div>

            <span className="inline-flex items-center rounded-full border border-[#80A77F]/60 bg-[#E8EFE5] px-3 py-1 text-xs font-bold text-[#3F5F3E]">
              {reservedSizing.peakInstances} Reserved{' '}
              {reservedSizing.label}
              {reservedSizing.peakInstances === 1 ? '' : 's'} Required
            </span>
          </div>

          {/* Calculation formula steps */}
          <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-4">
            <div className="rounded-xl bg-[#FAFAF7] p-3.5 ring-1 ring-[#E8EFE5]">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[#292B28]/55">
                Discounted Hourly Rate
              </p>
              <p className="mt-1.5 text-sm font-bold text-[#292B28]">
                ₹{reservedSizing.hourlyRate}/hr × 0.60 ={' '}
                <span className="text-[#B45B40]">
                  ₹{reservedSizing.discountedHourlyRate.toFixed(2)}/hr
                </span>
              </p>
              <p className="mt-0.5 text-[11px] text-[#292B28]/55">
                {reservedSizing.discountPercent}% reserved discount applied
              </p>
            </div>

            <div className="rounded-xl bg-[#FAFAF7] p-3.5 ring-1 ring-[#E8EFE5]">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[#292B28]/55">
                Per VM / Month
              </p>
              <p className="mt-1.5 text-sm font-bold text-[#292B28]">
                ₹{reservedSizing.discountedHourlyRate.toFixed(2)} × {reservedSizing.hoursPerMonth} hrs ={' '}
                <span className="text-[#5F855E]">
                  {formatINR(reservedSizing.perInstanceMonthly)}
                </span>
              </p>
              <p className="mt-0.5 text-[11px] text-[#292B28]/55">
                Fixed {reservedSizing.hoursPerMonth}-hour billing period
              </p>
            </div>

            <div className="rounded-xl bg-[#E8EFE5]/60 p-3.5 ring-1 ring-[#80A77F]/45 md:col-span-2">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[#3F5F3E]">
                Total Reserved Compute Cost
              </p>
              <p className="mt-1.5 text-sm font-extrabold text-[#292B28] sm:text-base">
                {reservedSizing.peakInstances} {reservedSizing.label}
                {reservedSizing.peakInstances === 1 ? '' : 's'} ×{' '}
                {formatINR(reservedSizing.perInstanceMonthly)} per VM/month ={' '}
                <span className="text-[#B45B40]">
                  {formatINR(reservedSizing.totalCompute)}
                </span>{' '}
                compute cost
              </p>
              <p className="mt-0.5 text-[11px] text-[#292B28]/65">
                + {formatINR(reservedSizing.storage)} storage +{' '}
                {formatINR(reservedSizing.dataTransfer)} transfer ={' '}
                <span className="font-semibold text-[#292B28]">
                  {formatINR(reservedSizing.total)}/month total
                </span>
              </p>
            </div>
          </div>

          {/* Dynamic explanatory note */}
          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-[#D9A18C]/50 bg-[#FAFAF7] px-4 py-3 text-xs leading-relaxed text-[#292B28]/75">
            <Info size={16} className="mt-0.5 shrink-0 text-[#B45B40]" />
            <p>
              One {reservedSizing.label} supports{' '}
              <strong className="text-[#292B28]">
                {reservedSizing.effectiveCapacity} RPS
              </strong>{' '}
              at 70% target utilisation ({reservedSizing.nominalCapacity} RPS nominal × 0.70), so{' '}
              <strong className="text-[#292B28]">
                {reservedSizing.peakInstances} {reservedSizing.label}
                {reservedSizing.peakInstances === 1 ? '' : 's'}
              </strong>{' '}
              {reservedSizing.peakInstances === 1 ? 'is' : 'are'} required for a{' '}
              <strong className="text-[#292B28]">
                {reservedSizing.peakTraffic} RPS
              </strong>{' '}
              peak.
            </p>
          </div>
        </section>
      )}

      {/* Five-Option Comparison Table */}
      <section className="overflow-hidden rounded-2xl border border-[#D9A18C]/70 bg-white shadow-sm">
        <div className="border-b border-[#E8EFE5] px-6 py-4">
          <h3 className="text-base font-bold text-[#292B28]">
            Five-Option Cost Comparison Table
          </h3>
          <p className="text-xs text-[#292B28]/60">
            All amounts formatted in Indian Rupees (₹) per month (720 hours / 30 days).
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead>
              <tr className="border-b border-[#E8EFE5] bg-[#FAFAF7] text-xs uppercase tracking-wide text-[#292B28]/60">
                <th className="px-6 py-3.5 font-semibold">Pricing Option</th>
                <th className="px-6 py-3.5 text-right font-semibold">Compute / Sub.</th>
                <th className="px-6 py-3.5 text-right font-semibold">Storage</th>
                <th className="px-6 py-3.5 text-right font-semibold">Data Transfer</th>
                <th className="px-6 py-3.5 text-right font-semibold">Monthly Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8EFE5]">
              {rows.map((row) => (
                <tr
                  key={row.id}
                  className={
                    row.isCheapest
                      ? 'bg-[#E8EFE5]/45'
                      : 'transition-colors hover:bg-[#FAFAF7]'
                  }
                >
                  <td className="px-6 py-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-[#292B28]">{row.label}</span>
                      {row.isCheapest && (
                        <span className="rounded-full bg-[#B45B40] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
                          Cheapest
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-[#292B28]/55">{row.detail}</p>
                  </td>
                  <td className="px-6 py-4 text-right font-medium text-[#292B28]">
                    {formatINR(row.compute)}
                  </td>
                  <td className="px-6 py-4 text-right font-medium text-[#292B28]/80">
                    {row.isSubscription ? 'Included' : formatINR(row.storage)}
                  </td>
                  <td className="px-6 py-4 text-right font-medium text-[#292B28]/80">
                    {row.isSubscription ? 'Included' : formatINR(row.dataTransfer)}
                  </td>
                  <td className="px-6 py-4 text-right text-base font-extrabold text-[#B45B40]">
                    {formatINR(row.total)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Complete 3-tier IaaS Matrix returned by backend */}
      <section className="rounded-2xl border border-[#80A77F]/60 bg-white p-6 shadow-sm">
        <div className="mb-4">
          <h3 className="text-base font-bold text-[#292B28]">
            Full IaaS VM Tier Breakdown
          </h3>
          <p className="text-xs text-[#292B28]/60">
            All three VM sizes returned inside <code className="rounded bg-[#E8EFE5] px-1.5 py-0.5">iaas_comparison</code>
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {['small', 'medium', 'large'].map((size) => {
            const tier = costs.iaas_comparison[size]
            const tierReserved = getReservedSizing(elasticity, costs, size)
            const active = selectedVmSize === size
            return (
              <div
                key={size}
                onClick={() => setSelectedVmSize(size)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') setSelectedVmSize(size)
                }}
                className={`cursor-pointer rounded-2xl border p-4 transition ${
                  active
                    ? 'border-[#B45B40] bg-[#E8EFE5]/45 shadow-sm'
                    : 'border-[#E8EFE5] bg-[#FAFAF7] hover:border-[#80A77F]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <p className="text-sm font-bold text-[#292B28]">{VM_META[size].label}</p>
                  <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-[#292B28]/70 ring-1 ring-[#E8EFE5]">
                    {VM_META[size].capacity} RPS
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-[#292B28]/55">
                  ₹{VM_META[size].hourlyRate}/hr on-demand · {VM_META[size].effectiveCapacity} RPS at 70%
                </p>

                <div className="mt-4 space-y-2 border-t border-[#E8EFE5] pt-3 text-xs">
                  <div className="flex justify-between">
                    <span className="text-[#292B28]/65">On-demand Total</span>
                    <span className="font-bold text-[#292B28]">
                      {formatINR(tier.on_demand.total)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#292B28]/65">
                      Reserved Total
                      {tierReserved && (
                        <span className="ml-1 text-[11px] text-[#292B28]/50">
                          ({tierReserved.peakInstances} VM{tierReserved.peakInstances === 1 ? '' : 's'})
                        </span>
                      )}
                    </span>
                    <span className="font-bold text-[#B45B40]">
                      {formatINR(tier.reserved.total)}
                    </span>
                  </div>
                  {tierReserved && (
                    <p className="pt-1 text-[11px] text-[#292B28]/55">
                      {tierReserved.peakInstances} × {formatINR(tierReserved.perInstanceMonthly)}/mo
                      compute (40% off · 720 hrs)
                    </p>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </section>
    </div>
  )
}

export default CostComparison

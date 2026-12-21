import {
  Activity,
  AlertTriangle,
  Award,
  Building2,
  CheckCircle2,
  Cpu,
  Database,
  Globe,
  IndianRupee,
  Server,
  Sparkles,
  UploadCloud,
  Users,
} from 'lucide-react'
import CloudLogo from './CloudLogo'
import {
  buildFiveOptionRows,
  formatDateTime,
  formatINR,
  formatHour,
  getReservedSizing,
  getTrafficSourceLabel,
  VM_META,
} from '../utils/formatters'

function FinalRecommendationCard({ analysis, vmSize = 'small' }) {
  const { workload, recommendation, costs, elasticity, trafficCurve, analyzedAt, savedScenarioId } =
    analysis

  const vmMeta = VM_META[vmSize] || VM_META.small
  const service = recommendation.service_model
  const deployment = recommendation.deployment_model
  const costRows = buildFiveOptionRows(costs, vmSize, elasticity)
  const cheapest = costRows.find((r) => r.isCheapest)
  const onDemand = costRows.find((r) => r.id === 'on_demand_iaas')
  const highest = costRows.reduce((max, r) => (r.total > max.total ? r : max), costRows[0])
  const reservedSizing = getReservedSizing(elasticity, costs, vmSize)

  const elasticitySeries = elasticity[vmMeta.elasticityKey] || []
  const peakTraffic = Math.max(...trafficCurve.map(Number))
  const peakRequired = elasticitySeries.length
    ? Math.max(...elasticitySeries.map((p) => Number(p.required_instances ?? 0)))
    : 0
  const delayedHours = elasticitySeries.filter((p) => !p.handled)

  const savingsVsHighest = highest && cheapest ? highest.total - cheapest.total : 0
  const savingsVsOnDemand = onDemand && cheapest && cheapest.id !== onDemand.id
    ? onDemand.total - cheapest.total
    : 0

  // Plain-English cost-saving summary strictly derived from returned backend values
  const costSavingSummary = (() => {
    if (!cheapest) return ''
    if (cheapest.id === 'reserved_iaas' && savingsVsOnDemand > 0) {
      return `Reserving ${reservedSizing ? `${reservedSizing.peakInstances} ${vmMeta.label}${reservedSizing.peakInstances === 1 ? '' : 's'}` : vmMeta.label} saves ${formatINR(savingsVsOnDemand)}/month compared with On-demand IaaS and ${formatINR(savingsVsHighest)}/month compared with ${highest.label}.`
    }
    if (savingsVsOnDemand > 0) {
      return `${cheapest.label} saves ${formatINR(savingsVsOnDemand)}/month compared with On-demand IaaS (${vmMeta.label}) and ${formatINR(savingsVsHighest)}/month compared with ${highest.label}.`
    }
    return `${cheapest.label} is already the lowest-cost model in this comparison, saving ${formatINR(savingsVsHighest)}/month compared with ${highest.label}.`
  })()

  // Final executive insight grounded strictly in actual backend outputs
  const finalInsight = (() => {
    const elasticityPhrase =
      delayedHours.length > 0
        ? `Because the one-hour scale-up delay leaves ${delayedHours.length} hour${delayedHours.length === 1 ? '' : 's'} below target headroom during sudden spikes, keeping a minimum buffer or choosing Reserved capacity / a larger VM tier helps protect responsiveness.`
        : `With ${vmMeta.label}, every hour in the 24-hour simulation stays within target capacity, so scaling remains smooth without lag.`

    return `For "${workload.application_name}", CloudWise recommends ${service.model} deployed on ${deployment.model}, matching your OS-control and data-residency needs. Based on the backend pricing comparison (${vmMeta.label} tier), ${cheapest.label} offers the lowest monthly cost at ${formatINR(cheapest.total)}. ${elasticityPhrase}`
  })()

  return (
    <article className="final-report-sheet overflow-hidden rounded-3xl border border-[#D9A18C] bg-white shadow-sm">
      {/* A. Report Heading */}
      <header className="relative border-b border-[#E8EFE5] bg-[#FAFAF7] px-6 py-7 sm:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3.5">
            <CloudLogo size={48} animated={false} />
            <div>
              <p className="text-[11px] font-bold uppercase tracking-widest text-[#B45B40]">
                CloudWise Final Recommendation Report
              </p>
              <h2 className="mt-0.5 font-display text-2xl font-extrabold tracking-tight text-[#292B28] sm:text-3xl">
                {workload.application_name}
              </h2>
            </div>
          </div>

          <div className="flex flex-col items-start gap-1.5 sm:items-end">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#80A77F]/60 bg-[#E8EFE5] px-3 py-1 text-xs font-semibold text-[#3F5F3E]">
              <CheckCircle2 size={14} />
              Analysis Complete
            </span>
            <p className="text-[11px] text-[#292B28]/55">
              {analyzedAt ? `Analyzed ${formatDateTime(analyzedAt)}` : 'Live session analysis'}
              {savedScenarioId ? ` · Scenario #${savedScenarioId}` : ''}
            </p>
          </div>
        </div>
      </header>

      <div className="space-y-7 px-6 py-7 sm:px-8">
        {/* B. Recommended Cloud Solution */}
        <section className="print-avoid-break">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#292B28]/55">
            Recommended Cloud Solution
          </h3>

          <div className="mt-3 grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-2xl border border-[#80A77F]/70 bg-[#E8EFE5]/55 p-5">
              <div className="flex items-center justify-between gap-3">
                <span className="text-[11px] font-semibold uppercase tracking-wide text-[#4A6B49]">
                  Service Model
                </span>
                {workload.os_control_required ? (
                  <Cpu size={18} className="text-[#5F855E]" />
                ) : (
                  <Server size={18} className="text-[#5F855E]" />
                )}
              </div>
              <p className="mt-2 font-display text-2xl font-extrabold text-[#292B28]">
                {service.model}
              </p>
              <p className="mt-2 text-xs leading-relaxed text-[#292B28]/75">
                {service.reason}
              </p>
            </div>

            <div className="rounded-2xl border border-[#D9A18C] bg-[#B45B40]/8 p-5">
              <div className="flex items-center justify-between gap-3">
                <span className="text-[11px] font-semibold uppercase tracking-wide text-[#974830]">
                  Deployment Model
                </span>
                {workload.data_on_campus ? (
                  <Building2 size={18} className="text-[#B45B40]" />
                ) : (
                  <Globe size={18} className="text-[#B45B40]" />
                )}
              </div>
              <p className="mt-2 font-display text-2xl font-extrabold text-[#292B28]">
                {deployment.model}
              </p>
              <p className="mt-2 text-xs leading-relaxed text-[#292B28]/75">
                {deployment.reason}
              </p>
            </div>
          </div>
        </section>

        {/* C. Workload Summary */}
        <section className="print-avoid-break">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#292B28]/55">
              Workload Summary
            </h3>
            <span className="text-[11px] font-medium text-[#292B28]/55">
              Traffic profile: {getTrafficSourceLabel(workload)}
            </span>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            <div className="rounded-xl bg-[#FAFAF7] p-3.5 ring-1 ring-[#E8EFE5]">
              <p className="flex items-center gap-1.5 text-[11px] text-[#292B28]/55">
                <Users size={13} className="text-[#80A77F]" /> Users
              </p>
              <p className="mt-1.5 text-sm font-bold text-[#292B28]">
                {Number(workload.users).toLocaleString('en-IN')}
              </p>
            </div>

            <div className="rounded-xl bg-[#FAFAF7] p-3.5 ring-1 ring-[#E8EFE5]">
              <p className="flex items-center gap-1.5 text-[11px] text-[#292B28]/55">
                <Database size={13} className="text-[#B45B40]" /> Storage
              </p>
              <p className="mt-1.5 text-sm font-bold text-[#292B28]">
                {workload.storage_gb} GB
              </p>
            </div>

            <div className="rounded-xl bg-[#FAFAF7] p-3.5 ring-1 ring-[#E8EFE5]">
              <p className="flex items-center gap-1.5 text-[11px] text-[#292B28]/55">
                <UploadCloud size={13} className="text-[#80A77F]" /> Transfer
              </p>
              <p className="mt-1.5 text-sm font-bold text-[#292B28]">
                {workload.data_out_gb} GB
              </p>
            </div>

            <div className="rounded-xl bg-[#FAFAF7] p-3.5 ring-1 ring-[#E8EFE5]">
              <p className="flex items-center gap-1.5 text-[11px] text-[#292B28]/55">
                <Activity size={13} className="text-[#B45B40]" /> Peak Traffic
              </p>
              <p className="mt-1.5 text-sm font-bold text-[#292B28]">
                {peakTraffic} RPS
              </p>
            </div>

            <div className="rounded-xl bg-[#FAFAF7] p-3.5 ring-1 ring-[#E8EFE5]">
              <p className="text-[11px] text-[#292B28]/55">OS Control</p>
              <p className="mt-1.5 text-sm font-bold text-[#292B28]">
                {workload.os_control_required ? 'Required' : 'Not Required'}
              </p>
            </div>

            <div className="rounded-xl bg-[#FAFAF7] p-3.5 ring-1 ring-[#E8EFE5]">
              <p className="text-[11px] text-[#292B28]/55">On-Campus Data</p>
              <p className="mt-1.5 text-sm font-bold text-[#292B28]">
                {workload.data_on_campus ? 'Yes' : 'No'}
              </p>
            </div>
          </div>
        </section>

        {/* D. Cost Summary */}
        <section className="print-avoid-break">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#292B28]/55">
              <IndianRupee size={14} className="text-[#B45B40]" />
              Monthly Cost Summary ({vmMeta.label} IaaS tier)
            </h3>
            {cheapest && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#B45B40] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
                <Award size={12} /> Cheapest: {cheapest.label}
              </span>
            )}
          </div>

          <div className="mt-3 divide-y divide-[#E8EFE5] overflow-hidden rounded-2xl border border-[#E8EFE5]">
            {costRows.map((row) => (
              <div
                key={row.id}
                className={`flex flex-col justify-between gap-2 px-4 py-3 sm:flex-row sm:items-center sm:px-5 ${
                  row.isCheapest ? 'bg-[#E8EFE5]/60' : 'bg-white'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-[#292B28]">{row.label}</span>
                    {row.isCheapest && (
                      <span className="rounded-full bg-[#B45B40] px-2 py-0.5 text-[10px] font-bold uppercase text-white">
                        Lowest
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-[#292B28]/55">
                    {row.isSubscription
                      ? `Subscription: ${formatINR(row.compute)} (all-inclusive)`
                      : `Compute: ${formatINR(row.compute)} · Storage: ${formatINR(row.storage)} · Transfer: ${formatINR(row.dataTransfer)}`}
                    {row.id === 'reserved_iaas' && reservedSizing
                      ? ` (${reservedSizing.peakInstances} VM${reservedSizing.peakInstances === 1 ? '' : 's'} × ${formatINR(reservedSizing.perInstanceMonthly)}/mo)`
                      : ''}
                  </p>
                </div>

                <p
                  className={`shrink-0 font-display text-base font-extrabold sm:text-right ${
                    row.isCheapest ? 'text-[#B45B40]' : 'text-[#292B28]'
                  }`}
                >
                  {formatINR(row.total)}
                  <span className="ml-1 text-[11px] font-medium text-[#292B28]/50">/mo</span>
                </p>
              </div>
            ))}
          </div>

          <p className="mt-3 rounded-xl bg-[#FAFAF7] px-4 py-3 text-xs leading-relaxed text-[#292B28]/75 ring-1 ring-[#E8EFE5]">
            <strong className="text-[#B45B40]">Cost-saving insight:</strong> {costSavingSummary}
          </p>
        </section>

        {/* E. Elasticity Summary */}
        <section className="print-avoid-break">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#292B28]/55">
            Elasticity &amp; Capacity Summary
          </h3>

          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-xl bg-[#FAFAF7] p-4 ring-1 ring-[#E8EFE5]">
              <p className="text-[11px] font-medium text-[#292B28]/55">Selected VM Tier</p>
              <p className="mt-1 text-base font-bold text-[#292B28]">{vmMeta.label}</p>
              <p className="mt-0.5 text-[11px] text-[#292B28]/55">
                {vmMeta.effectiveCapacity} RPS effective (70% rule)
              </p>
            </div>

            <div className="rounded-xl bg-[#FAFAF7] p-4 ring-1 ring-[#E8EFE5]">
              <p className="text-[11px] font-medium text-[#292B28]/55">Peak Instance Need</p>
              <p className="mt-1 text-base font-bold text-[#292B28]">
                {peakRequired} {peakRequired === 1 ? 'Instance' : 'Instances'}
              </p>
              <p className="mt-0.5 text-[11px] text-[#292B28]/55">
                Sized for {peakTraffic} RPS peak traffic
              </p>
            </div>

            <div
              className={`rounded-xl p-4 ring-1 ${
                delayedHours.length > 0
                  ? 'bg-[#B45B40]/8 ring-[#D9A18C]'
                  : 'bg-[#E8EFE5]/60 ring-[#80A77F]/50'
              }`}
            >
              <p className="text-[11px] font-medium text-[#292B28]/60">
                1-Hour Scale-Up Delay
              </p>
              <p className="mt-1 flex items-center gap-1.5 text-base font-bold text-[#292B28]">
                {delayedHours.length > 0 ? (
                  <>
                    <AlertTriangle size={16} className="text-[#B45B40]" />
                    {delayedHours.length} {delayedHours.length === 1 ? 'Hour' : 'Hours'} Affected
                  </>
                ) : (
                  <>
                    <CheckCircle2 size={16} className="text-[#4A6B49]" />
                    No Delay Impact
                  </>
                )}
              </p>
              <p className="mt-0.5 text-[11px] text-[#292B28]/60">
                {delayedHours.length > 0
                  ? `At ${delayedHours.map((h) => formatHour(h.hour)).join(', ')}`
                  : 'Active capacity covered all 24 hours'}
              </p>
            </div>
          </div>

          <p className="mt-3 text-xs leading-relaxed text-[#292B28]/70">
            {delayedHours.length > 0
              ? `When traffic surges suddenly, new instances take one hour to become active—so the highlighted hour(s) briefly run below the 70% target headroom before extra capacity arrives.`
              : `With ${vmMeta.label} capacity, traffic changes across the 24-hour curve remain within active instance capacity without scale-up lag.`}
          </p>
        </section>

        {/* F. Final Insight */}
        <section className="print-avoid-break rounded-2xl border border-[#80A77F]/60 bg-[#E8EFE5]/65 p-5">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#5F855E] ring-1 ring-[#80A77F]/35">
              <Sparkles size={18} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#292B28]">Final CloudWise Insight</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[#292B28]/80">
                {finalInsight}
              </p>
            </div>
          </div>
        </section>

        {/* Subtle report footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E8EFE5] pt-4 text-[11px] text-[#292B28]/50">
          <span>CloudWise — Smart Cloud Service &amp; Cost Advisor</span>
          <span>Calculated via FastAPI backend · INR (₹) / 720-hour month</span>
        </div>
      </div>
    </article>
  )
}

export default FinalRecommendationCard

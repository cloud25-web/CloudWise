import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Activity,
  ArrowRight,
  Clock,
  Cloud,
  Database,
  FolderOpen,
  IndianRupee,
  Layers,
  Loader2,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from 'lucide-react'
import StatCard from '../components/StatCard'
import CostChart from '../components/CostChart'
import TrafficChart from '../components/TrafficChart'
import CloudLogo from '../components/CloudLogo'
import { useWorkload } from '../context/WorkloadContext'
import { getScenarios } from '../services/api'
import {
  buildFiveOptionRows,
  formatDateTime,
  formatINR,
  getTrafficSourceLabel,
  VM_META,
} from '../utils/formatters'

function Dashboard() {
  const navigate = useNavigate()
  const { analysis, selectedVmSize, setSelectedVmSize, analyzeWorkload, backendStatus } =
    useWorkload()

  const [recentScenarios, setRecentScenarios] = useState([])
  const [scenariosLoading, setScenariosLoading] = useState(true)
  const [scenariosError, setScenariosError] = useState('')
  const [loadingScenarioId, setLoadingScenarioId] = useState(null)

  useEffect(() => {
    let active = true
    getScenarios()
      .then((list) => {
        if (!active) return
        setRecentScenarios(list.slice(0, 4))
        setScenariosError('')
      })
      .catch((err) => {
        if (active) setScenariosError(err.message)
      })
      .finally(() => {
        if (active) setScenariosLoading(false)
      })
    return () => {
      active = false
    }
  }, [backendStatus])

  const costRows = analysis?.costs
    ? buildFiveOptionRows(analysis.costs, selectedVmSize, analysis.elasticity)
    : []
  const cheapest = costRows.find((r) => r.isCheapest)

  const handleOpenScenario = async (scenario, target = '/recommendations') => {
    setLoadingScenarioId(scenario.id)
    try {
      await analyzeWorkload(scenario, { savedScenarioId: scenario.id })
      if (target === '/final-report') {
        navigate('/final-report', { state: { playLoader: true } })
      } else {
        navigate(target)
      }
    } catch (err) {
      setScenariosError(err.message)
    } finally {
      setLoadingScenarioId(null)
    }
  }

  return (
    <div className="animate-fade-in space-y-6">
      {/* Welcome hero */}
      <section className="relative overflow-hidden rounded-3xl border border-[#D9A18C]/60 bg-white p-6 shadow-sm sm:p-8">
        {/* Subtle decorative drifting cloud shapes */}
        <div
          aria-hidden="true"
          className="animate-cloud-drift pointer-events-none absolute -right-10 -top-10 h-44 w-44 rounded-full bg-[#E8EFE5]/70"
        />
        <div
          aria-hidden="true"
          className="animate-cloud-float pointer-events-none absolute bottom-3 right-24 h-16 w-28 rounded-full bg-[#D9A18C]/15"
        />

        <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="flex items-start gap-4 sm:gap-5">
            <div className="hidden shrink-0 sm:block">
              <CloudLogo size={64} />
            </div>
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E8EFE5] px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#4A6B49]">
                Smart Cloud Decision Platform
              </span>
              <h1 className="mt-3 font-display text-2xl font-extrabold tracking-tight text-[#292B28] sm:text-3xl">
                Welcome to CloudWise
              </h1>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#292B28]/70">
                Evaluate cloud service and deployment models, compare five real-time pricing
                structures in INR, and simulate 24-hour instance elasticity directly from your
                FastAPI &amp; Neon PostgreSQL engine.
              </p>

              {analysis?.workload && cheapest && (
                <div className="mt-4 inline-flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-[#80A77F]/45 bg-[#E8EFE5]/55 px-3.5 py-2 text-xs text-[#292B28]">
                  <span className="font-semibold">
                    Active: {analysis.workload.application_name}
                  </span>
                  <span className="text-[#292B28]/40">•</span>
                  <span>
                    {analysis.recommendation?.service_model?.model} /{' '}
                    {analysis.recommendation?.deployment_model?.model}
                  </span>
                  <span className="text-[#292B28]/40">•</span>
                  <span className="font-semibold text-[#B45B40]">
                    Lowest ({VM_META[selectedVmSize].label}): {cheapest.label} ({formatINR(cheapest.total)})
                  </span>
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              to="/analysis"
              className="inline-flex items-center gap-2 rounded-xl bg-[#B45B40] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#974830]"
            >
              New Analysis
              <ArrowRight size={16} />
            </Link>
            <Link
              to="/how-we-decide"
              className="inline-flex items-center gap-2 rounded-xl border border-[#80A77F]/60 bg-[#E8EFE5]/70 px-4 py-3 text-sm font-semibold text-[#292B28] transition hover:bg-[#E8EFE5]"
            >
              How We Decide
            </Link>
          </div>
        </div>
      </section>

      {/* Required Statistic Cards */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Target Utilisation"
          value="70%"
          description="Effective instance capacity rule"
          icon={Activity}
          accent="sage"
        />
        <StatCard
          title="Pricing Options"
          value="5"
          description="IaaS (2), PaaS, SaaS & On-premise"
          icon={IndianRupee}
          accent="rust"
        />
        <StatCard
          title="Simulation Window"
          value="24 Hours"
          description="Hourly traffic & scaling simulation"
          icon={Clock}
          accent="sage"
        />
        <StatCard
          title="Storage Rate"
          value="₹2 / GB"
          description="Per GB billed monthly"
          icon={Database}
          accent="rust"
        />
      </section>

      {/* Charts */}
      <section className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <CostChart
          data={costRows}
          title="Cloud Cost Overview"
          subtitle={
            analysis
              ? `Monthly totals for "${analysis.workload.application_name}" (${VM_META[selectedVmSize].label} IaaS)`
              : 'Five pricing models pulled live from FastAPI'
          }
          headerRight={
            analysis && (
              <div className="inline-flex rounded-xl border border-[#E8EFE5] bg-[#FAFAF7] p-0.5 text-xs">
                {['small', 'medium', 'large'].map((size) => (
                  <button
                    key={size}
                    type="button"
                    onClick={() => setSelectedVmSize(size)}
                    className={`rounded-lg px-2.5 py-1 font-semibold capitalize transition ${
                      selectedVmSize === size
                        ? 'bg-white text-[#B45B40] shadow-xs'
                        : 'text-[#292B28]/60 hover:text-[#292B28]'
                    }`}
                  >
                    {size}
                  </button>
                ))}
              </div>
            )
          }
        />

        <TrafficChart
          trafficCurve={analysis?.trafficCurve || []}
          title="24-Hour Traffic Overview"
          subtitle={
            analysis
              ? `Source: ${getTrafficSourceLabel(analysis.workload)}`
              : 'Hourly requests per second (RPS) curve'
          }
        />
      </section>

      {/* Bottom Row: Recent Saved Scenarios + Project Overview */}
      <section className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        {/* Recent saved scenarios */}
        <div className="rounded-2xl border border-[#D9A18C]/70 bg-white p-6 shadow-sm xl:col-span-2">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-[#292B28] sm:text-lg">
                Recent Saved Scenarios
              </h3>
              <p className="text-xs text-[#292B28]/60">
                Latest workloads stored in Neon PostgreSQL
              </p>
            </div>
            <Link
              to="/scenarios"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#B45B40] hover:text-[#974830]"
            >
              View all
              <ArrowRight size={14} />
            </Link>
          </div>

          {scenariosLoading ? (
            <div className="space-y-2.5">
              {[1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="h-14 animate-pulse rounded-xl bg-[#E8EFE5]/60"
                />
              ))}
            </div>
          ) : scenariosError ? (
            <div className="rounded-xl border border-[#B45B40]/35 bg-[#B45B40]/5 p-4 text-xs text-[#7D3520]">
              Could not load saved scenarios: {scenariosError}
            </div>
          ) : recentScenarios.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#D9A18C] bg-[#FAFAF7] p-6 text-center">
              <FolderOpen size={24} className="mx-auto text-[#80A77F]" />
              <p className="mt-2 text-sm font-semibold text-[#292B28]">
                No saved scenarios yet
              </p>
              <p className="mt-1 text-xs text-[#292B28]/60">
                Run a workload analysis and save it to Neon PostgreSQL to compare over time.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#E8EFE5]">
              {recentScenarios.map((scenario) => (
                <div
                  key={scenario.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-1 last:pb-1"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#292B28]">
                      {scenario.application_name}
                    </p>
                    <p className="mt-0.5 text-xs text-[#292B28]/60">
                      {scenario.users.toLocaleString('en-IN')} users •{' '}
                      {scenario.storage_gb} GB storage •{' '}
                      {getTrafficSourceLabel(scenario)} •{' '}
                      {formatDateTime(scenario.created_at)}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      disabled={loadingScenarioId === scenario.id}
                      onClick={() => handleOpenScenario(scenario)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#80A77F]/60 bg-[#E8EFE5]/70 px-3 py-1.5 text-xs font-semibold text-[#292B28] transition hover:bg-[#E8EFE5] disabled:opacity-60"
                    >
                      {loadingScenarioId === scenario.id ? 'Loading...' : 'Analyze'}
                      <ArrowRight size={13} />
                    </button>
                    <button
                      type="button"
                      disabled={loadingScenarioId === scenario.id}
                      onClick={() => handleOpenScenario(scenario, '/final-report')}
                      title="Generate Final Card"
                      aria-label={`Generate final recommendation card for ${scenario.application_name}`}
                      className="inline-flex h-[30px] w-[30px] items-center justify-center rounded-xl border border-[#D9A18C] bg-[#B45B40]/10 text-[#B45B40] transition hover:bg-[#B45B40] hover:text-white disabled:opacity-60"
                    >
                      {loadingScenarioId === scenario.id ? (
                        <Loader2 size={13} className="animate-spin" />
                      ) : (
                        <Sparkles size={14} />
                      )}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Project highlights */}
        <div className="rounded-2xl border border-[#80A77F]/60 bg-white p-6 shadow-sm">
          <h3 className="text-base font-bold text-[#292B28] sm:text-lg">
            What CloudWise Evaluates
          </h3>
          <p className="mt-1 text-xs text-[#292B28]/60">
            Deterministic rules backed by your FastAPI engine
          </p>

          <ul className="mt-5 space-y-4">
            <li className="flex items-start gap-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#E8EFE5] text-[#5F855E]">
                <Layers size={16} />
              </div>
              <div>
                <p className="text-sm font-semibold text-[#292B28]">Service Model Fit</p>
                <p className="text-xs text-[#292B28]/65">
                  Selects IaaS or PaaS based on OS-level control requirements.
                </p>
              </div>
            </li>

            <li className="flex items-start gap-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#B45B40]/10 text-[#B45B40]">
                <ShieldCheck size={16} />
              </div>
              <div>
                <p className="text-sm font-semibold text-[#292B28]">Deployment Boundary</p>
                <p className="text-xs text-[#292B28]/65">
                  Routes campus-resident workloads to Private Cloud, others to Public Cloud.
                </p>
              </div>
            </li>

            <li className="flex items-start gap-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#E8EFE5] text-[#5F855E]">
                <TrendingUp size={16} />
              </div>
              <div>
                <p className="text-sm font-semibold text-[#292B28]">Elastic Scaling Lag</p>
                <p className="text-xs text-[#292B28]/65">
                  Simulates Small (100), Medium (200), and Large (400 RPS) VMs with a 1-hour scale-up delay.
                </p>
              </div>
            </li>

            <li className="flex items-start gap-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#B45B40]/10 text-[#B45B40]">
                <Cloud size={16} />
              </div>
              <div>
                <p className="text-sm font-semibold text-[#292B28]">Five-Way Cost Engine</p>
                <p className="text-xs text-[#292B28]/65">
                  Calculates compute, storage (₹2/GB), and transfer (₹5/GB) across every model.
                </p>
              </div>
            </li>
          </ul>
        </div>
      </section>
    </div>
  )
}

export default Dashboard

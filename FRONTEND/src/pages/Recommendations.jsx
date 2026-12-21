import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Activity,
  ArrowRight,
  BookmarkCheck,
  BookmarkPlus,
  Building2,
  Cpu,
  Database,
  Globe,
  IndianRupee,
  Loader2,
  Server,
  Sparkles,
  UploadCloud,
  Users,
} from 'lucide-react'
import RecommendationCard from '../components/RecommendationCard'
import EmptyState from '../components/EmptyState'
import AlertBanner from '../components/AlertBanner'
import { useWorkload } from '../context/WorkloadContext'
import { saveScenario } from '../services/api'
import { getTrafficSourceLabel } from '../utils/formatters'

function Recommendations() {
  const { analysis, markSavedScenario } = useWorkload()
  const [saving, setSaving] = useState(false)
  const [status, setStatus] = useState(null)

  if (!analysis?.recommendation || !analysis?.workload) {
    return (
      <div className="animate-fade-in">
        <EmptyState
          icon={Server}
          title="No recommendations generated yet"
          description="Submit your workload parameters in New Analysis to retrieve real service and deployment model recommendations from the FastAPI backend."
        />
      </div>
    )
  }

  const { workload, recommendation, savedScenarioId } = analysis
  const service = recommendation.service_model
  const deployment = recommendation.deployment_model

  const handleSave = async () => {
    setSaving(true)
    setStatus(null)
    try {
      const saved = await saveScenario(workload)
      markSavedScenario(saved.id)
      setStatus({
        type: 'success',
        message: `Scenario "${workload.application_name}" saved to Neon PostgreSQL (ID #${saved.id}).`,
      })
    } catch (err) {
      setStatus({ type: 'error', message: err.message })
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="animate-fade-in space-y-6">
      {status && (
        <AlertBanner
          type={status.type}
          message={status.message}
          onDismiss={() => setStatus(null)}
        />
      )}

      {/* Header strip */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#D9A18C]/60 bg-white p-6 shadow-sm">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#B45B40]">
            Backend Recommendation Output
          </p>
          <h3 className="mt-1 font-display text-2xl font-bold text-[#292B28]">
            {workload.application_name}
          </h3>
          <p className="mt-1 text-xs text-[#292B28]/60">
            Generated directly from <code className="rounded bg-[#E8EFE5] px-1.5 py-0.5">POST /api/recommend</code>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/final-report"
            state={{ playLoader: true }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#B45B40] px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#974830]"
          >
            <Sparkles size={14} />
            Generate Final Card
          </Link>
          {savedScenarioId ? (
            <span className="inline-flex items-center gap-1.5 rounded-xl bg-[#E8EFE5] px-3.5 py-2 text-xs font-semibold text-[#3F5F3E]">
              <BookmarkCheck size={15} />
              Saved as #{savedScenarioId}
            </span>
          ) : (
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#80A77F] bg-[#E8EFE5]/70 px-4 py-2 text-xs font-semibold text-[#292B28] transition hover:bg-[#E8EFE5] disabled:opacity-60"
            >
              {saving ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <BookmarkPlus size={14} />
              )}
              Save Scenario
            </button>
          )}
          <Link
            to="/analysis"
            state={
              savedScenarioId
                ? { editScenario: { ...workload, id: savedScenarioId } }
                : { prefillWorkload: workload }
            }
            className="rounded-xl border border-[#D9A18C] bg-white px-4 py-2 text-xs font-semibold text-[#292B28] transition hover:bg-[#FAFAF7]"
          >
            {savedScenarioId ? 'Edit Scenario' : 'Edit Inputs'}
          </Link>
        </div>
      </div>

      {/* Primary Recommendation Cards */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <RecommendationCard
          category="Service Model"
          model={service?.model || '—'}
          reason={service?.reason || 'No explanation returned by backend.'}
          icon={workload.os_control_required ? Cpu : Server}
          accent="sage"
          criteriaLabel="OS-level control required"
          criteriaValue={workload.os_control_required ? 'Yes' : 'No'}
        />

        <RecommendationCard
          category="Deployment Model"
          model={deployment?.model || '—'}
          reason={deployment?.reason || 'No explanation returned by backend.'}
          icon={workload.data_on_campus ? Building2 : Globe}
          accent="rust"
          criteriaLabel="Data must stay on campus"
          criteriaValue={workload.data_on_campus ? 'Yes' : 'No'}
        />
      </section>

      {/* Workload Summary */}
      <section className="rounded-2xl border border-[#D9A18C]/70 bg-white p-6 shadow-sm">
        <h3 className="text-base font-bold text-[#292B28]">Analyzed Workload Profile</h3>
        <p className="mt-0.5 text-xs text-[#292B28]/60">
          Exact parameters evaluated by CloudWise
        </p>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl bg-[#FAFAF7] p-4 ring-1 ring-[#E8EFE5]">
            <div className="flex items-center gap-2 text-xs font-medium text-[#292B28]/60">
              <Users size={15} className="text-[#80A77F]" />
              Users
            </div>
            <p className="mt-2 text-xl font-bold text-[#292B28]">
              {Number(workload.users).toLocaleString('en-IN')}
            </p>
          </div>

          <div className="rounded-xl bg-[#FAFAF7] p-4 ring-1 ring-[#E8EFE5]">
            <div className="flex items-center gap-2 text-xs font-medium text-[#292B28]/60">
              <Database size={15} className="text-[#B45B40]" />
              Storage Required
            </div>
            <p className="mt-2 text-xl font-bold text-[#292B28]">
              {workload.storage_gb} GB
            </p>
          </div>

          <div className="rounded-xl bg-[#FAFAF7] p-4 ring-1 ring-[#E8EFE5]">
            <div className="flex items-center gap-2 text-xs font-medium text-[#292B28]/60">
              <UploadCloud size={15} className="text-[#80A77F]" />
              Monthly Transfer Out
            </div>
            <p className="mt-2 text-xl font-bold text-[#292B28]">
              {workload.data_out_gb} GB
            </p>
          </div>

          <div className="rounded-xl bg-[#FAFAF7] p-4 ring-1 ring-[#E8EFE5]">
            <div className="flex items-center gap-2 text-xs font-medium text-[#292B28]/60">
              <Activity size={15} className="text-[#B45B40]" />
              Traffic Profile
            </div>
            <p className="mt-2 text-base font-bold text-[#292B28]">
              {getTrafficSourceLabel(workload)}
            </p>
          </div>
        </div>
      </section>

      {/* Next Step CTAs */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Link
          to="/costs"
          className="group flex items-center justify-between rounded-2xl border border-[#D9A18C]/70 bg-white p-5 shadow-sm transition hover:border-[#B45B40] hover:shadow-md"
        >
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#B45B40]/10 text-[#B45B40]">
              <IndianRupee size={20} />
            </div>
            <div>
              <p className="text-sm font-bold text-[#292B28]">Compare 5 Pricing Options</p>
              <p className="text-xs text-[#292B28]/60">
                Inspect compute, storage, and transfer totals in INR
              </p>
            </div>
          </div>
          <ArrowRight
            size={18}
            className="text-[#B45B40] transition-transform group-hover:translate-x-1"
          />
        </Link>

        <Link
          to="/elasticity"
          className="group flex items-center justify-between rounded-2xl border border-[#80A77F]/60 bg-white p-5 shadow-sm transition hover:border-[#80A77F] hover:shadow-md"
        >
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#E8EFE5] text-[#5F855E]">
              <Activity size={20} />
            </div>
            <div>
              <p className="text-sm font-bold text-[#292B28]">View Elasticity Simulation</p>
              <p className="text-xs text-[#292B28]/60">
                Explore 24-hour instance scaling &amp; lag impact
              </p>
            </div>
          </div>
          <ArrowRight
            size={18}
            className="text-[#5F855E] transition-transform group-hover:translate-x-1"
          />
        </Link>
      </section>
    </div>
  )
}

export default Recommendations

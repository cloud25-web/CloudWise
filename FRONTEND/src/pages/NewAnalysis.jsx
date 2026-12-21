import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  BookmarkPlus,
  Building2,
  CheckCircle2,
  Cpu,
  GraduationCap,
  Loader2,
  Pencil,
  SlidersHorizontal,
  Sparkles,
  UtensilsCrossed,
  X,
} from 'lucide-react'
import AlertBanner from '../components/AlertBanner'
import TrafficChart from '../components/TrafficChart'
import { useWorkload } from '../context/WorkloadContext'
import { saveScenario, updateScenario } from '../services/api'
import { formatHour } from '../utils/formatters'

const INITIAL_CURVE = Array(24).fill('')

const EMPTY_FORM = {
  application_name: '',
  users: '',
  storage_gb: '',
  data_out_gb: '',
  os_control_required: false,
  data_on_campus: false,
}

function mapWorkloadToForm(workload) {
  return {
    application_name: workload.application_name ?? '',
    users: workload.users !== undefined && workload.users !== null ? String(workload.users) : '',
    storage_gb:
      workload.storage_gb !== undefined && workload.storage_gb !== null
        ? String(workload.storage_gb)
        : '',
    data_out_gb:
      workload.data_out_gb !== undefined && workload.data_out_gb !== null
        ? String(workload.data_out_gb)
        : '',
    os_control_required: Boolean(workload.os_control_required),
    data_on_campus: Boolean(workload.data_on_campus),
  }
}

function mapWorkloadToTraffic(workload) {
  if (Array.isArray(workload.traffic_curve) && workload.traffic_curve.length === 24) {
    return {
      mode: 'custom',
      curve: workload.traffic_curve.map((v) => String(v)),
    }
  }
  return {
    mode: workload.traffic_template === 'food_delivery' ? 'food_delivery' : 'college_erp',
    curve: INITIAL_CURVE,
  }
}

const TEMPLATE_OPTIONS = [
  {
    id: 'college_erp',
    name: 'College ERP',
    subtitle: 'Daytime academic & portal peak pattern',
    icon: GraduationCap,
  },
  {
    id: 'food_delivery',
    name: 'Food Delivery',
    subtitle: 'Afternoon & late-evening dining surge',
    icon: UtensilsCrossed,
  },
  {
    id: 'custom',
    name: 'Custom 24-Hour Curve',
    subtitle: 'Enter your own 24 hourly RPS values',
    icon: SlidersHorizontal,
  },
]

function NewAnalysis() {
  const location = useLocation()
  const editId = location.state?.editScenario?.id ?? 'create'
  return <NewAnalysisForm key={`${editId}-${location.key}`} location={location} />
}

function NewAnalysisForm({ location }) {
  const navigate = useNavigate()
  const { analyzeWorkload, isAnalyzing, markSavedScenario } = useWorkload()

  const incomingEdit = location.state?.editScenario ?? null
  const incomingPrefill = !incomingEdit ? location.state?.prefillWorkload ?? null : null
  const seedWorkload = incomingEdit || incomingPrefill
  const seedTraffic = seedWorkload ? mapWorkloadToTraffic(seedWorkload) : null

  const [editingScenario, setEditingScenario] = useState(() =>
    incomingEdit
      ? {
          id: incomingEdit.id,
          displayNumber: location.state?.displayNumber ?? null,
          application_name: incomingEdit.application_name ?? '',
        }
      : null
  )
  const [form, setForm] = useState(() =>
    seedWorkload ? mapWorkloadToForm(seedWorkload) : EMPTY_FORM
  )
  const [trafficMode, setTrafficMode] = useState(() => seedTraffic?.mode ?? 'college_erp')
  const [customCurve, setCustomCurve] = useState(() => seedTraffic?.curve ?? INITIAL_CURVE)
  const [bulkText, setBulkText] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const [errorMessage, setErrorMessage] = useState('')
  const [successInfo, setSuccessInfo] = useState(null)
  const [isSaving, setIsSaving] = useState(false)
  const [isUpdating, setIsUpdating] = useState(false)
  const [saveMessage, setSaveMessage] = useState('')

  const isEditMode = editingScenario !== null

  const resetToCreateMode = () => {
    setEditingScenario(null)
    setForm(EMPTY_FORM)
    setTrafficMode('college_erp')
    setCustomCurve(INITIAL_CURVE)
    setBulkText('')
    setFieldErrors({})
    setErrorMessage('')
    setSaveMessage('')
    navigate('/analysis', { replace: true, state: null })
  }

  const preventWheelChange = (e) => {
    e.currentTarget.blur()
  }

  const handleChange = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }))
    setFieldErrors((prev) => ({ ...prev, [key]: undefined }))
  }

  const handleCurveChange = (hour, value) => {
    setCustomCurve((prev) => {
      const next = [...prev]
      next[hour] = value
      return next
    })
    setFieldErrors((prev) => ({ ...prev, traffic: undefined }))
  }

  const applyBulkCurve = () => {
    const tokens = bulkText
      .split(/[\s,;]+/)
      .map((t) => t.trim())
      .filter(Boolean)
    if (tokens.length !== 24 || tokens.some((t) => Number.isNaN(Number(t)) || Number(t) < 0)) {
      setFieldErrors((prev) => ({
        ...prev,
        traffic: 'Please enter exactly 24 non-negative numbers separated by commas or spaces.',
      }))
      return
    }
    setCustomCurve(tokens)
    setFieldErrors((prev) => ({ ...prev, traffic: undefined }))
  }

  const validateAndBuildPayload = () => {
    const errors = {}
    const name = form.application_name.trim()
    const users = Number(form.users)
    const storage = Number(form.storage_gb)
    const dataOut = Number(form.data_out_gb)

    if (!name) errors.application_name = 'Application name is required.'
    if (name.length > 100) errors.application_name = 'Must be 100 characters or fewer.'

    if (form.users === '' || !Number.isInteger(users) || users <= 0) {
      errors.users = 'Enter a whole number greater than 0.'
    }
    if (form.storage_gb === '' || Number.isNaN(storage) || storage < 0) {
      errors.storage_gb = 'Enter a valid number (0 or higher).'
    }
    if (form.data_out_gb === '' || Number.isNaN(dataOut) || dataOut < 0) {
      errors.data_out_gb = 'Enter a valid number (0 or higher).'
    }

    let trafficCurve = null
    let trafficTemplate = null

    if (trafficMode === 'custom') {
      const parsed = customCurve.map((v) => (v === '' ? NaN : Number(v)))
      if (parsed.some((n) => Number.isNaN(n) || n < 0)) {
        errors.traffic =
          'Provide 24 non-negative request-per-second values (00:00 through 23:00).'
      } else {
        trafficCurve = parsed
      }
    } else {
      trafficTemplate = trafficMode
    }

    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) return null

    return {
      application_name: name,
      users,
      storage_gb: storage,
      data_out_gb: dataOut,
      os_control_required: form.os_control_required,
      data_on_campus: form.data_on_campus,
      traffic_curve: trafficCurve,
      traffic_template: trafficTemplate,
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setErrorMessage('')
    setSuccessInfo(null)
    setSaveMessage('')

    const payload = validateAndBuildPayload()
    if (!payload) return

    if (isEditMode) {
      setIsUpdating(true)
      try {
        const updated = await updateScenario(editingScenario.id, payload)
        const updatedLabel = editingScenario.displayNumber
          ? `Scenario #${editingScenario.displayNumber}`
          : 'Scenario'
        setEditingScenario(null)
        navigate('/scenarios', {
          replace: true,
          state: {
            flashMessage: `${updatedLabel} ("${updated?.scenario?.application_name ?? payload.application_name}") updated successfully.`,
          },
        })
      } catch (err) {
        setErrorMessage(err.message)
      } finally {
        setIsUpdating(false)
      }
      return
    }

    try {
      const result = await analyzeWorkload(payload)
      setSuccessInfo(result)
    } catch (err) {
      setErrorMessage(err.message)
    }
  }

  const handleSaveScenario = async () => {
    if (isEditMode) return
    const payload = validateAndBuildPayload()
    if (!payload) return

    setIsSaving(true)
    setErrorMessage('')
    setSaveMessage('')
    try {
      const saved = await saveScenario(payload)
      if (saved?.id) markSavedScenario(saved.id)
      setSaveMessage(`Scenario saved to Neon PostgreSQL.`)
    } catch (err) {
      setErrorMessage(err.message)
    } finally {
      setIsSaving(false)
    }
  }

  const customPreviewReady =
    trafficMode === 'custom' &&
    customCurve.every((v) => v !== '' && !Number.isNaN(Number(v)) && Number(v) >= 0)

  return (
    <div className="animate-fade-in space-y-6">
      {isEditMode && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#80A77F] bg-[#E8EFE5]/75 px-5 py-4 shadow-sm">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#5F855E] ring-1 ring-[#80A77F]/40">
              <Pencil size={17} />
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#3F5F3E]">
                Edit Mode
                {editingScenario.displayNumber ? ` · Scenario #${editingScenario.displayNumber}` : ''}
              </p>
              <p className="mt-0.5 text-sm font-medium text-[#292B28]">
                Updating <strong>&ldquo;{editingScenario.application_name}&rdquo;</strong>.
                Submitting will update the existing database record instead of creating a new one.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={resetToCreateMode}
            disabled={isUpdating}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#D9A18C] bg-white px-3.5 py-2 text-xs font-semibold text-[#292B28] transition hover:bg-[#FAFAF7] disabled:opacity-50"
          >
            <X size={14} />
            Cancel Edit
          </button>
        </div>
      )}

      {errorMessage && (
        <AlertBanner
          type="error"
          title={isEditMode ? 'Update could not be completed' : 'Analysis could not be completed'}
          message={errorMessage}
          onDismiss={() => setErrorMessage('')}
        />
      )}

      {successInfo && (
        <div className="rounded-2xl border border-[#80A77F] bg-[#E8EFE5]/75 p-5 shadow-sm">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
            <div className="flex items-start gap-3">
              <CheckCircle2 size={22} className="mt-0.5 shrink-0 text-[#4A6B49]" />
              <div>
                <h3 className="text-sm font-bold text-[#292B28] sm:text-base">
                  Analysis complete for &ldquo;{successInfo.workload.application_name}&rdquo;
                </h3>
                <p className="mt-0.5 text-xs text-[#292B28]/75 sm:text-sm">
                  Recommended:{' '}
                  <strong>{successInfo.recommendation?.service_model?.model}</strong> on{' '}
                  <strong>{successInfo.recommendation?.deployment_model?.model}</strong>. All
                  costs and 24-hour elasticity curves are updated across CloudWise.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <Link
                to="/final-report"
                state={{ playLoader: true }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#B45B40] px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#974830] sm:text-sm"
              >
                <Sparkles size={15} />
                Generate Final Card
              </Link>
              <Link
                to="/recommendations"
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#80A77F] bg-white px-4 py-2 text-xs font-semibold text-[#292B28] transition hover:bg-[#FAFAF7] sm:text-sm"
              >
                Recommendations
                <ArrowRight size={14} />
              </Link>
              <Link
                to="/costs"
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#80A77F] bg-white px-4 py-2 text-xs font-semibold text-[#292B28] transition hover:bg-[#FAFAF7] sm:text-sm"
              >
                Cost Comparison
              </Link>
              <Link
                to="/elasticity"
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#80A77F] bg-white px-4 py-2 text-xs font-semibold text-[#292B28] transition hover:bg-[#FAFAF7] sm:text-sm"
              >
                Elasticity
              </Link>
            </div>
          </div>
        </div>
      )}

      {saveMessage && (
        <AlertBanner
          type="success"
          title="Saved to database"
          message={saveMessage}
          onDismiss={() => setSaveMessage('')}
        />
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-6">
        {/* Workload Specifications */}
        <section className="rounded-2xl border border-[#D9A18C]/70 bg-white p-6 shadow-sm sm:p-7">
          <div className="mb-6">
            <h3 className="text-lg font-bold text-[#292B28]">Workload Details</h3>
            <p className="mt-1 text-xs text-[#292B28]/60">
              Validated against the FastAPI <code className="rounded bg-[#E8EFE5] px-1.5 py-0.5 text-[11px]">Workload</code> schema before submission.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <div className="md:col-span-2">
              <label
                htmlFor="application_name"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#292B28]/70"
              >
                Application Name
              </label>
              <input
                id="application_name"
                type="text"
                maxLength={100}
                placeholder="e.g., Campus ERP Portal"
                value={form.application_name}
                onChange={(e) => handleChange('application_name', e.target.value)}
                className={`w-full rounded-xl border bg-[#FAFAF7] px-4 py-3 text-sm text-[#292B28] outline-none transition focus:bg-white focus:ring-2 ${
                  fieldErrors.application_name
                    ? 'border-[#B45B40] focus:ring-[#B45B40]/25'
                    : 'border-[#D9A18C]/60 focus:border-[#80A77F] focus:ring-[#80A77F]/25'
                }`}
              />
              {fieldErrors.application_name && (
                <p className="mt-1 text-xs font-medium text-[#B45B40]">
                  {fieldErrors.application_name}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="users"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#292B28]/70"
              >
                Number of Users
              </label>
              <input
                id="users"
                type="number"
                min="1"
                step="1"
                placeholder="e.g., 500"
                value={form.users}
                onChange={(e) => handleChange('users', e.target.value)}
                onWheel={preventWheelChange}
                className={`w-full rounded-xl border bg-[#FAFAF7] px-4 py-3 text-sm text-[#292B28] outline-none transition focus:bg-white focus:ring-2 ${
                  fieldErrors.users
                    ? 'border-[#B45B40] focus:ring-[#B45B40]/25'
                    : 'border-[#D9A18C]/60 focus:border-[#80A77F] focus:ring-[#80A77F]/25'
                }`}
              />
              <p className="mt-1 text-[11px] text-[#292B28]/50">
                Used for SaaS subscription pricing (₹150 / user / month).
              </p>
              {fieldErrors.users && (
                <p className="mt-1 text-xs font-medium text-[#B45B40]">{fieldErrors.users}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="storage_gb"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#292B28]/70"
              >
                Storage Required (GB)
              </label>
              <input
                id="storage_gb"
                type="number"
                min="0"
                step="any"
                placeholder="e.g., 250"
                value={form.storage_gb}
                onChange={(e) => handleChange('storage_gb', e.target.value)}
                onWheel={preventWheelChange}
                className={`w-full rounded-xl border bg-[#FAFAF7] px-4 py-3 text-sm text-[#292B28] outline-none transition focus:bg-white focus:ring-2 ${
                  fieldErrors.storage_gb
                    ? 'border-[#B45B40] focus:ring-[#B45B40]/25'
                    : 'border-[#D9A18C]/60 focus:border-[#80A77F] focus:ring-[#80A77F]/25'
                }`}
              />
              <p className="mt-1 text-[11px] text-[#292B28]/50">
                Billed at ₹2 / GB / month for IaaS, PaaS, and On-premise.
              </p>
              {fieldErrors.storage_gb && (
                <p className="mt-1 text-xs font-medium text-[#B45B40]">
                  {fieldErrors.storage_gb}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="data_out_gb"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#292B28]/70"
              >
                Monthly Data Transfer Out (GB)
              </label>
              <input
                id="data_out_gb"
                type="number"
                min="0"
                step="any"
                placeholder="e.g., 120"
                value={form.data_out_gb}
                onChange={(e) => handleChange('data_out_gb', e.target.value)}
                onWheel={preventWheelChange}
                className={`w-full rounded-xl border bg-[#FAFAF7] px-4 py-3 text-sm text-[#292B28] outline-none transition focus:bg-white focus:ring-2 ${
                  fieldErrors.data_out_gb
                    ? 'border-[#B45B40] focus:ring-[#B45B40]/25'
                    : 'border-[#D9A18C]/60 focus:border-[#80A77F] focus:ring-[#80A77F]/25'
                }`}
              />
              <p className="mt-1 text-[11px] text-[#292B28]/50">
                Egress bandwidth billed at ₹5 / GB / month.
              </p>
              {fieldErrors.data_out_gb && (
                <p className="mt-1 text-xs font-medium text-[#B45B40]">
                  {fieldErrors.data_out_gb}
                </p>
              )}
            </div>
          </div>

          {/* Yes/No Decision Controls */}
          <div className="mt-6 grid grid-cols-1 gap-4 border-t border-[#E8EFE5] pt-6 md:grid-cols-2">
            <div className="rounded-xl border border-[#E8EFE5] bg-[#FAFAF7] p-4">
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#E8EFE5] text-[#5F855E]">
                  <Cpu size={18} />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-semibold text-[#292B28]">
                    Is OS-level control required?
                  </p>
                  <p className="mt-0.5 text-xs text-[#292B28]/60">
                    Determines whether CloudWise recommends IaaS (Yes) or PaaS (No).
                  </p>
                  <div className="mt-3 inline-flex rounded-xl border border-[#D9A18C]/60 bg-white p-1">
                    <button
                      type="button"
                      onClick={() => handleChange('os_control_required', true)}
                      className={`rounded-lg px-4 py-1.5 text-xs font-semibold transition ${
                        form.os_control_required
                          ? 'bg-[#B45B40] text-white'
                          : 'text-[#292B28]/70 hover:text-[#292B28]'
                      }`}
                    >
                      Yes
                    </button>
                    <button
                      type="button"
                      onClick={() => handleChange('os_control_required', false)}
                      className={`rounded-lg px-4 py-1.5 text-xs font-semibold transition ${
                        !form.os_control_required
                          ? 'bg-[#80A77F] text-white'
                          : 'text-[#292B28]/70 hover:text-[#292B28]'
                      }`}
                    >
                      No
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-[#E8EFE5] bg-[#FAFAF7] p-4">
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#B45B40]/10 text-[#B45B40]">
                  <Building2 size={18} />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-semibold text-[#292B28]">
                    Must data stay on campus?
                  </p>
                  <p className="mt-0.5 text-xs text-[#292B28]/60">
                    Determines whether CloudWise recommends Private Cloud (Yes) or Public Cloud (No).
                  </p>
                  <div className="mt-3 inline-flex rounded-xl border border-[#D9A18C]/60 bg-white p-1">
                    <button
                      type="button"
                      onClick={() => handleChange('data_on_campus', true)}
                      className={`rounded-lg px-4 py-1.5 text-xs font-semibold transition ${
                        form.data_on_campus
                          ? 'bg-[#B45B40] text-white'
                          : 'text-[#292B28]/70 hover:text-[#292B28]'
                      }`}
                    >
                      Yes
                    </button>
                    <button
                      type="button"
                      onClick={() => handleChange('data_on_campus', false)}
                      className={`rounded-lg px-4 py-1.5 text-xs font-semibold transition ${
                        !form.data_on_campus
                          ? 'bg-[#80A77F] text-white'
                          : 'text-[#292B28]/70 hover:text-[#292B28]'
                      }`}
                    >
                      No
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Traffic Profile Selection */}
        <section className="rounded-2xl border border-[#D9A18C]/70 bg-white p-6 shadow-sm sm:p-7">
          <div className="mb-5">
            <h3 className="text-lg font-bold text-[#292B28]">24-Hour Traffic Profile</h3>
            <p className="mt-1 text-xs text-[#292B28]/60">
              Choose one backend traffic template or enter 24 custom hourly request-per-second (RPS) values.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {TEMPLATE_OPTIONS.map((option) => {
              const Icon = option.icon
              const isSelected = trafficMode === option.id
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => {
                    setTrafficMode(option.id)
                    setFieldErrors((prev) => ({ ...prev, traffic: undefined }))
                  }}
                  className={`flex flex-col items-start rounded-2xl border p-4 text-left transition ${
                    isSelected
                      ? 'border-[#B45B40] bg-[#E8EFE5]/55 shadow-sm ring-1 ring-[#B45B40]/30'
                      : 'border-[#E8EFE5] bg-[#FAFAF7] hover:border-[#80A77F]'
                  }`}
                >
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                      isSelected
                        ? 'bg-[#B45B40] text-white'
                        : 'bg-[#E8EFE5] text-[#5F855E]'
                    }`}
                  >
                    <Icon size={20} />
                  </div>
                  <p className="mt-3 text-sm font-bold text-[#292B28]">{option.name}</p>
                  <p className="mt-1 text-xs text-[#292B28]/60">{option.subtitle}</p>
                </button>
              )
            })}
          </div>

          {trafficMode === 'custom' && (
            <div className="mt-6 space-y-5 border-t border-[#E8EFE5] pt-6">
              {/* Quick comma-separated paste helper */}
              <div className="rounded-xl border border-[#E8EFE5] bg-[#FAFAF7] p-4">
                <label
                  htmlFor="bulk-curve"
                  className="block text-xs font-semibold text-[#292B28]/75"
                >
                  Quick fill (optional): paste 24 comma- or space-separated RPS values
                </label>
                <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                  <input
                    id="bulk-curve"
                    type="text"
                    placeholder="10, 10, 15, 20, ..."
                    value={bulkText}
                    onChange={(e) => setBulkText(e.target.value)}
                    className="flex-1 rounded-xl border border-[#D9A18C]/60 bg-white px-3 py-2 text-xs text-[#292B28] outline-none focus:border-[#80A77F]"
                  />
                  <button
                    type="button"
                    onClick={applyBulkCurve}
                    className="rounded-xl border border-[#80A77F] bg-[#E8EFE5] px-4 py-2 text-xs font-semibold text-[#292B28] transition hover:bg-[#80A77F] hover:text-white"
                  >
                    Apply Values
                  </button>
                </div>
              </div>

              {/* 24 hourly inputs */}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8">
                {customCurve.map((val, hour) => (
                  <div key={hour}>
                    <label
                      htmlFor={`hour-${hour}`}
                      className="mb-1 block text-[11px] font-semibold text-[#292B28]/60"
                    >
                      {formatHour(hour)}
                    </label>
                    <input
                      id={`hour-${hour}`}
                      type="number"
                      min="0"
                      step="any"
                      placeholder="RPS"
                      value={val}
                      onChange={(e) => handleCurveChange(hour, e.target.value)}
                      onWheel={preventWheelChange}
                      className="w-full rounded-lg border border-[#D9A18C]/60 bg-[#FAFAF7] px-2.5 py-2 text-xs font-medium text-[#292B28] outline-none focus:border-[#80A77F] focus:bg-white"
                    />
                  </div>
                ))}
              </div>

              {customPreviewReady && (
                <TrafficChart
                  trafficCurve={customCurve.map(Number)}
                  title="Custom Traffic Preview"
                  subtitle="Preview of your entered 24-hour RPS curve"
                  height={220}
                />
              )}
            </div>
          )}

          {fieldErrors.traffic && (
            <p className="mt-4 text-xs font-medium text-[#B45B40]">{fieldErrors.traffic}</p>
          )}
        </section>

        {/* Actions */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E8EFE5] bg-white px-6 py-4 shadow-sm">
          {isEditMode ? (
            <p className="text-xs text-[#292B28]/60">
              Calls <code className="rounded bg-[#FAFAF7] px-1.5 py-0.5">PUT /api/scenarios/&#123;id&#125;</code>{' '}
              to update this existing Neon PostgreSQL record in place.
            </p>
          ) : (
            <p className="text-xs text-[#292B28]/60">
              Calls <code className="rounded bg-[#FAFAF7] px-1.5 py-0.5">/api/workload</code>,{' '}
              <code className="rounded bg-[#FAFAF7] px-1.5 py-0.5">/api/traffic</code>,{' '}
              <code className="rounded bg-[#FAFAF7] px-1.5 py-0.5">/api/recommend</code>,{' '}
              <code className="rounded bg-[#FAFAF7] px-1.5 py-0.5">/api/cost/compare</code>, and{' '}
              <code className="rounded bg-[#FAFAF7] px-1.5 py-0.5">/api/elasticity</code>.
            </p>
          )}

          <div className="flex flex-wrap items-center gap-3">
            {isEditMode ? (
              <>
                <button
                  type="button"
                  onClick={resetToCreateMode}
                  disabled={isUpdating}
                  className="inline-flex items-center gap-2 rounded-xl border border-[#D9A18C] bg-white px-4 py-2.5 text-sm font-semibold text-[#292B28] transition hover:bg-[#FAFAF7] disabled:opacity-60"
                >
                  <X size={16} />
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={isUpdating}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#B45B40] px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#974830] disabled:opacity-60"
                >
                  {isUpdating ? (
                    <>
                      <Loader2 size={16} className="animate-spin" />
                      Updating Scenario...
                    </>
                  ) : (
                    <>
                      <Pencil size={16} />
                      Update Scenario
                    </>
                  )}
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={handleSaveScenario}
                  disabled={isSaving || isAnalyzing}
                  className="inline-flex items-center gap-2 rounded-xl border border-[#80A77F] bg-[#E8EFE5]/75 px-4 py-2.5 text-sm font-semibold text-[#292B28] transition hover:bg-[#E8EFE5] disabled:opacity-60"
                >
                  {isSaving ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : (
                    <BookmarkPlus size={16} />
                  )}
                  Save Scenario
                </button>

                <button
                  type="submit"
                  disabled={isAnalyzing}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#B45B40] px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#974830] disabled:opacity-60"
                >
                  {isAnalyzing ? (
                    <>
                      <Loader2 size={16} className="animate-spin" />
                      Analyzing Workload...
                    </>
                  ) : (
                    <>
                      <Sparkles size={16} />
                      Create Analysis
                    </>
                  )}
                </button>
              </>
            )}
          </div>
        </div>
      </form>
    </div>
  )
}

export default NewAnalysis

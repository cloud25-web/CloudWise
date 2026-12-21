import { useCallback, useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import {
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
  ArrowRight,
  BookmarkPlus,
  Eye,
  FolderOpen,
  GitCompare,
  Loader2,
  Pencil,
  RefreshCw,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react'
import AlertBanner from '../components/AlertBanner'
import { useWorkload } from '../context/WorkloadContext'
import {
  compareScenarios,
  deleteScenario,
  getScenarioById,
  getScenarios,
  saveScenario,
} from '../services/api'
import {
  buildFiveOptionRows,
  formatCompactINR,
  formatDateTime,
  formatINR,
  getTrafficSourceLabel,
  VM_META,
} from '../utils/formatters'

function CompareTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-xl border border-[#D9A18C] bg-white p-3.5 text-xs shadow-lg">
      <p className="font-bold text-[#292B28]">{label}</p>
      <div className="mt-2 space-y-1">
        {payload.map((entry) => (
          <div key={entry.dataKey} className="flex justify-between gap-5">
            <span style={{ color: entry.color }} className="font-semibold">
              {entry.name}
            </span>
            <span className="font-bold text-[#292B28]">{formatINR(entry.value)}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

function SavedScenarios() {
  const location = useLocation()
  const navigate = useNavigate()
  const { analysis, analyzeWorkload, markSavedScenario } = useWorkload()

  const [scenarios, setScenarios] = useState([])
  const [loading, setLoading] = useState(true)
  const [alert, setAlert] = useState(() =>
    location.state?.flashMessage
      ? { type: 'success', message: location.state.flashMessage }
      : null
  )

  useEffect(() => {
    if (location.state?.flashMessage) {
      navigate('/scenarios', { replace: true, state: null })
    }
  }, [location.state, navigate])

  const [selectedDetail, setSelectedDetail] = useState(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [analyzingId, setAnalyzingId] = useState(null)

  const [savingActive, setSavingActive] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deletingId, setDeletingId] = useState(null)

  const [compareId1, setCompareId1] = useState('')
  const [compareId2, setCompareId2] = useState('')
  const [compareVmSize, setCompareVmSize] = useState('small')
  const [comparing, setComparing] = useState(false)
  const [comparisonResult, setComparisonResult] = useState(null)

  const syncCompareSelections = useCallback((list) => {
    const validIds = new Set(list.map((item) => String(item.id)))
    setCompareId1((prev) => {
      if (prev && validIds.has(prev)) return prev
      return list[0] ? String(list[0].id) : ''
    })
    setCompareId2((prev) => {
      if (prev && validIds.has(prev)) return prev
      return list[1] ? String(list[1].id) : ''
    })
    setComparisonResult((prev) => {
      if (!prev) return null
      const id1Valid = validIds.has(String(prev.scenario_1?.id))
      const id2Valid = validIds.has(String(prev.scenario_2?.id))
      return id1Valid && id2Valid ? prev : null
    })
  }, [])

  const loadList = useCallback(async () => {
    setLoading(true)
    try {
      const list = await getScenarios()
      setScenarios(list)
      syncCompareSelections(list)
    } catch (err) {
      setAlert({ type: 'error', message: err.message })
    } finally {
      setLoading(false)
    }
  }, [syncCompareSelections])

  useEffect(() => {
    let active = true
    getScenarios()
      .then((list) => {
        if (!active) return
        setScenarios(list)
        if (list.length >= 2) {
          setCompareId1((prev) => prev || String(list[0].id))
          setCompareId2((prev) => prev || String(list[1].id))
        } else if (list.length === 1) {
          setCompareId1((prev) => prev || String(list[0].id))
        }
      })
      .catch((err) => {
        if (active) setAlert({ type: 'error', message: err.message })
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const handleSaveCurrent = async () => {
    if (!analysis?.workload) {
      navigate('/analysis')
      return
    }
    setSavingActive(true)
    setAlert(null)
    try {
      const saved = await saveScenario(analysis.workload)
      markSavedScenario(saved.id)
      setAlert({
        type: 'success',
        message: `Saved "${analysis.workload.application_name}" to Neon PostgreSQL.`,
      })
      await loadList()
    } catch (err) {
      setAlert({ type: 'error', message: err.message })
    } finally {
      setSavingActive(false)
    }
  }

  const handleInspectScenario = async (id) => {
    setDetailLoading(true)
    setAlert(null)
    try {
      const detail = await getScenarioById(id)
      setSelectedDetail(detail)
    } catch (err) {
      setAlert({ type: 'error', message: err.message })
    } finally {
      setDetailLoading(false)
    }
  }

  const handleLoadIntoWorkspace = async (scenario, target = '/recommendations') => {
    setAnalyzingId(scenario.id)
    setAlert(null)
    try {
      await analyzeWorkload(scenario, { savedScenarioId: scenario.id })
      if (target === '/final-report') {
        navigate('/final-report', { state: { playLoader: true } })
      } else {
        navigate(target)
      }
    } catch (err) {
      setAlert({ type: 'error', message: err.message })
    } finally {
      setAnalyzingId(null)
    }
  }

  useEffect(() => {
    if (!deleteTarget) return undefined
    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !deletingId) {
        setDeleteTarget(null)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [deleteTarget, deletingId])

  const displayNumberById = Object.fromEntries(
    scenarios.map((item, index) => [String(item.id), index + 1])
  )
  const getDisplayNumber = (id) => displayNumberById[String(id)] ?? null

  const handleConfirmDelete = async () => {
    if (!deleteTarget || deletingId !== null) return

    const target = deleteTarget
    const targetDisplayNumber = getDisplayNumber(target.id)
    const displayLabel = targetDisplayNumber ? `#${targetDisplayNumber}` : 'Selected'
    setDeletingId(target.id)
    setAlert(null)

    try {
      await deleteScenario(target.id)

      if (selectedDetail?.id === target.id) {
        setSelectedDetail(null)
      }

      // Preserve active in-memory analysis; only clear stale Neon scenario ID link.
      if (analysis?.savedScenarioId && String(analysis.savedScenarioId) === String(target.id)) {
        markSavedScenario(null)
      }

      setDeleteTarget(null)
      setAlert({
        type: 'success',
        message: `Scenario ${displayLabel} ("${target.application_name}") was deleted from Neon PostgreSQL.`,
      })

      await loadList()
    } catch (err) {
      setAlert({
        type: 'error',
        message: `Could not delete scenario ${displayLabel}: ${err.message}`,
      })
    } finally {
      setDeletingId(null)
    }
  }

  const handleCompare = async (e) => {
    e.preventDefault()
    if (!compareId1 || !compareId2) {
      setAlert({ type: 'error', message: 'Select two scenarios to compare.' })
      return
    }
    if (compareId1 === compareId2) {
      setAlert({ type: 'error', message: 'Please choose two different scenarios.' })
      return
    }

    setComparing(true)
    setAlert(null)
    try {
      const result = await compareScenarios(compareId1, compareId2)
      setComparisonResult(result)
    } catch (err) {
      setAlert({ type: 'error', message: err.message })
      setComparisonResult(null)
    } finally {
      setComparing(false)
    }
  }

  const buildComparisonChartRows = () => {
    if (!comparisonResult) return []
    const rows1 = buildFiveOptionRows(comparisonResult.scenario_1.costs, compareVmSize)
    const rows2 = buildFiveOptionRows(comparisonResult.scenario_2.costs, compareVmSize)
    return rows1.map((row, index) => ({
      option: row.label,
      shortLabel: row.shortLabel,
      s1: row.total,
      s2: rows2[index]?.total ?? 0,
      diff: (rows2[index]?.total ?? 0) - row.total,
    }))
  }

  const comparisonRows = buildComparisonChartRows()

  return (
    <div className="animate-fade-in space-y-6">
      {alert && (
        <AlertBanner
          type={alert.type}
          message={alert.message}
          onDismiss={() => setAlert(null)}
        />
      )}

      {/* Action bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#D9A18C]/60 bg-white p-5 shadow-sm">
        <div>
          <h3 className="text-lg font-bold text-[#292B28]">Neon PostgreSQL Scenarios</h3>
          <p className="mt-0.5 text-xs text-[#292B28]/60">
            {scenarios.length} saved scenario{scenarios.length === 1 ? '' : 's'} retrieved from{' '}
            <code className="rounded bg-[#E8EFE5] px-1.5 py-0.5">GET /api/scenarios</code>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={loadList}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#D9A18C]/70 bg-white px-3.5 py-2 text-xs font-semibold text-[#292B28] transition hover:bg-[#FAFAF7]"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            Refresh
          </button>

          <button
            type="button"
            onClick={handleSaveCurrent}
            disabled={savingActive}
            className="inline-flex items-center gap-2 rounded-xl bg-[#B45B40] px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#974830] disabled:opacity-60 sm:text-sm"
          >
            {savingActive ? (
              <Loader2 size={15} className="animate-spin" />
            ) : (
              <BookmarkPlus size={15} />
            )}
            {analysis?.workload ? 'Save Active Workload' : 'New Workload Scenario'}
          </button>
        </div>
      </div>

      {/* Saved Scenarios List */}
      <section className="rounded-2xl border border-[#D9A18C]/70 bg-white shadow-sm">
        <div className="border-b border-[#E8EFE5] px-6 py-4">
          <h3 className="text-base font-bold text-[#292B28]">All Saved Scenarios</h3>
        </div>

        {loading ? (
          <div className="space-y-3 p-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-16 animate-pulse rounded-xl bg-[#E8EFE5]/60" />
            ))}
          </div>
        ) : scenarios.length === 0 ? (
          <div className="p-10 text-center">
            <FolderOpen size={30} className="mx-auto text-[#80A77F]" />
            <h4 className="mt-3 text-base font-bold text-[#292B28]">No saved scenarios found</h4>
            <p className="mt-1 text-xs text-[#292B28]/60">
              Create and save your first workload analysis to compare architectures side by side.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[740px] text-left text-sm">
              <thead>
                <tr className="border-b border-[#E8EFE5] bg-[#FAFAF7] text-xs uppercase tracking-wide text-[#292B28]/60">
                  <th className="px-6 py-3 font-semibold">#</th>
                  <th className="px-6 py-3 font-semibold">Application</th>
                  <th className="px-6 py-3 text-right font-semibold">Users</th>
                  <th className="px-6 py-3 text-right font-semibold">Storage / Out</th>
                  <th className="px-6 py-3 font-semibold">Traffic Source</th>
                  <th className="px-6 py-3 font-semibold">Saved</th>
                  <th className="px-6 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8EFE5]">
                {scenarios.map((s, index) => {
                  const displayNo = index + 1
                  return (
                  <tr key={s.id} className="hover:bg-[#FAFAF7]">
                    <td className="px-6 py-3.5 text-xs font-bold text-[#B45B40]">#{displayNo}</td>
                    <td className="px-6 py-3.5">
                      <p className="font-semibold text-[#292B28]">{s.application_name}</p>
                      <p className="text-[11px] text-[#292B28]/55">
                        OS Ctrl: {s.os_control_required ? 'Yes' : 'No'} • On-campus:{' '}
                        {s.data_on_campus ? 'Yes' : 'No'}
                      </p>
                    </td>
                    <td className="px-6 py-3.5 text-right font-medium text-[#292B28]">
                      {s.users.toLocaleString('en-IN')}
                    </td>
                    <td className="px-6 py-3.5 text-right text-xs text-[#292B28]/75">
                      {s.storage_gb} GB / {s.data_out_gb} GB
                    </td>
                    <td className="px-6 py-3.5">
                      <span className="rounded-full bg-[#E8EFE5] px-2.5 py-1 text-[11px] font-semibold text-[#3F5F3E]">
                        {getTrafficSourceLabel(s)}
                      </span>
                    </td>
                    <td className="px-6 py-3.5 text-xs text-[#292B28]/60">
                      {formatDateTime(s.created_at)}
                    </td>
                    <td className="px-6 py-3.5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleInspectScenario(s.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#D9A18C]/70 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#292B28] hover:bg-[#FAFAF7]"
                        >
                          <Eye size={13} />
                          View
                        </button>
                        <button
                          type="button"
                          disabled={deletingId === s.id}
                          onClick={() =>
                            navigate('/analysis', {
                              state: { editScenario: s, displayNumber: displayNo },
                            })
                          }
                          title="Edit Scenario"
                          aria-label={`Edit scenario #${displayNo} ${s.application_name}`}
                          className="inline-flex h-[30px] w-[30px] items-center justify-center rounded-lg border border-[#80A77F]/65 bg-[#E8EFE5]/60 text-[#4A6B49] transition hover:bg-[#80A77F] hover:text-white disabled:opacity-50"
                        >
                          <Pencil size={13} />
                        </button>
                        <button
                          type="button"
                          disabled={analyzingId === s.id}
                          onClick={() => handleLoadIntoWorkspace(s)}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#80A77F] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[#5F855E] disabled:opacity-60"
                        >
                          {analyzingId === s.id ? (
                            <Loader2 size={13} className="animate-spin" />
                          ) : (
                            <ArrowRight size={13} />
                          )}
                          Open
                        </button>
                        <button
                          type="button"
                          disabled={analyzingId === s.id || deletingId === s.id}
                          onClick={() => handleLoadIntoWorkspace(s, '/final-report')}
                          title="Generate Final Card"
                          aria-label={`Generate final recommendation card for ${s.application_name}`}
                          className="inline-flex h-[30px] w-[30px] items-center justify-center rounded-lg border border-[#D9A18C] bg-[#B45B40]/10 text-[#B45B40] transition hover:bg-[#B45B40] hover:text-white disabled:opacity-60"
                        >
                          {analyzingId === s.id ? (
                            <Loader2 size={13} className="animate-spin" />
                          ) : (
                            <Sparkles size={14} />
                          )}
                        </button>
                        <button
                          type="button"
                          disabled={deletingId === s.id}
                          onClick={() => setDeleteTarget(s)}
                          title="Delete Scenario"
                          aria-label={`Delete scenario #${displayNo} ${s.application_name}`}
                          className="inline-flex h-[30px] w-[30px] items-center justify-center rounded-lg border border-[#D9A18C]/65 bg-white text-[#B45B40]/85 transition hover:border-[#B45B40] hover:bg-[#B45B40]/10 hover:text-[#B45B40] disabled:opacity-50"
                        >
                          {deletingId === s.id ? (
                            <Loader2 size={13} className="animate-spin" />
                          ) : (
                            <Trash2 size={14} />
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Individual Scenario Detail Drawer / Card */}
      {(detailLoading || selectedDetail) && (
        <section className="rounded-2xl border border-[#80A77F] bg-white p-6 shadow-sm">
          <div className="flex items-start justify-between gap-4">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#5F855E]">
                Scenario Detail · GET /api/scenarios/{selectedDetail?.id || '...'}
              </span>
              <h3 className="mt-1 text-xl font-bold text-[#292B28]">
                {detailLoading ? 'Loading scenario...' : selectedDetail?.application_name}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setSelectedDetail(null)}
              className="rounded-lg p-1.5 text-[#292B28]/60 hover:bg-[#E8EFE5]"
              aria-label="Close detail"
            >
              <X size={18} />
            </button>
          </div>

          {!detailLoading && selectedDetail && (
            <>
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                <div className="rounded-xl bg-[#FAFAF7] p-3 ring-1 ring-[#E8EFE5]">
                  <p className="text-[11px] text-[#292B28]/55">Scenario</p>
                  <p className="mt-1 font-bold text-[#292B28]">
                    {getDisplayNumber(selectedDetail.id)
                      ? `#${getDisplayNumber(selectedDetail.id)}`
                      : '—'}
                  </p>
                </div>
                <div className="rounded-xl bg-[#FAFAF7] p-3 ring-1 ring-[#E8EFE5]">
                  <p className="text-[11px] text-[#292B28]/55">Users</p>
                  <p className="mt-1 font-bold text-[#292B28]">
                    {selectedDetail.users.toLocaleString('en-IN')}
                  </p>
                </div>
                <div className="rounded-xl bg-[#FAFAF7] p-3 ring-1 ring-[#E8EFE5]">
                  <p className="text-[11px] text-[#292B28]/55">Storage</p>
                  <p className="mt-1 font-bold text-[#292B28]">
                    {selectedDetail.storage_gb} GB
                  </p>
                </div>
                <div className="rounded-xl bg-[#FAFAF7] p-3 ring-1 ring-[#E8EFE5]">
                  <p className="text-[11px] text-[#292B28]/55">Data Out</p>
                  <p className="mt-1 font-bold text-[#292B28]">
                    {selectedDetail.data_out_gb} GB
                  </p>
                </div>
                <div className="rounded-xl bg-[#FAFAF7] p-3 ring-1 ring-[#E8EFE5]">
                  <p className="text-[11px] text-[#292B28]/55">OS Control</p>
                  <p className="mt-1 font-bold text-[#292B28]">
                    {selectedDetail.os_control_required ? 'Yes (IaaS)' : 'No (PaaS)'}
                  </p>
                </div>
                <div className="rounded-xl bg-[#FAFAF7] p-3 ring-1 ring-[#E8EFE5]">
                  <p className="text-[11px] text-[#292B28]/55">On Campus</p>
                  <p className="mt-1 font-bold text-[#292B28]">
                    {selectedDetail.data_on_campus ? 'Yes (Private)' : 'No (Public)'}
                  </p>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#E8EFE5] pt-4 text-xs text-[#292B28]/65">
                <span>
                  Traffic: <strong className="text-[#292B28]">{getTrafficSourceLabel(selectedDetail)}</strong> • Saved {formatDateTime(selectedDetail.created_at)}
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={deletingId === selectedDetail.id}
                    onClick={() =>
                      navigate('/analysis', {
                        state: {
                          editScenario: selectedDetail,
                          displayNumber: getDisplayNumber(selectedDetail.id),
                        },
                      })
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#80A77F] bg-[#E8EFE5]/70 px-3.5 py-2 text-xs font-semibold text-[#292B28] transition hover:bg-[#E8EFE5] disabled:opacity-50"
                  >
                    <Pencil size={14} />
                    Edit
                  </button>
                  <button
                    type="button"
                    disabled={deletingId === selectedDetail.id}
                    onClick={() => setDeleteTarget(selectedDetail)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#D9A18C]/75 bg-white px-3.5 py-2 text-xs font-semibold text-[#B45B40] transition hover:border-[#B45B40] hover:bg-[#B45B40]/10 disabled:opacity-50"
                  >
                    <Trash2 size={14} />
                    Delete
                  </button>
                  <button
                    type="button"
                    disabled={analyzingId === selectedDetail.id}
                    onClick={() => handleLoadIntoWorkspace(selectedDetail, '/final-report')}
                    title="Generate Final Card"
                    aria-label={`Generate final recommendation card for ${selectedDetail.application_name}`}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#D9A18C] bg-[#B45B40]/10 px-3.5 py-2 text-xs font-semibold text-[#B45B40] transition hover:bg-[#B45B40] hover:text-white disabled:opacity-60"
                  >
                    <Sparkles size={14} />
                    Final Card
                  </button>
                  <button
                    type="button"
                    disabled={analyzingId === selectedDetail.id}
                    onClick={() => handleLoadIntoWorkspace(selectedDetail)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#B45B40] px-4 py-2 text-xs font-semibold text-white hover:bg-[#974830]"
                  >
                    Open Full Analysis
                    <ArrowRight size={14} />
                  </button>
                </div>
              </div>
            </>
          )}
        </section>
      )}

      {/* Compare Two Scenarios */}
      <section className="rounded-2xl border border-[#D9A18C]/70 bg-white p-6 shadow-sm">
        <div className="mb-5 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E8EFE5] text-[#5F855E]">
            <GitCompare size={20} />
          </div>
          <div>
            <h3 className="text-base font-bold text-[#292B28] sm:text-lg">
              Compare Two Scenarios
            </h3>
            <p className="text-xs text-[#292B28]/60">
              Calls <code className="rounded bg-[#FAFAF7] px-1.5 py-0.5">GET /api/scenarios/compare/&#123;id1&#125;/&#123;id2&#125;</code>
            </p>
          </div>
        </div>

        <form onSubmit={handleCompare} className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div>
            <label
              htmlFor="compare-1"
              className="mb-1.5 block text-xs font-semibold text-[#292B28]/70"
            >
              Scenario A
            </label>
            <select
              id="compare-1"
              value={compareId1}
              onChange={(e) => setCompareId1(e.target.value)}
              className="w-full rounded-xl border border-[#D9A18C]/70 bg-[#FAFAF7] px-3 py-2.5 text-sm text-[#292B28] outline-none focus:border-[#80A77F]"
            >
              <option value="">Select scenario...</option>
              {scenarios.map((s, index) => (
                <option key={s.id} value={s.id}>
                  #{index + 1} — {s.application_name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="compare-2"
              className="mb-1.5 block text-xs font-semibold text-[#292B28]/70"
            >
              Scenario B
            </label>
            <select
              id="compare-2"
              value={compareId2}
              onChange={(e) => setCompareId2(e.target.value)}
              className="w-full rounded-xl border border-[#D9A18C]/70 bg-[#FAFAF7] px-3 py-2.5 text-sm text-[#292B28] outline-none focus:border-[#80A77F]"
            >
              <option value="">Select scenario...</option>
              {scenarios.map((s, index) => (
                <option key={s.id} value={s.id}>
                  #{index + 1} — {s.application_name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-end">
            <button
              type="submit"
              disabled={comparing || scenarios.length < 2}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#B45B40] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#974830] disabled:opacity-55"
            >
              {comparing ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <GitCompare size={16} />
              )}
              Compare Scenarios
            </button>
          </div>
        </form>

        {comparisonResult && (() => {
          const label1 = `${getDisplayNumber(comparisonResult.scenario_1.id) ? `#${getDisplayNumber(comparisonResult.scenario_1.id)} ` : ''}${comparisonResult.scenario_1.application_name}`
          const label2 = `${getDisplayNumber(comparisonResult.scenario_2.id) ? `#${getDisplayNumber(comparisonResult.scenario_2.id)} ` : ''}${comparisonResult.scenario_2.application_name}`
          return (
          <div className="mt-6 space-y-6 border-t border-[#E8EFE5] pt-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm font-semibold text-[#292B28]">
                Comparing{' '}
                <span className="text-[#5F855E]">{label1}</span>{' '}
                vs{' '}
                <span className="text-[#B45B40]">{label2}</span>
              </p>

              <div className="inline-flex rounded-xl border border-[#E8EFE5] bg-[#FAFAF7] p-1 text-xs">
                {['small', 'medium', 'large'].map((size) => (
                  <button
                    key={size}
                    type="button"
                    onClick={() => setCompareVmSize(size)}
                    className={`rounded-lg px-3 py-1 font-semibold transition ${
                      compareVmSize === size
                        ? 'bg-white text-[#B45B40] shadow-xs'
                        : 'text-[#292B28]/60'
                    }`}
                  >
                    {VM_META[size].label}
                  </button>
                ))}
              </div>
            </div>

            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={comparisonRows} margin={{ top: 8, right: 12, left: 4, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E8EFE5" vertical={false} />
                  <XAxis
                    dataKey="shortLabel"
                    tick={{ fill: '#292B28', fontSize: 12 }}
                    axisLine={{ stroke: '#E8EFE5' }}
                    tickLine={false}
                  />
                  <YAxis
                    tickFormatter={formatCompactINR}
                    tick={{ fill: '#292B28', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    width={62}
                  />
                  <Tooltip content={<CompareTooltip />} />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar
                    dataKey="s1"
                    name={label1}
                    fill="#80A77F"
                    radius={[8, 8, 0, 0]}
                  />
                  <Bar
                    dataKey="s2"
                    name={label2}
                    fill="#B45B40"
                    radius={[8, 8, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E8EFE5] bg-[#FAFAF7] text-xs uppercase tracking-wide text-[#292B28]/60">
                    <th className="px-4 py-3 font-semibold">Pricing Option</th>
                    <th className="px-4 py-3 text-right font-semibold">{label1}</th>
                    <th className="px-4 py-3 text-right font-semibold">{label2}</th>
                    <th className="px-4 py-3 text-right font-semibold">Difference (B − A)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E8EFE5]">
                  {comparisonRows.map((row) => (
                    <tr key={row.option}>
                      <td className="px-4 py-3 font-semibold text-[#292B28]">{row.option}</td>
                      <td className="px-4 py-3 text-right font-medium text-[#5F855E]">
                        {formatINR(row.s1)}
                      </td>
                      <td className="px-4 py-3 text-right font-medium text-[#B45B40]">
                        {formatINR(row.s2)}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-[#292B28]">
                        {row.diff > 0 ? `+${formatINR(row.diff)}` : formatINR(row.diff)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          )
        })()}
      </section>

      {/* Delete Confirmation Dialog */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#292B28]/40 p-4 backdrop-blur-[2px]"
          onClick={() => {
            if (!deletingId) setDeleteTarget(null)
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-scenario-title"
            className="animate-fade-in w-full max-w-md rounded-2xl border border-[#D9A18C] bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#B45B40]/12 text-[#B45B40]">
                <Trash2 size={20} />
              </div>
              <div className="min-w-0 flex-1">
                <h4
                  id="delete-scenario-title"
                  className="font-display text-lg font-bold text-[#292B28]"
                >
                  Delete Saved Scenario
                </h4>
                <p className="mt-1.5 text-sm leading-relaxed text-[#292B28]/75">
                  Are you sure you want to delete this saved scenario?
                </p>
              </div>
            </div>

            <div className="mt-4 rounded-xl border border-[#E8EFE5] bg-[#FAFAF7] px-4 py-3 text-xs">
              <p className="font-semibold text-[#292B28]">
                <span className="text-[#B45B40]">
                  #{getDisplayNumber(deleteTarget.id) ?? '—'}
                </span>{' '}
                — {deleteTarget.application_name}
              </p>
              <p className="mt-0.5 text-[#292B28]/60">
                {deleteTarget.users.toLocaleString('en-IN')} users •{' '}
                {deleteTarget.storage_gb} GB storage • {getTrafficSourceLabel(deleteTarget)}
              </p>
            </div>

            {analysis?.savedScenarioId &&
              String(analysis.savedScenarioId) === String(deleteTarget.id) && (
                <p className="mt-3 rounded-xl border border-[#D9A18C]/60 bg-[#B45B40]/8 px-3.5 py-2.5 text-xs leading-relaxed text-[#7D3520]">
                  This scenario is currently active in your workspace. Deleting it permanently
                  removes the saved record from Neon PostgreSQL, while your current in-memory
                  analysis will remain open.
                </p>
              )}

            <div className="mt-6 flex flex-wrap items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={deletingId !== null}
                onClick={() => setDeleteTarget(null)}
                className="rounded-xl border border-[#D9A18C]/70 bg-white px-4 py-2 text-xs font-semibold text-[#292B28] transition hover:bg-[#FAFAF7] disabled:opacity-50 sm:text-sm"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deletingId !== null}
                onClick={handleConfirmDelete}
                className="inline-flex items-center gap-2 rounded-xl bg-[#B45B40] px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#974830] disabled:opacity-60 sm:text-sm"
              >
                {deletingId !== null ? (
                  <>
                    <Loader2 size={14} className="animate-spin" />
                    Deleting...
                  </>
                ) : (
                  <>
                    <Trash2 size={14} />
                    Delete Scenario
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default SavedScenarios

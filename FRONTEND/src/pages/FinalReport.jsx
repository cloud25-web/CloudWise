import { useCallback, useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import {
  ArrowLeft,
  Download,
  FileText,
  Printer,
  RefreshCw,
} from 'lucide-react'
import ReportLoadingScreen from '../components/ReportLoadingScreen'
import FinalRecommendationCard from '../components/FinalRecommendationCard'
import EmptyState from '../components/EmptyState'
import AlertBanner from '../components/AlertBanner'
import { useWorkload } from '../context/WorkloadContext'
import { VM_META } from '../utils/formatters'

function getMissingAnalysisParts(analysis, vmSize) {
  if (!analysis) {
    return ['No active workload analysis found. Run a new workload analysis first.']
  }

  const missing = []
  if (!analysis.workload?.application_name) missing.push('Workload details')
  if (!analysis.recommendation?.service_model?.model || !analysis.recommendation?.deployment_model?.model) {
    missing.push('Cloud recommendations (POST /api/recommend)')
  }
  if (
    !analysis.costs?.iaas_comparison?.[vmSize] ||
    !analysis.costs?.paas ||
    !analysis.costs?.saas ||
    !analysis.costs?.on_premise
  ) {
    missing.push('Five-option cost comparison (POST /api/cost/compare)')
  }
  const elasticityKey = VM_META[vmSize]?.elasticityKey
  if (!Array.isArray(analysis.elasticity?.[elasticityKey]) || analysis.elasticity[elasticityKey].length === 0) {
    missing.push('Elasticity simulation (POST /api/elasticity)')
  }
  if (!Array.isArray(analysis.trafficCurve) || analysis.trafficCurve.length !== 24) {
    missing.push('24-hour traffic curve (POST /api/traffic)')
  }
  return missing
}

function FinalReport() {
  const location = useLocation()
  const { analysis, selectedVmSize, setSelectedVmSize } = useWorkload()
  const shouldPlayInitially = Boolean(location.state?.playLoader)

  const [isPreparing, setIsPreparing] = useState(shouldPlayInitially)
  const [loaderKey, setLoaderKey] = useState(0)
  const [pdfTip, setPdfTip] = useState(false)

  const missingParts = getMissingAnalysisParts(analysis, selectedVmSize)
  const isComplete = missingParts.length === 0

  const handleLoaderComplete = useCallback(() => {
    setIsPreparing(false)
  }, [])

  useEffect(() => {
    if (!pdfTip) return
    const timer = window.setTimeout(() => setPdfTip(false), 7000)
    return () => window.clearTimeout(timer)
  }, [pdfTip])

  const triggerPrintWithTitle = (showPdfHint = false) => {
    const previousTitle = document.title
    const appSlug = (analysis?.workload?.application_name || 'Report')
      .trim()
      .replace(/[^a-zA-Z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
    document.title = `CloudWise-Report-${appSlug || 'Analysis'}`
    if (showPdfHint) setPdfTip(true)

    const restore = () => {
      document.title = previousTitle
      window.removeEventListener('afterprint', restore)
    }
    window.addEventListener('afterprint', restore)

    // Allow hint banner to render before browser opens the print/PDF dialog
    window.setTimeout(() => {
      window.print()
      window.setTimeout(restore, 1000)
    }, showPdfHint ? 120 : 0)
  }

  const handleRegenerate = () => {
    setPdfTip(false)
    setLoaderKey((k) => k + 1)
    setIsPreparing(true)
  }

  if (!isComplete) {
    return (
      <div className="animate-fade-in space-y-5">
        {analysis && (
          <AlertBanner
            type="error"
            title="Some required backend results are missing"
            message={`Please re-run workload analysis to populate: ${missingParts.join(', ')}.`}
          />
        )}
        <EmptyState
          icon={FileText}
          title={
            analysis
              ? 'Final recommendation card cannot be generated yet'
              : 'No workload analysis available'
          }
          description={
            analysis
              ? 'The active session is missing one or more required backend responses. Run New Analysis to refresh all results.'
              : 'Submit a workload in New Analysis first. CloudWise will then prepare your complete, printable recommendation report using real backend results.'
          }
          actionLabel="Go to New Analysis"
          actionTo="/analysis"
        />
      </div>
    )
  }

  if (isPreparing) {
    return (
      <div className="animate-fade-in">
        <ReportLoadingScreen key={loaderKey} onComplete={handleLoaderComplete} />
      </div>
    )
  }

  return (
    <div className="animate-fade-in space-y-5">
      {/* Action Toolbar (hidden when printing / saving PDF) */}
      <div className="no-print flex flex-col justify-between gap-4 rounded-2xl border border-[#D9A18C]/60 bg-white p-4 shadow-sm lg:flex-row lg:items-center lg:px-5">
        <div className="flex flex-wrap items-center gap-3">
          <Link
            to="/recommendations"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E8EFE5] bg-[#FAFAF7] px-3 py-2 text-xs font-semibold text-[#292B28] transition hover:bg-[#E8EFE5]"
          >
            <ArrowLeft size={14} />
            Back
          </Link>

          <div className="inline-flex rounded-xl border border-[#D9A18C]/50 bg-[#FAFAF7] p-0.5 text-xs">
            {['small', 'medium', 'large'].map((size) => (
              <button
                key={size}
                type="button"
                onClick={() => setSelectedVmSize(size)}
                className={`rounded-lg px-3 py-1.5 font-semibold transition ${
                  selectedVmSize === size
                    ? 'bg-white text-[#B45B40] shadow-xs'
                    : 'text-[#292B28]/65 hover:text-[#292B28]'
                }`}
              >
                {VM_META[size].label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleRegenerate}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#D9A18C] bg-white px-3.5 py-2 text-xs font-semibold text-[#292B28] transition hover:bg-[#FAFAF7]"
          >
            <RefreshCw size={14} />
            Generate Again
          </button>

          <button
            type="button"
            onClick={() => triggerPrintWithTitle(false)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#80A77F] bg-[#E8EFE5]/80 px-3.5 py-2 text-xs font-semibold text-[#292B28] transition hover:bg-[#E8EFE5]"
          >
            <Printer size={14} />
            Print Report
          </button>

          <button
            type="button"
            onClick={() => triggerPrintWithTitle(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#B45B40] px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#974830]"
          >
            <Download size={14} />
            Download as PDF
          </button>
        </div>
      </div>

      {pdfTip && (
        <div className="no-print">
          <AlertBanner
            type="info"
            title="Saving as PDF"
            message='In the print dialog, set Destination to "Save as PDF" to download a crisp, vector-quality copy of this report.'
            onDismiss={() => setPdfTip(false)}
          />
        </div>
      )}

      {/* Printable Final Recommendation Card */}
      <FinalRecommendationCard analysis={analysis} vmSize={selectedVmSize} />

      {/* Bottom helper link (hidden on print) */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3 px-1 text-xs text-[#292B28]/60">
        <span>Need to test different traffic or storage requirements?</span>
        <Link
          to="/analysis"
          className="font-semibold text-[#B45B40] underline-offset-4 hover:underline"
        >
          Analyze another workload →
        </Link>
      </div>
    </div>
  )
}

export default FinalReport

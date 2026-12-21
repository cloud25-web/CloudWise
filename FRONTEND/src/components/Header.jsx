import { LogOut, Menu, RefreshCw, UserCircle2 } from 'lucide-react'
import { useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useWorkload } from '../context/WorkloadContext'

const PAGE_META = {
  '/dashboard': {
    title: 'Dashboard',
    subtitle: 'Overview of your cloud advisor metrics and active workload',
  },
  '/analysis': {
    title: 'New Workload Analysis',
    subtitle: 'Configure traffic, scale, and compliance rules for CloudWise',
  },
  '/recommendations': {
    title: 'Cloud Recommendations',
    subtitle: 'Service and deployment models recommended by the backend engine',
  },
  '/costs': {
    title: 'Cost Comparison',
    subtitle: 'Monthly cost breakdown across five cloud and on-premise models',
  },
  '/elasticity': {
    title: 'Elasticity Simulation',
    subtitle: '24-hour instance scaling response and one-hour scale-up delay',
  },
  '/scenarios': {
    title: 'Saved Scenarios',
    subtitle: 'Review, open, and compare Neon PostgreSQL saved workloads',
  },
  '/how-we-decide': {
    title: 'How We Decide',
    subtitle: 'Transparent rules, thresholds, and pricing formulas behind CloudWise',
  },
  '/final-report': {
    title: 'Final Recommendation Card',
    subtitle: 'Consolidated cloud advisory report ready to print or save as PDF',
  },
}

function Header({ onMenuClick }) {
  const location = useLocation()
  const { user, logout } = useAuth()
  const { backendStatus, refreshBackendStatus, analysis } = useWorkload()
  const meta = PAGE_META[location.pathname] || PAGE_META['/dashboard']

  const statusConfig = {
    connected: {
      dot: 'bg-[#80A77F]',
      bg: 'bg-[#E8EFE5] border-[#80A77F]/40 text-[#3F5F3E]',
      label: 'API Connected',
    },
    checking: {
      dot: 'bg-[#D9A18C] animate-pulse',
      bg: 'bg-[#FAFAF7] border-[#D9A18C]/60 text-[#292B28]/70',
      label: 'Checking API...',
    },
    disconnected: {
      dot: 'bg-[#B45B40]',
      bg: 'bg-[#B45B40]/10 border-[#B45B40]/40 text-[#8F3F28]',
      label: 'API Offline',
    },
  }[backendStatus]

  return (
    <header className="app-header sticky top-0 z-20 flex items-center justify-between gap-4 border-b border-[#D9A18C]/35 bg-white/95 px-4 py-4 backdrop-blur sm:px-6 lg:px-8">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          className="rounded-xl border border-[#D9A18C]/50 p-2 text-[#292B28] hover:bg-[#E8EFE5] lg:hidden"
          aria-label="Open navigation menu"
        >
          <Menu size={20} />
        </button>

        <div className="min-w-0">
          <h2 className="truncate text-lg font-bold text-[#292B28] sm:text-xl">
            {meta.title}
          </h2>
          <p className="hidden truncate text-xs text-[#292B28]/60 sm:block">
            {meta.subtitle}
          </p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-3 sm:gap-4">
        {analysis?.workload?.application_name && (
          <div className="hidden items-center gap-2 rounded-full border border-[#80A77F]/40 bg-[#E8EFE5]/60 px-3 py-1.5 text-xs font-medium text-[#292B28] xl:flex">
            <span className="h-1.5 w-1.5 rounded-full bg-[#80A77F]" />
            Active: <span className="font-semibold">{analysis.workload.application_name}</span>
          </div>
        )}

        <button
          type="button"
          onClick={refreshBackendStatus}
          title="Click to re-check FastAPI backend health (/health)"
          className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold transition hover:opacity-90 ${statusConfig.bg}`}
        >
          <span className={`h-2 w-2 rounded-full ${statusConfig.dot}`} />
          <span className="hidden sm:inline">{statusConfig.label}</span>
          <RefreshCw
            size={12}
            className={backendStatus === 'checking' ? 'animate-spin' : 'opacity-70'}
          />
        </button>

        <div className="flex items-center gap-2.5 border-l border-[#E8EFE5] pl-3 sm:pl-4">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#E8EFE5] text-[#5F855E]">
            <UserCircle2 size={22} />
          </div>
          <div className="hidden text-left md:block">
            <p className="max-w-[140px] truncate text-xs font-semibold leading-tight text-[#292B28]">
              {user?.name || 'Cloud Architect'}
            </p>
            <p className="max-w-[140px] truncate text-[11px] leading-tight text-[#292B28]/55">
              {user?.email || 'CloudWise Workspace'}
            </p>
          </div>
          <button
            type="button"
            onClick={logout}
            title="Sign out"
            aria-label="Sign out"
            className="ml-1 inline-flex items-center gap-1.5 rounded-xl border border-[#D9A18C]/60 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#292B28]/75 transition hover:border-[#B45B40] hover:bg-[#B45B40]/10 hover:text-[#B45B40]"
          >
            <LogOut size={14} />
            <span className="hidden sm:inline">Logout</span>
          </button>
        </div>
      </div>
    </header>
  )
}

export default Header

import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard,
  ClipboardPlus,
  Cloud,
  IndianRupee,
  Activity,
  FolderOpen,
  BookOpen,
  LogOut,
  X,
  Sparkles,
} from 'lucide-react'
import CloudLogo from './CloudLogo'
import { useAuth } from '../context/AuthContext'

const NAV_ITEMS = [
  { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
  { name: 'New Analysis', path: '/analysis', icon: ClipboardPlus },
  { name: 'Recommendations', path: '/recommendations', icon: Cloud },
  { name: 'Cost Comparison', path: '/costs', icon: IndianRupee },
  { name: 'Elasticity Simulation', path: '/elasticity', icon: Activity },
  { name: 'Saved Scenarios', path: '/scenarios', icon: FolderOpen },
  { name: 'How We Decide', path: '/how-we-decide', icon: BookOpen },
]

function Sidebar({ isOpen, onClose, hasAnalysis }) {
  const { user, logout } = useAuth()

  const handleLogout = () => {
    onClose?.()
    logout()
  }

  return (
    <>
      {/* Mobile backdrop */}
      {isOpen && (
        <div
          className="no-print fixed inset-0 z-30 bg-[#292B28]/35 backdrop-blur-[1px] lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`app-sidebar fixed inset-y-0 left-0 z-40 flex w-72 flex-col border-r border-[#D9A18C]/45 bg-white transition-transform duration-200 ease-out lg:static lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand header */}
        <div className="flex items-center justify-between border-b border-[#E8EFE5] px-6 py-5">
          <div className="flex items-center gap-3">
            <CloudLogo size={42} />
            <div>
              <h1 className="text-xl font-extrabold tracking-tight text-[#292B28]">
                Cloud<span className="text-[#80A77F]">Wise</span>
              </h1>
              <p className="text-[11px] font-medium text-[#292B28]/55">
                Cloud Service &amp; Cost Advisor
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#292B28]/60 hover:bg-[#E8EFE5] hover:text-[#292B28] lg:hidden"
            aria-label="Close navigation menu"
          >
            <X size={20} />
          </button>
        </div>

        {/* Navigation links */}
        <nav className="flex-1 space-y-1.5 overflow-y-auto px-4 py-6" aria-label="Main navigation">
          <p className="mb-3 px-3 text-[11px] font-semibold uppercase tracking-wider text-[#292B28]/45">
            Workspace
          </p>

          {NAV_ITEMS.map((item) => {
            const Icon = item.icon
            const needsIndicator =
              hasAnalysis &&
              ['/recommendations', '/costs', '/elasticity'].includes(item.path)

            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === '/dashboard'}
                onClick={onClose}
                className={({ isActive }) =>
                  `group relative flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all duration-150 ${
                    isActive
                      ? 'bg-[#E8EFE5] text-[#292B28] shadow-[inset_0_0_0_1px_rgba(128,167,127,0.35)]'
                      : 'text-[#292B28]/70 hover:bg-[#FAFAF7] hover:text-[#292B28]'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <span className="absolute left-0 top-1/2 h-6 w-1 -translate-y-1/2 rounded-r-full bg-[#B45B40]" />
                    )}
                    <span className="flex items-center gap-3">
                      <Icon
                        size={18}
                        className={`transition-colors ${
                          isActive
                            ? 'text-[#B45B40]'
                            : 'text-[#80A77F] group-hover:text-[#B45B40]'
                        }`}
                      />
                      <span className={isActive ? 'font-semibold' : ''}>{item.name}</span>
                    </span>
                    {needsIndicator && (
                      <span
                        className="h-2 w-2 rounded-full bg-[#80A77F]"
                        title="Live analysis ready"
                      />
                    )}
                  </>
                )}
              </NavLink>
            )
          })}
        </nav>

        {/* Bottom brand card + logout */}
        <div className="space-y-3 p-4">
          <div className="rounded-2xl border border-[#D9A18C]/50 bg-[#FAFAF7] p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#B45B40]">
              <Sparkles size={14} />
              Decision Engine Ready
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-[#292B28]/65">
              Powered by FastAPI &amp; Neon PostgreSQL for real-time cost and elasticity modelling.
            </p>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center justify-between rounded-xl border border-[#D9A18C]/60 bg-white px-3.5 py-2.5 text-xs font-semibold text-[#292B28]/80 transition hover:border-[#B45B40] hover:bg-[#B45B40]/10 hover:text-[#B45B40]"
          >
            <span className="truncate">
              Sign out{user?.name ? ` (${user.name.split(' ')[0]})` : ''}
            </span>
            <LogOut size={15} className="shrink-0" />
          </button>
        </div>
      </aside>
    </>
  )
}

export default Sidebar

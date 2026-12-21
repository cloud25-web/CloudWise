import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react'

const STYLES = {
  error: {
    container: 'border-[#B45B40]/50 bg-[#B45B40]/10 text-[#7D3520]',
    icon: AlertCircle,
  },
  success: {
    container: 'border-[#80A77F]/60 bg-[#E8EFE5] text-[#2F4E2E]',
    icon: CheckCircle2,
  },
  info: {
    container: 'border-[#D9A18C]/60 bg-[#FAFAF7] text-[#292B28]',
    icon: Info,
  },
}

function AlertBanner({ type = 'info', title, message, onDismiss }) {
  const config = STYLES[type] || STYLES.info
  const Icon = config.icon

  return (
    <div
      role={type === 'error' ? 'alert' : 'status'}
      className={`flex items-start justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${config.container}`}
    >
      <div className="flex items-start gap-2.5">
        <Icon size={18} className="mt-0.5 shrink-0" />
        <div>
          {title && <p className="font-semibold">{title}</p>}
          {message && <p className={title ? 'mt-0.5 text-xs opacity-90 sm:text-sm' : ''}>{message}</p>}
        </div>
      </div>

      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          className="rounded-lg p-1 opacity-70 hover:opacity-100"
          aria-label="Dismiss notification"
        >
          <X size={16} />
        </button>
      )}
    </div>
  )
}

export default AlertBanner

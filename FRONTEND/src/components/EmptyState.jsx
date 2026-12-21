import { Link } from 'react-router-dom'
import { ArrowRight, Cloud } from 'lucide-react'

function EmptyState({
  icon: Icon = Cloud,
  title = 'No workload analyzed yet',
  description = 'Run a new workload analysis to view live backend calculations and recommendations.',
  actionLabel = 'Start New Analysis',
  actionTo = '/analysis',
  compact = false,
}) {
  return (
    <div
      className={`flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#D9A18C] bg-[#FAFAF7]/80 text-center ${
        compact ? 'px-5 py-10' : 'px-6 py-16'
      }`}
    >
      <div className="animate-cloud-float flex h-14 w-14 items-center justify-center rounded-2xl bg-[#E8EFE5] text-[#5F855E]">
        <Icon size={26} />
      </div>

      <h3 className="mt-4 text-base font-bold text-[#292B28] sm:text-lg">{title}</h3>
      <p className="mt-1.5 max-w-md text-xs leading-relaxed text-[#292B28]/65 sm:text-sm">
        {description}
      </p>

      {actionLabel && actionTo && (
        <Link
          to={actionTo}
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#B45B40] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#974830]"
        >
          {actionLabel}
          <ArrowRight size={16} />
        </Link>
      )}
    </div>
  )
}

export default EmptyState

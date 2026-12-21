import { CheckCircle2 } from 'lucide-react'

function RecommendationCard({
  category,
  model,
  reason,
  icon: Icon,
  accent = 'sage',
  criteriaLabel,
  criteriaValue,
}) {
  const isRust = accent === 'rust'

  return (
    <div
      className={`group relative overflow-hidden rounded-2xl border bg-white p-6 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md ${
        isRust ? 'border-[#D9A18C]' : 'border-[#80A77F]/60'
      }`}
    >
      {/* Top accent strip */}
      <div
        className={`absolute inset-x-0 top-0 h-1.5 ${
          isRust ? 'bg-[#B45B40]' : 'bg-[#80A77F]'
        }`}
      />

      <div className="flex items-start justify-between gap-4 pt-1">
        <div>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-wide ${
              isRust
                ? 'bg-[#B45B40]/10 text-[#B45B40]'
                : 'bg-[#E8EFE5] text-[#4A6B49]'
            }`}
          >
            <CheckCircle2 size={13} />
            {category}
          </span>

          <h3 className="mt-4 font-display text-3xl font-extrabold tracking-tight text-[#292B28]">
            {model}
          </h3>
        </div>

        <div
          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl transition-transform duration-200 group-hover:scale-105 ${
            isRust ? 'bg-[#B45B40]/10 text-[#B45B40]' : 'bg-[#E8EFE5] text-[#5F855E]'
          }`}
        >
          <Icon size={24} />
        </div>
      </div>

      <p className="mt-4 rounded-xl bg-[#FAFAF7] p-4 text-sm leading-relaxed text-[#292B28]/80 ring-1 ring-[#E8EFE5]">
        {reason}
      </p>

      {criteriaLabel && (
        <div className="mt-4 flex items-center justify-between border-t border-[#E8EFE5] pt-4 text-xs">
          <span className="font-medium text-[#292B28]/55">{criteriaLabel}</span>
          <span className="rounded-full bg-[#E8EFE5] px-2.5 py-1 font-semibold text-[#292B28]">
            {criteriaValue}
          </span>
        </div>
      )}
    </div>
  )
}

export default RecommendationCard

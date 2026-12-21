function StatCard({ title, value, description, icon: Icon, accent = 'rust', badge }) {
  const accentStyles =
    accent === 'sage'
      ? {
          iconBg: 'bg-[#E8EFE5] text-[#5F855E]',
          border: 'border-[#80A77F]/50 hover:border-[#80A77F]',
        }
      : {
          iconBg: 'bg-[#B45B40]/10 text-[#B45B40]',
          border: 'border-[#D9A18C]/70 hover:border-[#B45B40]',
        }

  return (
    <div
      className={`group rounded-2xl border bg-white p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md ${accentStyles.border}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-[#292B28]/55">
            {title}
          </p>
          {badge && (
            <span className="mt-1 inline-block rounded-full bg-[#E8EFE5] px-2 py-0.5 text-[10px] font-semibold text-[#4A6B49]">
              {badge}
            </span>
          )}
        </div>
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-105 ${accentStyles.iconBg}`}
        >
          <Icon size={20} />
        </div>
      </div>

      <p className="mt-4 font-display text-2xl font-bold tracking-tight text-[#292B28] sm:text-3xl">
        {value}
      </p>

      <p className="mt-1.5 text-xs text-[#292B28]/60">{description}</p>
    </div>
  )
}

export default StatCard

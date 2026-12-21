import { useEffect, useState } from 'react'

const PROGRESS_STEPS = [
  'Gathering workload details...',
  'Evaluating cloud service models...',
  'Comparing monthly costs...',
  'Checking elasticity and capacity...',
  'Preparing your final report...',
]

const STEP_DURATION_MS = 450

function Sparkle({ className = '', color = '#B45B40', size = 14 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={color}
      className={className}
      aria-hidden="true"
    >
      <path d="M12 1L14.6 9.4L23 12L14.6 14.6L12 23L9.4 14.6L1 12L9.4 9.4L12 1Z" />
    </svg>
  )
}

function ReportLoadingScreen({ onComplete }) {
  const [stepIndex, setStepIndex] = useState(0)

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

    if (prefersReduced) {
      const quickTimer = window.setTimeout(() => onComplete?.(), 350)
      return () => window.clearTimeout(quickTimer)
    }

    const interval = window.setInterval(() => {
      setStepIndex((prev) => {
        if (prev >= PROGRESS_STEPS.length - 1) {
          window.clearInterval(interval)
          return prev
        }
        return prev + 1
      })
    }, STEP_DURATION_MS)

    const doneTimer = window.setTimeout(() => {
      onComplete?.()
    }, STEP_DURATION_MS * PROGRESS_STEPS.length + 200)

    return () => {
      window.clearInterval(interval)
      window.clearTimeout(doneTimer)
    }
  }, [onComplete])

  const progressPct = ((stepIndex + 1) / PROGRESS_STEPS.length) * 100

  return (
    <div
      role="status"
      aria-live="polite"
      className="relative flex min-h-[460px] flex-col items-center justify-center overflow-hidden rounded-3xl border border-[#D9A18C]/60 bg-white px-6 py-14 text-center shadow-sm"
    >
      {/* Slowly drifting background clouds */}
      <svg
        aria-hidden="true"
        viewBox="0 0 120 48"
        className="animate-drift-lr pointer-events-none absolute left-[8%] top-[14%] w-24 opacity-60 sm:w-28"
      >
        <path
          d="M22 40H96C106 40 113 33 113 24C113 15.5 106.5 9 98 8.5C94.5 3.5 88 1 80.5 1C70.5 1 62 7.5 59.5 16.5C56.5 15 53 14.5 49.5 15C41.5 16 35.5 22 34.5 29.5C27 30 22 34.2 22 40Z"
          fill="#E8EFE5"
        />
      </svg>

      <svg
        aria-hidden="true"
        viewBox="0 0 120 48"
        className="animate-drift-rl pointer-events-none absolute right-[9%] top-[22%] w-20 opacity-50 sm:w-24"
      >
        <path
          d="M18 40H98C107 40 114 33.5 114 25C114 17 107.8 10.5 99.5 10C95 4 87 1 78.5 1C66.5 1 56.5 9 54 19.5C47 17.5 38.5 20 34 26.5C25 27 18 32.5 18 40Z"
          fill="#E8EFE5"
        />
      </svg>

      <svg
        aria-hidden="true"
        viewBox="0 0 120 48"
        className="animate-drift-lr pointer-events-none absolute bottom-[18%] left-[15%] w-16 opacity-45"
      >
        <path
          d="M20 40H98C106 40 112 34 112 26.5C112 19.5 106.5 14 99.5 13.5C96 6 88 1 79 1C67 1 57 9.5 55 20.5C45 19 36 24 34 32C26 32.5 20 35.5 20 40Z"
          fill="#D9A18C"
          fillOpacity="0.28"
        />
      </svg>

      {/* Main fluffy floating cloud scene */}
      <div className="relative flex flex-col items-center">
        {/* Sparkles around the cloud */}
        <Sparkle
          size={16}
          color="#B45B40"
          className="animate-sparkle absolute -left-8 top-4"
        />
        <Sparkle
          size={12}
          color="#80A77F"
          className="animate-sparkle-delay absolute -right-7 top-2"
        />
        <Sparkle
          size={10}
          color="#D9A18C"
          className="animate-sparkle-delay-2 absolute -left-4 bottom-12"
        />
        <Sparkle
          size={14}
          color="#B45B40"
          className="animate-sparkle-delay absolute -right-9 bottom-14"
        />
        <Sparkle
          size={9}
          color="#80A77F"
          className="animate-sparkle absolute left-8 -top-3"
        />

        {/* Cute fluffy cloud SVG */}
        <svg
          width="176"
          height="118"
          viewBox="0 0 176 118"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="animate-fluffy-bob relative z-10"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="fluffyBody" x1="28" y1="20" x2="148" y2="100" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="65%" stopColor="#E8EFE5" />
              <stop offset="100%" stopColor="#D7E5D3" />
            </linearGradient>
          </defs>

          {/* Fluffy overlapping cloud puffs */}
          <path
            d="M44 96H132C150.225 96 165 81.897 165 64.5C165 48.202 152.043 34.79 135.402 33.164C129.961 17.372 114.623 6 96.5 6C81.842 6 68.932 13.437 61.553 24.677C58.855 23.914 56.004 23.5 53.05 23.5C36.73 23.5 23.5 36.156 23.5 51.77C23.5 52.81 23.559 53.837 23.674 54.847C15.968 59.104 11 66.774 11 75.5C11 86.822 25.775 96 44 96Z"
            fill="url(#fluffyBody)"
            stroke="#80A77F"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />

          {/* Soft highlight puff */}
          <ellipse cx="78" cy="36" rx="18" ry="8" fill="#FFFFFF" opacity="0.85" />

          {/* Gentle smiling face */}
          <circle cx="72" cy="61" r="3.4" fill="#292B28" />
          <circle cx="104" cy="61" r="3.4" fill="#292B28" />
          <circle cx="73.2" cy="59.8" r="1.1" fill="#FFFFFF" />
          <circle cx="105.2" cy="59.8" r="1.1" fill="#FFFFFF" />

          {/* Rosy muted-rust cheeks */}
          <ellipse cx="62" cy="68" rx="6.5" ry="3.8" fill="#D9A18C" opacity="0.55" />
          <ellipse cx="114" cy="68" rx="6.5" ry="3.8" fill="#D9A18C" opacity="0.55" />

          {/* Warm smile */}
          <path
            d="M80 68.5C82.4 72.2 85.2 73.5 88 73.5C90.8 73.5 93.6 72.2 96 68.5"
            stroke="#B45B40"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
        </svg>

        {/* Ground shadow pulsing under floating cloud */}
        <div
          aria-hidden="true"
          className="animate-shadow-pulse -mt-1 h-3 w-28 rounded-full bg-[#80A77F]"
        />
      </div>

      {/* Progress message */}
      <div className="relative z-10 mt-8 max-w-md">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#B45B40]">
          CloudWise Report Studio
        </p>

        <h3
          key={stepIndex}
          className="animate-fade-in mt-2 font-display text-xl font-bold text-[#292B28] sm:text-2xl"
        >
          {PROGRESS_STEPS[stepIndex]}
        </h3>

        <p className="mt-2 text-xs text-[#292B28]/60">
          Formatting your saved backend results into a clean, printable advisory report.
        </p>

        {/* Smooth progress bar */}
        <div className="mx-auto mt-6 h-2 w-full max-w-xs overflow-hidden rounded-full bg-[#E8EFE5]">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#80A77F] to-[#B45B40] transition-all duration-300 ease-out"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <button
          type="button"
          onClick={() => onComplete?.()}
          className="mt-5 text-xs font-semibold text-[#5F855E] underline-offset-4 hover:text-[#292B28] hover:underline"
        >
          Show report now
        </button>
      </div>
    </div>
  )
}

export default ReportLoadingScreen

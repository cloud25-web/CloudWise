import { useEffect, useState } from 'react'

const INTRO_STORAGE_KEY = 'cloudwise_intro_seen_v1'

function shouldPlayIntro() {
  try {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      return false
    }
    return sessionStorage.getItem(INTRO_STORAGE_KEY) !== 'true'
  } catch {
    return false
  }
}

function LandingIntro({ onDone }) {
  const [visible, setVisible] = useState(shouldPlayIntro)
  const [fading, setFading] = useState(false)

  useEffect(() => {
    if (!visible) {
      onDone?.()
      return undefined
    }

    try {
      sessionStorage.setItem(INTRO_STORAGE_KEY, 'true')
    } catch {
      // Ignore storage issues
    }

    const fadeTimer = window.setTimeout(() => {
      setFading(true)
    }, 950)

    const removeTimer = window.setTimeout(() => {
      setVisible(false)
      onDone?.()
    }, 1350)

    return () => {
      window.clearTimeout(fadeTimer)
      window.clearTimeout(removeTimer)
    }
  }, [visible, onDone])

  if (!visible) return null

  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#FAFAF7] transition-opacity duration-400 ease-out ${
        fading ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
    >
      <div className="animate-intro-cloud flex flex-col items-center">
        <svg
          width="112"
          height="72"
          viewBox="0 0 112 72"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <linearGradient id="introCloudGrad" x1="16" y1="10" x2="96" y2="62" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#80A77F" stopOpacity="0.48" />
              <stop offset="100%" stopColor="#5F855E" stopOpacity="0.28" />
            </linearGradient>
          </defs>
          <path
            d="M27 59H84C95.598 59 105 50.046 105 39C105 28.698 96.817 20.22 86.25 19.126C82.41 9.696 72.976 3 61.9 3C50.044 3 40.068 10.67 36.863 21.14C34.97 20.562 32.95 20.25 30.85 20.25C19.335 20.25 10 29.104 10 40.025C10 50.506 17.611 59 27 59Z"
            fill="url(#introCloudGrad)"
          />
          <path
            d="M36 41.5H45L50 33L57 46L62.5 37H76"
            stroke="#FAFAF7"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity="0.9"
          />
        </svg>

        <p className="mt-3 font-display text-sm font-bold tracking-[0.18em] uppercase text-[#292B28]/65">
          Cloud<span className="text-[#80A77F]">Wise</span>
        </p>
      </div>
    </div>
  )
}

export default LandingIntro

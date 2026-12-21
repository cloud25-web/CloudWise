import { useEffect, useRef } from 'react'

/**
 * Single restrained cloud that glides smoothly down the landing page in sync
 * with scroll progress, settling gently near the final CTA section.
 * Uses only GPU-composited transform & opacity and never intercepts pointer events.
 */
function ScrollCloudJourney() {
  const cloudRef = useRef(null)

  useEffect(() => {
    const node = cloudRef.current
    if (!node) return undefined

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (reducedMotion) return undefined

    let rafId = null

    const updatePosition = () => {
      rafId = null
      const docHeight = document.documentElement.scrollHeight - window.innerHeight
      const progress = docHeight > 0 ? Math.min(Math.max(window.scrollY / docHeight, 0), 1) : 0
      const isMobile = window.innerWidth < 768

      // Subtle vertical travel from upper viewport down toward the final CTA area
      const startY = window.innerHeight * 0.16
      const endY = window.innerHeight * 0.72
      const y = startY + (endY - startY) * progress

      // Gentle horizontal S-curve (tighter on mobile to prevent edge distraction)
      const amp = isMobile ? 20 : Math.min(window.innerWidth * 0.08, 96)
      const xOffset = Math.sin(progress * Math.PI * 1.45) * amp - amp * 0.25

      // Restrained scale & opacity progression settling crisply near the CTA
      const scale = 0.88 + Math.sin(progress * Math.PI) * 0.12 + progress * 0.06
      const opacity = 0.34 + progress * 0.34

      node.style.transform = `translate3d(${xOffset.toFixed(1)}px, ${y.toFixed(1)}px, 0) scale(${scale.toFixed(3)})`
      node.style.opacity = opacity.toFixed(3)
    }

    const scheduleUpdate = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(updatePosition)
      }
    }

    updatePosition()
    window.addEventListener('scroll', scheduleUpdate, { passive: true })
    window.addEventListener('resize', scheduleUpdate, { passive: true })

    return () => {
      window.removeEventListener('scroll', scheduleUpdate)
      window.removeEventListener('resize', scheduleUpdate)
      if (rafId !== null) window.cancelAnimationFrame(rafId)
    }
  }, [])

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed right-2 top-0 z-0 sm:right-6 lg:right-12"
    >
      <div
        ref={cloudRef}
        className="will-change-transform"
        style={{ opacity: 0.34, transform: 'translate3d(0, 16vh, 0) scale(0.88)' }}
      >
        <svg
          width="132"
          height="84"
          viewBox="0 0 132 84"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="h-auto w-20 drop-shadow-[0_12px_28px_rgba(95,133,94,0.14)] sm:w-28 lg:w-[132px]"
        >
          <defs>
            <linearGradient id="journeyCloudFill" x1="18" y1="8" x2="114" y2="74" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.96" />
              <stop offset="60%" stopColor="#E8EFE5" stopOpacity="0.92" />
              <stop offset="100%" stopColor="#80A77F" stopOpacity="0.38" />
            </linearGradient>
          </defs>
          <path
            d="M32 70H100C113.807 70 125 59.354 125 46.222C125 33.963 115.263 23.876 102.677 22.572C98.095 11.353 86.854 3.5 73.65 3.5C59.524 3.5 47.624 12.62 43.802 25.072C41.55 24.384 39.146 24.014 36.645 24.014C22.919 24.014 11.792 34.544 11.792 47.53C11.792 60.002 20.844 70 32 70Z"
            fill="url(#journeyCloudFill)"
            stroke="#80A77F"
            strokeOpacity="0.45"
            strokeWidth="1.5"
          />
          <circle cx="91" cy="44" r="3.5" fill="#B45B40" fillOpacity="0.55" />
          <path
            d="M42 48H55L61.5 39L70 53L77 44H87"
            stroke="#5F855E"
            strokeOpacity="0.48"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
    </div>
  )
}

export default ScrollCloudJourney

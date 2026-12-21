function CloudLogo({ size = 40, animated = true, className = '' }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`${animated ? 'animate-cloud-float' : ''} ${className}`}
      aria-label="CloudWise logo"
    >
      <defs>
        <linearGradient id="cwCloudGrad" x1="10" y1="16" x2="54" y2="48" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#80A77F" />
          <stop offset="100%" stopColor="#5F855E" />
        </linearGradient>
        <linearGradient id="cwAccentGrad" x1="20" y1="26" x2="46" y2="44" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#D9A18C" />
          <stop offset="100%" stopColor="#B45B40" />
        </linearGradient>
      </defs>

      {/* Soft halo */}
      <circle cx="32" cy="32" r="28" fill="#E8EFE5" />

      {/* Main cloud silhouette */}
      <path
        d="M21 43H44C49.5228 43 54 38.7467 54 33.5C54 28.5679 50.0365 24.5137 44.9502 24.0454C43.2554 18.803 38.1282 15 32.05 15C24.5665 15 18.5 20.8203 18.5 28C18.5 28.2038 18.5049 28.4064 18.5146 28.6077C14.8473 29.5919 12.15 32.847 12.15 36.7C12.15 40.1794 16.1123 43 21 43Z"
        fill="url(#cwCloudGrad)"
      />

      {/* Smart analytics pulse inside cloud */}
      <path
        d="M20 35.5H26L29.5 29.5L34.5 38.5L38 32.5H45"
        stroke="#FAFAF7"
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Accent node */}
      <circle cx="45" cy="32.5" r="3" fill="url(#cwAccentGrad)" stroke="#FAFAF7" strokeWidth="1.5" />

      {/* Floating spark cloudlet */}
      <circle cx="49" cy="18" r="2.2" fill="#B45B40" opacity="0.85" />
      <circle cx="15" cy="21" r="1.6" fill="#D9A18C" opacity="0.9" />
    </svg>
  )
}

export default CloudLogo

import { Navigate, useLocation } from 'react-router-dom'
import CloudLogo from './CloudLogo'
import { useAuth } from '../context/AuthContext'

function AuthLoadingScreen() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#FAFAF7] px-6 text-center">
      <CloudLogo size={56} />
      <p className="mt-4 text-sm font-semibold text-[#292B28]">Verifying your session...</p>
      <p className="mt-1 text-xs text-[#292B28]/55">CloudWise Security</p>
    </div>
  )
}

export function ProtectedRoute({ children }) {
  const { isAuthenticated, isLoading } = useAuth()
  const location = useLocation()

  if (isLoading) return <AuthLoadingScreen />

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  return children
}

export function PublicOnlyRoute({ children }) {
  const { isAuthenticated, isLoading } = useAuth()

  if (isLoading) return <AuthLoadingScreen />

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />
  }

  return children
}

import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { ArrowRight, Eye, EyeOff, Loader2, Lock, Mail } from 'lucide-react'
import CloudLogo from '../components/CloudLogo'
import AlertBanner from '../components/AlertBanner'
import { useAuth } from '../context/AuthContext'

function Login() {
  const navigate = useNavigate()
  const location = useLocation()
  const { login } = useAuth()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})

  const redirectTo = location.state?.from?.pathname || '/dashboard'

  const validate = () => {
    const errors = {}
    const trimmedEmail = email.trim()
    if (!trimmedEmail) {
      errors.email = 'Email is required.'
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      errors.email = 'Enter a valid email address.'
    }
    if (!password) {
      errors.password = 'Password is required.'
    }
    setFieldErrors(errors)
    return Object.keys(errors).length === 0
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    if (!validate()) return

    setSubmitting(true)
    try {
      await login({ email: email.trim(), password })
      navigate(redirectTo, { replace: true })
    } catch (err) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-[#FAFAF7] px-4 py-10">
      {/* Subtle decorative floating clouds */}
      <div
        aria-hidden="true"
        className="animate-cloud-drift pointer-events-none absolute -left-16 top-16 h-48 w-48 rounded-full bg-[#E8EFE5]/80"
      />
      <div
        aria-hidden="true"
        className="animate-cloud-float pointer-events-none absolute -right-12 bottom-16 h-40 w-40 rounded-full bg-[#D9A18C]/15"
      />

      <div className="relative w-full max-w-md">
        <Link to="/" className="mb-6 flex items-center justify-center gap-3">
          <CloudLogo size={46} />
          <div>
            <p className="font-display text-2xl font-extrabold tracking-tight text-[#292B28]">
              Cloud<span className="text-[#80A77F]">Wise</span>
            </p>
            <p className="text-[11px] font-medium text-[#292B28]/55">
              Smart Cloud Service &amp; Cost Advisor
            </p>
          </div>
        </Link>

        <div className="rounded-3xl border border-[#D9A18C]/70 bg-white p-7 shadow-sm sm:p-8">
          <h1 className="font-display text-2xl font-extrabold text-[#292B28]">
            Welcome back
          </h1>
          <p className="mt-1 text-xs text-[#292B28]/60 sm:text-sm">
            Sign in to access your workspace and private saved scenarios.
          </p>

          {error && (
            <div className="mt-5">
              <AlertBanner
                type="error"
                message={error}
                onDismiss={() => setError('')}
              />
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="login-email"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#292B28]/70"
              >
                Email
              </label>
              <div className="relative">
                <Mail
                  size={16}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#80A77F]"
                />
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value)
                    setFieldErrors((prev) => ({ ...prev, email: undefined }))
                  }}
                  className={`w-full rounded-xl border bg-[#FAFAF7] py-3 pl-10 pr-4 text-sm text-[#292B28] outline-none transition focus:bg-white focus:ring-2 ${
                    fieldErrors.email
                      ? 'border-[#B45B40] focus:ring-[#B45B40]/25'
                      : 'border-[#D9A18C]/60 focus:border-[#80A77F] focus:ring-[#80A77F]/25'
                  }`}
                />
              </div>
              {fieldErrors.email && (
                <p className="mt-1 text-xs font-medium text-[#B45B40]">
                  {fieldErrors.email}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#292B28]/70"
              >
                Password
              </label>
              <div className="relative">
                <Lock
                  size={16}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#80A77F]"
                />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value)
                    setFieldErrors((prev) => ({ ...prev, password: undefined }))
                  }}
                  className={`w-full rounded-xl border bg-[#FAFAF7] py-3 pl-10 pr-11 text-sm text-[#292B28] outline-none transition focus:bg-white focus:ring-2 ${
                    fieldErrors.password
                      ? 'border-[#B45B40] focus:ring-[#B45B40]/25'
                      : 'border-[#D9A18C]/60 focus:border-[#80A77F] focus:ring-[#80A77F]/25'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-[#292B28]/55 hover:bg-[#E8EFE5] hover:text-[#292B28]"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {fieldErrors.password && (
                <p className="mt-1 text-xs font-medium text-[#B45B40]">
                  {fieldErrors.password}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#B45B40] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#974830] disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  Signing in...
                </>
              ) : (
                <>
                  Sign In
                  <ArrowRight size={16} />
                </>
              )}
            </button>
          </form>

          <p className="mt-6 text-center text-xs text-[#292B28]/65">
            Don&apos;t have an account?{' '}
            <Link
              to="/signup"
              className="font-semibold text-[#B45B40] underline-offset-4 hover:underline"
            >
              Create an account
            </Link>
          </p>
        </div>

        <p className="mt-5 text-center text-xs text-[#292B28]/50">
          <Link to="/" className="hover:text-[#292B28] hover:underline">
            ← Back to home
          </Link>
        </p>
      </div>
    </div>
  )
}

export default Login

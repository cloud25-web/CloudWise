import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, Eye, EyeOff, Loader2, Lock, Mail, User } from 'lucide-react'
import CloudLogo from '../components/CloudLogo'
import AlertBanner from '../components/AlertBanner'
import { useAuth } from '../context/AuthContext'

function Signup() {
  const navigate = useNavigate()
  const { signup } = useAuth()

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})

  const validate = () => {
    const errors = {}
    const trimmedName = name.trim()
    const trimmedEmail = email.trim()

    if (!trimmedName) {
      errors.name = 'Name is required.'
    } else if (trimmedName.length > 100) {
      errors.name = 'Name must be 100 characters or fewer.'
    }

    if (!trimmedEmail) {
      errors.email = 'Email is required.'
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      errors.email = 'Enter a valid email address.'
    }

    if (!password) {
      errors.password = 'Password is required.'
    } else if (password.length < 8) {
      errors.password = 'Password must be at least 8 characters.'
    } else if (new TextEncoder().encode(password).length > 72) {
      errors.password = 'Password must be 72 bytes or fewer.'
    }

    if (!confirmPassword) {
      errors.confirmPassword = 'Please confirm your password.'
    } else if (password !== confirmPassword) {
      errors.confirmPassword = 'Passwords do not match.'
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
      await signup({ name: name.trim(), email: email.trim(), password })
      navigate('/dashboard', { replace: true })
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
        className="animate-cloud-drift pointer-events-none absolute -right-16 top-16 h-48 w-48 rounded-full bg-[#E8EFE5]/80"
      />
      <div
        aria-hidden="true"
        className="animate-cloud-float pointer-events-none absolute -left-12 bottom-16 h-40 w-40 rounded-full bg-[#D9A18C]/15"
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
            Create your account
          </h1>
          <p className="mt-1 text-xs text-[#292B28]/60 sm:text-sm">
            Save, edit, and compare your cloud workloads privately.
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
                htmlFor="signup-name"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#292B28]/70"
              >
                Name
              </label>
              <div className="relative">
                <User
                  size={16}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#80A77F]"
                />
                <input
                  id="signup-name"
                  type="text"
                  autoComplete="name"
                  maxLength={100}
                  placeholder="Your full name"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value)
                    setFieldErrors((prev) => ({ ...prev, name: undefined }))
                  }}
                  className={`w-full rounded-xl border bg-[#FAFAF7] py-3 pl-10 pr-4 text-sm text-[#292B28] outline-none transition focus:bg-white focus:ring-2 ${
                    fieldErrors.name
                      ? 'border-[#B45B40] focus:ring-[#B45B40]/25'
                      : 'border-[#D9A18C]/60 focus:border-[#80A77F] focus:ring-[#80A77F]/25'
                  }`}
                />
              </div>
              {fieldErrors.name && (
                <p className="mt-1 text-xs font-medium text-[#B45B40]">
                  {fieldErrors.name}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="signup-email"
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
                  id="signup-email"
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
                htmlFor="signup-password"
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
                  id="signup-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="Minimum 8 characters"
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

            <div>
              <label
                htmlFor="signup-confirm-password"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#292B28]/70"
              >
                Confirm Password
              </label>
              <div className="relative">
                <Lock
                  size={16}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#80A77F]"
                />
                <input
                  id="signup-confirm-password"
                  type={showConfirmPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="Re-enter your password"
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value)
                    setFieldErrors((prev) => ({ ...prev, confirmPassword: undefined }))
                  }}
                  className={`w-full rounded-xl border bg-[#FAFAF7] py-3 pl-10 pr-11 text-sm text-[#292B28] outline-none transition focus:bg-white focus:ring-2 ${
                    fieldErrors.confirmPassword
                      ? 'border-[#B45B40] focus:ring-[#B45B40]/25'
                      : 'border-[#D9A18C]/60 focus:border-[#80A77F] focus:ring-[#80A77F]/25'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-[#292B28]/55 hover:bg-[#E8EFE5] hover:text-[#292B28]"
                  aria-label={
                    showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'
                  }
                >
                  {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {fieldErrors.confirmPassword && (
                <p className="mt-1 text-xs font-medium text-[#B45B40]">
                  {fieldErrors.confirmPassword}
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
                  Creating account...
                </>
              ) : (
                <>
                  Create Account
                  <ArrowRight size={16} />
                </>
              )}
            </button>
          </form>

          <p className="mt-6 text-center text-xs text-[#292B28]/65">
            Already have an account?{' '}
            <Link
              to="/login"
              className="font-semibold text-[#B45B40] underline-offset-4 hover:underline"
            >
              Sign in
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

export default Signup

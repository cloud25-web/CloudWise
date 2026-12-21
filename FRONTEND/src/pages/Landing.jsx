import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  Cloud,
  IndianRupee,
  Layers,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import CloudLogo from '../components/CloudLogo'
import LandingIntro from '../components/LandingIntro'
import ScrollCloudJourney from '../components/ScrollCloudJourney'
import { useAuth } from '../context/AuthContext'

const FEATURES = [
  {
    title: 'Service & Deployment Fit',
    description:
      'Matches OS-control and campus data-residency requirements to IaaS, PaaS, Public, or Private Cloud.',
    icon: Layers,
    accent: 'sage',
  },
  {
    title: 'Five-Option Cost Engine',
    description:
      'Compares On-demand IaaS, Reserved IaaS, PaaS, SaaS, and On-premise monthly totals in Indian Rupees (₹).',
    icon: IndianRupee,
    accent: 'rust',
  },
  {
    title: 'Elasticity & SLA Breaches',
    description:
      'Simulates 24-hour traffic, one-hour scale-up delay, one-at-a-time PaaS scaling, and exact SLA breach hours.',
    icon: Activity,
    accent: 'sage',
  },
  {
    title: 'Private Saved Scenarios',
    description:
      'Securely store, edit, compare, and generate printable recommendation cards for your own account.',
    icon: ShieldCheck,
    accent: 'rust',
  },
]

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Describe your workload',
    description:
      'Enter users, storage, monthly egress, OS-control needs, data residency, and a 24-hour traffic curve.',
  },
  {
    step: '02',
    title: 'Evaluate models & costs',
    description:
      'CloudWise computes recommendations, compares five pricing models in INR, and simulates scaling delays.',
  },
  {
    step: '03',
    title: 'Save & share decisions',
    description:
      'Compare saved scenarios privately and export a clean, printable Final Recommendation Card.',
  },
]

function Landing() {
  const { isAuthenticated, user } = useAuth()
  const [introDone, setIntroDone] = useState(false)
  const pageRef = useRef(null)

  const handleIntroDone = useCallback(() => {
    setIntroDone(true)
  }, [])

  // Gentle scroll reveal for feature cards, workflow steps, and CTA section
  useEffect(() => {
    const container = pageRef.current
    if (!container) return undefined

    const targets = container.querySelectorAll('.reveal-on-scroll')
    if (!targets.length) return undefined

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (reducedMotion || typeof IntersectionObserver === 'undefined') {
      targets.forEach((el) => el.classList.add('is-visible'))
      return undefined
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible')
            observer.unobserve(entry.target)
          }
        })
      },
      { threshold: 0.14, rootMargin: '0px 0px -40px 0px' }
    )

    targets.forEach((el) => observer.observe(el))

    return () => {
      observer.disconnect()
    }
  }, [])

  return (
    <div
      ref={pageRef}
      className="relative min-h-screen overflow-x-clip bg-[#FAFAF7] text-[#292B28]"
    >
      {/* One-time minimal intro overlay */}
      <LandingIntro onDone={handleIntroDone} />

      {/* Scroll-linked floating cloud gliding toward the final CTA */}
      <ScrollCloudJourney />

      {/* Top public navigation */}
      <header className="sticky top-0 z-20 border-b border-[#D9A18C]/35 bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-3">
            <CloudLogo size={40} />
            <div>
              <p className="font-display text-xl font-extrabold tracking-tight text-[#292B28]">
                Cloud<span className="text-[#80A77F]">Wise</span>
              </p>
              <p className="text-[11px] font-medium text-[#292B28]/55">
                Smart Cloud Service &amp; Cost Advisor
              </p>
            </div>
          </Link>

          <div className="flex items-center gap-2.5 sm:gap-3">
            {isAuthenticated ? (
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-2 rounded-xl bg-[#B45B40] px-4 py-2 text-xs font-semibold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#974830] hover:shadow-md sm:text-sm"
              >
                Open Dashboard
                <ArrowRight size={15} />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-xl border border-[#D9A18C]/70 bg-white px-4 py-2 text-xs font-semibold text-[#292B28] transition-all duration-200 hover:border-[#80A77F] hover:bg-[#E8EFE5]/60 sm:text-sm"
                >
                  Sign In
                </Link>
                <Link
                  to="/signup"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#B45B40] px-4 py-2 text-xs font-semibold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#974830] hover:shadow-md sm:text-sm"
                >
                  Get Started
                  <ArrowRight size={15} />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Main landing flow */}
      <main className="relative z-10 mx-auto max-w-6xl space-y-16 px-4 py-12 sm:space-y-20 sm:px-6 sm:py-16 lg:px-8">
        {/* Hero section */}
        <section className="relative overflow-hidden rounded-3xl border border-[#D9A18C]/60 bg-white p-8 shadow-sm sm:p-12 lg:p-16">
          {/* Subtle ambient drifting background clouds */}
          <div
            aria-hidden="true"
            className="animate-ambient-drift pointer-events-none absolute -right-14 -top-14 h-64 w-64 rounded-full bg-[#E8EFE5]/75"
          />
          <div
            aria-hidden="true"
            className="animate-ambient-drift-slow pointer-events-none absolute bottom-6 right-16 h-20 w-40 rounded-full bg-[#D9A18C]/15"
          />
          <div
            aria-hidden="true"
            className="animate-ambient-drift-slow pointer-events-none absolute -left-16 bottom-10 h-32 w-32 rounded-full bg-[#E8EFE5]/45"
          />

          <div className="relative max-w-3xl">
            <span
              className="animate-hero-rise inline-flex items-center gap-1.5 rounded-full bg-[#E8EFE5] px-3.5 py-1 text-xs font-semibold text-[#3F5F3E]"
              style={{ animationDelay: introDone ? '0ms' : '150ms' }}
            >
              <Sparkles size={13} />
              Cloud Hackathon 2026 · Problem 2
            </span>

            <h1
              className="animate-hero-rise mt-5 font-display text-3xl font-extrabold tracking-tight text-[#292B28] sm:text-5xl sm:leading-[1.12]"
              style={{ animationDelay: introDone ? '60ms' : '230ms' }}
            >
              Make smarter cloud architecture and cost decisions with{' '}
              <span className="text-[#80A77F]">Cloud</span>
              <span className="text-[#B45B40]">Wise</span>
            </h1>

            <p
              className="animate-hero-rise mt-4 max-w-2xl text-sm leading-relaxed text-[#292B28]/70 sm:text-base"
              style={{ animationDelay: introDone ? '120ms' : '310ms' }}
            >
              Model your workload traffic, compare five cloud and on-premise pricing structures in
              INR, uncover one-hour scaling delays and SLA breaches, and save private scenarios
              backed by FastAPI &amp; Neon PostgreSQL.
            </p>

            <div
              className="animate-hero-rise mt-8 flex flex-wrap items-center gap-3"
              style={{ animationDelay: introDone ? '180ms' : '390ms' }}
            >
              {isAuthenticated ? (
                <Link
                  to="/dashboard"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#B45B40] px-6 py-3 text-sm font-semibold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#974830] hover:shadow-md"
                >
                  Continue as {user?.name}
                  <ArrowRight size={16} />
                </Link>
              ) : (
                <>
                  <Link
                    to="/signup"
                    className="inline-flex items-center gap-2 rounded-xl bg-[#B45B40] px-6 py-3 text-sm font-semibold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#974830] hover:shadow-md"
                  >
                    Create Free Account
                    <ArrowRight size={16} />
                  </Link>
                  <Link
                    to="/login"
                    className="inline-flex items-center gap-2 rounded-xl border border-[#80A77F] bg-[#E8EFE5]/70 px-6 py-3 text-sm font-semibold text-[#292B28] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#E8EFE5]"
                  >
                    Sign In to Workspace
                  </Link>
                </>
              )}
            </div>

            <div
              className="animate-hero-rise mt-9 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-[#E8EFE5] pt-6 text-xs font-medium text-[#292B28]/60"
              style={{ animationDelay: introDone ? '240ms' : '460ms' }}
            >
              <span className="inline-flex items-center gap-1.5">
                <Cloud size={14} className="text-[#80A77F]" />
                70% Target Utilisation Rule
              </span>
              <span>5 Pricing Models Compared</span>
              <span>24-Hour Elasticity Simulation</span>
              <span>JWT-Protected Scenarios</span>
            </div>
          </div>
        </section>

        {/* Feature grid with scroll reveal */}
        <section>
          <div className="reveal-on-scroll mb-6 max-w-xl">
            <p className="text-xs font-bold uppercase tracking-widest text-[#B45B40]">
              Capabilities
            </p>
            <h2 className="mt-2 font-display text-2xl font-extrabold text-[#292B28] sm:text-3xl">
              Built for transparent cloud evaluation
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map((item, idx) => {
              const Icon = item.icon
              const isSage = item.accent === 'sage'
              return (
                <div
                  key={item.title}
                  className={`reveal-on-scroll rounded-2xl border bg-white/95 p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-md ${
                    isSage
                      ? 'border-[#80A77F]/55 hover:border-[#80A77F]'
                      : 'border-[#D9A18C]/70 hover:border-[#B45B40]'
                  }`}
                  style={{ transitionDelay: `${idx * 70}ms` }}
                >
                  <div
                    className={`flex h-11 w-11 items-center justify-center rounded-xl transition-transform duration-200 ${
                      isSage
                        ? 'bg-[#E8EFE5] text-[#5F855E]'
                        : 'bg-[#B45B40]/10 text-[#B45B40]'
                    }`}
                  >
                    <Icon size={20} />
                  </div>
                  <h3 className="mt-4 text-base font-bold text-[#292B28]">{item.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#292B28]/65">
                    {item.description}
                  </p>
                </div>
              )
            })}
          </div>
        </section>

        {/* How it works — clean editorial strip */}
        <section>
          <div className="reveal-on-scroll mb-6 max-w-xl">
            <p className="text-xs font-bold uppercase tracking-widest text-[#5F855E]">
              Workflow
            </p>
            <h2 className="mt-2 font-display text-2xl font-extrabold text-[#292B28] sm:text-3xl">
              From workload inputs to decision report
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {WORKFLOW_STEPS.map((item, idx) => (
              <div
                key={item.step}
                className="reveal-on-scroll rounded-2xl border border-[#E8EFE5] bg-white/95 p-6 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-[#D9A18C]"
                style={{ transitionDelay: `${idx * 90}ms` }}
              >
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#E8EFE5] font-display text-xs font-extrabold text-[#4A6B49]">
                  {item.step}
                </span>
                <h3 className="mt-4 text-base font-bold text-[#292B28]">{item.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#292B28]/65">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Final CTA section where the scrolling cloud gently settles */}
        <section className="reveal-on-scroll relative overflow-hidden rounded-3xl border border-[#80A77F]/60 bg-gradient-to-br from-white via-[#FAFAF7] to-[#E8EFE5]/75 p-8 shadow-sm sm:p-12">
          <div
            aria-hidden="true"
            className="animate-ambient-drift pointer-events-none absolute -bottom-10 -right-8 h-48 w-48 rounded-full bg-[#80A77F]/12"
          />

          <div className="relative flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
            <div className="max-w-xl">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E8EFE5] px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#3F5F3E]">
                <CheckCircle2 size={13} />
                Free Hackathon Workspace
              </span>

              <h2 className="mt-4 font-display text-2xl font-extrabold tracking-tight text-[#292B28] sm:text-4xl">
                Ready to make smarter cloud decisions?
              </h2>

              <p className="mt-3 text-sm leading-relaxed text-[#292B28]/70 sm:text-base">
                Sign in to analyze workloads, compare real monthly costs, inspect SLA breaches,
                and keep your saved scenarios private.
              </p>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-3">
              <Link
                to={isAuthenticated ? '/dashboard' : '/login'}
                className="group inline-flex items-center gap-2.5 rounded-xl bg-[#B45B40] px-7 py-3.5 text-sm font-semibold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#974830] hover:shadow-md"
              >
                {isAuthenticated ? 'Open Dashboard' : 'Get Started'}
                <ArrowRight
                  size={16}
                  className="transition-transform duration-200 group-hover:translate-x-1"
                />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="relative z-10 border-t border-[#E8EFE5] px-4 py-6 text-center text-xs text-[#292B28]/50">
        CloudWise — Smart Cloud Service &amp; Cost Advisor • Powered by FastAPI &amp; Neon PostgreSQL
      </footer>
    </div>
  )
}

export default Landing

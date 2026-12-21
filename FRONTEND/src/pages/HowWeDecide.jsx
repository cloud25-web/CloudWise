import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Building2,
  Calculator,
  Clock,
  Cpu,
  Database,
  Gauge,
  Globe,
  Layers,
  Server,
  ShieldCheck,
  UploadCloud,
} from 'lucide-react'

const VM_TABLE = [
  { tier: 'Small VM', capacity: '100 RPS', effective: '70 RPS', onDemand: '₹4 / hr', reserved: '₹2.40 / hr' },
  { tier: 'Medium VM', capacity: '200 RPS', effective: '140 RPS', onDemand: '₹8 / hr', reserved: '₹4.80 / hr' },
  { tier: 'Large VM', capacity: '400 RPS', effective: '280 RPS', onDemand: '₹16 / hr', reserved: '₹9.60 / hr' },
]

function HowWeDecide() {
  return (
    <div className="animate-fade-in space-y-6">
      {/* Intro banner */}
      <section className="rounded-3xl border border-[#D9A18C]/60 bg-white p-6 shadow-sm sm:p-8">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E8EFE5] px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#4A6B49]">
          Methodology &amp; Transparency
        </span>
        <h3 className="mt-3 font-display text-2xl font-extrabold text-[#292B28] sm:text-3xl">
          How CloudWise Makes Every Decision
        </h3>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#292B28]/70">
          Every recommendation, instance count, and rupee figure in CloudWise comes from
          deterministic backend rules inside <code className="rounded bg-[#E8EFE5] px-1.5 py-0.5 text-xs">BACKEND/config/settings.py</code> and
          its service modules—designed so judges and engineers can trace every output back
          to clear math.
        </p>
      </section>

      {/* Core Scaling Rules (3 cards) */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="rounded-2xl border border-[#80A77F]/60 bg-white p-6 shadow-sm">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#E8EFE5] text-[#5F855E]">
            <Gauge size={22} />
          </div>
          <h4 className="mt-4 text-lg font-bold text-[#292B28]">Target Utilisation: 70%</h4>
          <p className="mt-2 text-xs leading-relaxed text-[#292B28]/70">
            Instances are never sized to 100% saturation. Headroom of 30% prevents performance
            degradation during micro-bursts.
          </p>
          <div className="mt-4 rounded-xl bg-[#FAFAF7] p-3 font-mono text-xs text-[#292B28] ring-1 ring-[#E8EFE5]">
            effective_capacity = capacity × 0.70
            <br />
            instances = ceil(traffic / effective_capacity)
          </div>
        </div>

        <div className="rounded-2xl border border-[#D9A18C]/70 bg-white p-6 shadow-sm">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#B45B40]/10 text-[#B45B40]">
            <ShieldCheck size={22} />
          </div>
          <h4 className="mt-4 text-lg font-bold text-[#292B28]">Minimum Instance Rule: 1</h4>
          <p className="mt-2 text-xs leading-relaxed text-[#292B28]/70">
            At least one instance remains active every hour—even during overnight low-traffic
            windows—to keep the application continuously available.
          </p>
          <div className="mt-4 rounded-xl bg-[#FAFAF7] p-3 font-mono text-xs text-[#292B28] ring-1 ring-[#E8EFE5]">
            active_instances = max(required, 1)
          </div>
        </div>

        <div className="rounded-2xl border border-[#80A77F]/60 bg-white p-6 shadow-sm">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#E8EFE5] text-[#5F855E]">
            <Clock size={22} />
          </div>
          <h4 className="mt-4 text-lg font-bold text-[#292B28]">1-Hour Scale-Up Delay</h4>
          <p className="mt-2 text-xs leading-relaxed text-[#292B28]/70">
            New instances take one hour to boot and become ready. Scale-downs apply immediately
            when traffic drops, while sudden spikes trigger scale-up for the next hour.
          </p>
          <div className="mt-4 rounded-xl bg-[#FAFAF7] p-3 text-xs text-[#292B28] ring-1 ring-[#E8EFE5]">
            <span className="font-semibold text-[#B45B40]">Scale up:</span> takes effect at{' '}
            <code className="font-mono">hour + 1</code>
            <br />
            <span className="font-semibold text-[#5F855E]">Scale down:</span> immediate at{' '}
            <code className="font-mono">hour</code>
          </div>
        </div>
      </section>

      {/* Visual Scale-Up Delay Timeline */}
      <section className="rounded-2xl border border-[#D9A18C]/70 bg-white p-6 shadow-sm">
        <h4 className="text-base font-bold text-[#292B28]">
          Visual Timeline: How the 1-Hour Scale-Up Delay Works
        </h4>
        <p className="mt-1 text-xs text-[#292B28]/60">
          Illustrative flow matching <code className="rounded bg-[#E8EFE5] px-1.5 py-0.5">simulate_instances()</code>
        </p>

        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-4">
          {[
            {
              step: 'Hour t − 1',
              title: 'Steady State',
              desc: '1 active instance handles low demand within 70% effective capacity.',
              tone: 'bg-[#E8EFE5]/70 border-[#80A77F]/50',
            },
            {
              step: 'Hour t',
              title: 'Traffic Spike Arrives',
              desc: 'Demand exceeds 1 VM. Hour t still runs on 1 active VM (flagged as delayed) while launching extra VMs.',
              tone: 'bg-[#B45B40]/10 border-[#B45B40]/50',
            },
            {
              step: 'Hour t + 1',
              title: 'New VMs Come Online',
              desc: 'Provisioned instances are now active and absorb the spike comfortably.',
              tone: 'bg-[#E8EFE5]/70 border-[#80A77F]/50',
            },
            {
              step: 'Hour t + k',
              title: 'Demand Drops',
              desc: 'CloudWise scales down immediately when required instances fall below active instances.',
              tone: 'bg-[#FAFAF7] border-[#D9A18C]/70',
            },
          ].map((item) => (
            <div key={item.step} className={`rounded-2xl border p-4 ${item.tone}`}>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#292B28]/55">
                {item.step}
              </span>
              <p className="mt-1 text-sm font-bold text-[#292B28]">{item.title}</p>
              <p className="mt-1.5 text-xs leading-relaxed text-[#292B28]/70">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Decision Trees: Service Model & Deployment Model */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Service Model Decision Flow */}
        <div className="rounded-2xl border border-[#80A77F]/60 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E8EFE5] text-[#5F855E]">
              <Layers size={20} />
            </div>
            <div>
              <h4 className="text-base font-bold text-[#292B28]">Service Model Selection</h4>
              <p className="text-xs text-[#292B28]/60">
                <code className="rounded bg-[#FAFAF7] px-1">recommend_service_model()</code>
              </p>
            </div>
          </div>

          <div className="mt-5 flex flex-col items-center space-y-3 text-center">
            <div className="w-full rounded-xl border border-[#D9A18C] bg-[#FAFAF7] px-4 py-3 text-sm font-semibold text-[#292B28]">
              Does your application require OS-level control?
            </div>

            <div className="grid w-full grid-cols-2 gap-3 pt-1">
              <div className="rounded-2xl border border-[#B45B40]/60 bg-[#B45B40]/8 p-4">
                <span className="inline-block rounded-full bg-[#B45B40] px-2.5 py-0.5 text-[10px] font-bold uppercase text-white">
                  Yes
                </span>
                <div className="mt-3 flex justify-center text-[#B45B40]">
                  <Cpu size={24} />
                </div>
                <p className="mt-2 text-base font-extrabold text-[#292B28]">IaaS</p>
                <p className="mt-1 text-xs text-[#292B28]/70">
                  Full operating system control and custom VM sizing.
                </p>
              </div>

              <div className="rounded-2xl border border-[#80A77F]/70 bg-[#E8EFE5]/70 p-4">
                <span className="inline-block rounded-full bg-[#5F855E] px-2.5 py-0.5 text-[10px] font-bold uppercase text-white">
                  No
                </span>
                <div className="mt-3 flex justify-center text-[#5F855E]">
                  <Server size={24} />
                </div>
                <p className="mt-2 text-base font-extrabold text-[#292B28]">PaaS</p>
                <p className="mt-1 text-xs text-[#292B28]/70">
                  Managed platform with reduced operational overhead.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Deployment Model Decision Flow */}
        <div className="rounded-2xl border border-[#D9A18C]/70 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#B45B40]/10 text-[#B45B40]">
              <Building2 size={20} />
            </div>
            <div>
              <h4 className="text-base font-bold text-[#292B28]">Deployment Model Selection</h4>
              <p className="text-xs text-[#292B28]/60">
                <code className="rounded bg-[#FAFAF7] px-1">recommend_deployment_model()</code>
              </p>
            </div>
          </div>

          <div className="mt-5 flex flex-col items-center space-y-3 text-center">
            <div className="w-full rounded-xl border border-[#D9A18C] bg-[#FAFAF7] px-4 py-3 text-sm font-semibold text-[#292B28]">
              Must application data remain on campus?
            </div>

            <div className="grid w-full grid-cols-2 gap-3 pt-1">
              <div className="rounded-2xl border border-[#B45B40]/60 bg-[#B45B40]/8 p-4">
                <span className="inline-block rounded-full bg-[#B45B40] px-2.5 py-0.5 text-[10px] font-bold uppercase text-white">
                  Yes
                </span>
                <div className="mt-3 flex justify-center text-[#B45B40]">
                  <Building2 size={24} />
                </div>
                <p className="mt-2 text-base font-extrabold text-[#292B28]">Private Cloud</p>
                <p className="mt-1 text-xs text-[#292B28]/70">
                  Dedicated campus-hosted infrastructure for data residency.
                </p>
              </div>

              <div className="rounded-2xl border border-[#80A77F]/70 bg-[#E8EFE5]/70 p-4">
                <span className="inline-block rounded-full bg-[#5F855E] px-2.5 py-0.5 text-[10px] font-bold uppercase text-white">
                  No
                </span>
                <div className="mt-3 flex justify-center text-[#5F855E]">
                  <Globe size={24} />
                </div>
                <p className="mt-2 text-base font-extrabold text-[#292B28]">Public Cloud</p>
                <p className="mt-1 text-xs text-[#292B28]/70">
                  Elastic, multi-tenant cloud infrastructure with broad reach.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Cost Calculation Formulas */}
      <section className="rounded-2xl border border-[#D9A18C]/70 bg-white p-6 shadow-sm">
        <div className="mb-5 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#B45B40]/10 text-[#B45B40]">
            <Calculator size={20} />
          </div>
          <div>
            <h4 className="text-base font-bold text-[#292B28] sm:text-lg">
              Monthly Cost Calculation Formulas (30 Days / 720 Hours)
            </h4>
            <p className="text-xs text-[#292B28]/60">
              All rates taken verbatim from <code className="rounded bg-[#E8EFE5] px-1">config/settings.py</code>
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-xl bg-[#FAFAF7] p-4 ring-1 ring-[#E8EFE5]">
            <p className="text-sm font-bold text-[#292B28]">1. On-demand IaaS</p>
            <p className="mt-1 font-mono text-xs text-[#5F855E]">
              (Σ hourly_active_instances × VM_rate × 30) + storage + transfer
            </p>
          </div>
          <div className="rounded-xl bg-[#FAFAF7] p-4 ring-1 ring-[#E8EFE5]">
            <p className="text-sm font-bold text-[#292B28]">2. Reserved IaaS (40% Discount)</p>
            <p className="mt-1 font-mono text-xs text-[#5F855E]">
              (peak_instances × VM_rate × 0.60 × 720) + storage + transfer
            </p>
          </div>
          <div className="rounded-xl bg-[#FAFAF7] p-4 ring-1 ring-[#E8EFE5]">
            <p className="text-sm font-bold text-[#292B28]">3. PaaS (₹6/hr · 150 RPS)</p>
            <p className="mt-1 font-mono text-xs text-[#5F855E]">
              (Σ hourly_active_instances × ₹6 × 30) + storage + transfer
            </p>
          </div>
          <div className="rounded-xl bg-[#FAFAF7] p-4 ring-1 ring-[#E8EFE5]">
            <p className="text-sm font-bold text-[#292B28]">4. SaaS (All-Inclusive)</p>
            <p className="mt-1 font-mono text-xs text-[#5F855E]">
              users × ₹150 / user / month
            </p>
          </div>
          <div className="rounded-xl bg-[#FAFAF7] p-4 ring-1 ring-[#E8EFE5] md:col-span-2">
            <p className="text-sm font-bold text-[#292B28]">5. On-Premise Infrastructure</p>
            <p className="mt-1 font-mono text-xs text-[#5F855E]">
              ((₹2,40,000 / 36 months) × peak_units_at_400_RPS) + ₹3,000 maintenance + storage + transfer
            </p>
          </div>
        </div>

        {/* Storage & transfer badges */}
        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="flex items-center gap-3 rounded-xl border border-[#80A77F]/50 bg-[#E8EFE5]/60 p-4">
            <Database size={20} className="text-[#5F855E]" />
            <div>
              <p className="text-xs font-semibold text-[#292B28]/65">Storage Cost</p>
              <p className="text-sm font-bold text-[#292B28]">storage_gb × ₹2 / GB / month</p>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-xl border border-[#D9A18C]/70 bg-[#B45B40]/8 p-4">
            <UploadCloud size={20} className="text-[#B45B40]" />
            <div>
              <p className="text-xs font-semibold text-[#292B28]/65">Data Transfer Out Cost</p>
              <p className="text-sm font-bold text-[#292B28]">data_out_gb × ₹5 / GB / month</p>
            </div>
          </div>
        </div>

        {/* VM Pricing Reference Table */}
        <div className="mt-6 overflow-x-auto rounded-xl border border-[#E8EFE5]">
          <table className="w-full min-w-[520px] text-left text-sm">
            <thead>
              <tr className="border-b border-[#E8EFE5] bg-[#FAFAF7] text-xs uppercase tracking-wide text-[#292B28]/60">
                <th className="px-4 py-3 font-semibold">IaaS Tier</th>
                <th className="px-4 py-3 font-semibold">Nominal Capacity</th>
                <th className="px-4 py-3 font-semibold">Effective (70%)</th>
                <th className="px-4 py-3 text-right font-semibold">On-demand Rate</th>
                <th className="px-4 py-3 text-right font-semibold">Reserved Rate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8EFE5]">
              {VM_TABLE.map((row) => (
                <tr key={row.tier}>
                  <td className="px-4 py-3 font-semibold text-[#292B28]">{row.tier}</td>
                  <td className="px-4 py-3 text-[#292B28]/80">{row.capacity}</td>
                  <td className="px-4 py-3 text-[#5F855E] font-medium">{row.effective}</td>
                  <td className="px-4 py-3 text-right font-medium text-[#292B28]">
                    {row.onDemand}
                  </td>
                  <td className="px-4 py-3 text-right font-bold text-[#B45B40]">
                    {row.reserved}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Footer CTA */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#80A77F]/60 bg-[#E8EFE5]/60 p-6">
        <div>
          <h4 className="text-base font-bold text-[#292B28]">Ready to test a workload?</h4>
          <p className="text-xs text-[#292B28]/70">
            Watch these rules run live against your FastAPI backend and Neon PostgreSQL database.
          </p>
        </div>
        <Link
          to="/analysis"
          className="inline-flex items-center gap-2 rounded-xl bg-[#B45B40] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#974830]"
        >
          Start New Analysis
          <ArrowRight size={16} />
        </Link>
      </div>
    </div>
  )
}

export default HowWeDecide

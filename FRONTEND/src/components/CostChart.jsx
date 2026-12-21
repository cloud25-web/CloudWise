import {
  BarChart,
  Bar,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts'
import { BarChart3 } from 'lucide-react'
import { formatCompactINR, formatINR } from '../utils/formatters'
import EmptyState from './EmptyState'

function CostTooltip({ active, payload, label, stacked }) {
  if (!active || !payload?.length) return null
  const row = payload[0]?.payload

  return (
    <div className="rounded-xl border border-[#D9A18C] bg-white p-3.5 shadow-lg">
      <div className="flex items-center gap-2">
        <p className="text-sm font-bold text-[#292B28]">{row?.label || label}</p>
        {row?.isCheapest && (
          <span className="rounded-full bg-[#E8EFE5] px-2 py-0.5 text-[10px] font-semibold text-[#4A6B49]">
            Cheapest
          </span>
        )}
      </div>
      {row?.detail && (
        <p className="mt-0.5 text-[11px] text-[#292B28]/55">{row.detail}</p>
      )}
      <div className="mt-2.5 space-y-1 text-xs">
        {stacked ? (
          <>
            <div className="flex justify-between gap-6">
              <span className="text-[#292B28]/65">
                {row.isSubscription ? 'Subscription' : 'Compute'}
              </span>
              <span className="font-semibold text-[#292B28]">{formatINR(row.compute)}</span>
            </div>
            <div className="flex justify-between gap-6">
              <span className="text-[#292B28]/65">Storage</span>
              <span className="font-semibold text-[#292B28]">{formatINR(row.storage)}</span>
            </div>
            <div className="flex justify-between gap-6">
              <span className="text-[#292B28]/65">Data Transfer</span>
              <span className="font-semibold text-[#292B28]">
                {formatINR(row.dataTransfer)}
              </span>
            </div>
            <div className="mt-1.5 flex justify-between gap-6 border-t border-[#E8EFE5] pt-1.5">
              <span className="font-semibold text-[#292B28]">Monthly Total</span>
              <span className="font-bold text-[#B45B40]">{formatINR(row.total)}</span>
            </div>
          </>
        ) : (
          <div className="flex justify-between gap-6">
            <span className="text-[#292B28]/65">Monthly Total</span>
            <span className="font-bold text-[#B45B40]">{formatINR(row.total)}</span>
          </div>
        )}
      </div>
    </div>
  )
}

function CostChart({
  data = [],
  title = 'Cloud Cost Overview',
  subtitle = 'Monthly total across all five pricing options (INR)',
  height = 300,
  stacked = false,
  headerRight = null,
}) {
  const hasData = Array.isArray(data) && data.length > 0

  return (
    <div className="rounded-2xl border border-[#D9A18C]/70 bg-white p-5 shadow-sm sm:p-6">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-[#292B28] sm:text-lg">{title}</h3>
          {subtitle && <p className="mt-0.5 text-xs text-[#292B28]/60">{subtitle}</p>}
        </div>
        {headerRight}
      </div>

      {!hasData ? (
        <EmptyState
          compact
          icon={BarChart3}
          title="No cost comparison yet"
          description="Run a workload analysis to pull real monthly pricing across On-demand IaaS, Reserved IaaS, PaaS, SaaS, and On-premise."
        />
      ) : (
        <>
          <div className="w-full" style={{ height }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={data}
                margin={{ top: 8, right: 12, left: 4, bottom: 8 }}
                barCategoryGap="24%"
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E8EFE5" vertical={false} />
                <XAxis
                  dataKey="shortLabel"
                  tick={{ fill: '#292B28', fontSize: 12 }}
                  axisLine={{ stroke: '#E8EFE5' }}
                  tickLine={false}
                />
                <YAxis
                  tickFormatter={formatCompactINR}
                  tick={{ fill: '#292B28', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  width={60}
                />
                <Tooltip
                  cursor={{ fill: '#E8EFE5', opacity: 0.35 }}
                  content={<CostTooltip stacked={stacked} />}
                />
                {stacked ? (
                  <>
                    <Legend
                      wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }}
                      iconType="circle"
                    />
                    <Bar
                      dataKey="compute"
                      name="Compute / Subscription"
                      stackId="a"
                      fill="#80A77F"
                      radius={[0, 0, 0, 0]}
                    />
                    <Bar
                      dataKey="storage"
                      name="Storage"
                      stackId="a"
                      fill="#D9A18C"
                      radius={[0, 0, 0, 0]}
                    />
                    <Bar
                      dataKey="dataTransfer"
                      name="Data Transfer"
                      stackId="a"
                      fill="#B45B40"
                      radius={[8, 8, 0, 0]}
                    />
                  </>
                ) : (
                  <Bar dataKey="total" name="Monthly Total" radius={[10, 10, 0, 0]}>
                    {data.map((entry) => (
                      <Cell
                        key={entry.id}
                        fill={entry.isCheapest ? '#B45B40' : '#80A77F'}
                      />
                    ))}
                  </Bar>
                )}
              </BarChart>
            </ResponsiveContainer>
          </div>

          {!stacked && (
            <div className="mt-3 flex flex-wrap items-center gap-4 border-t border-[#E8EFE5] pt-3 text-xs text-[#292B28]/65">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#B45B40]" />
                Cheapest option
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#80A77F]" />
                Other options
              </span>
            </div>
          )}
        </>
      )}
    </div>
  )
}

export default CostChart

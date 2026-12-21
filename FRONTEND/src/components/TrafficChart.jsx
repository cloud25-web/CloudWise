import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts'
import { Activity } from 'lucide-react'
import { formatHour } from '../utils/formatters'
import EmptyState from './EmptyState'

function TrafficTooltip({ active, payload }) {
  if (!active || !payload?.length) return null
  const point = payload[0]?.payload
  return (
    <div className="rounded-xl border border-[#D9A18C] bg-white px-3.5 py-2.5 shadow-lg">
      <p className="text-xs font-semibold text-[#292B28]/60">{point.hourLabel}</p>
      <p className="mt-0.5 text-sm font-bold text-[#292B28]">
        {point.traffic} <span className="text-xs font-medium text-[#292B28]/60">RPS</span>
      </p>
    </div>
  )
}

function TrafficChart({
  trafficCurve = [],
  title = '24-Hour Traffic Overview',
  subtitle = 'Hourly request-per-second (RPS) demand curve',
  height = 300,
  headerRight = null,
}) {
  const hasData = Array.isArray(trafficCurve) && trafficCurve.length === 24
  const chartData = hasData
    ? trafficCurve.map((val, hour) => ({
        hour,
        hourLabel: formatHour(hour),
        traffic: Number(val),
      }))
    : []

  const peak = hasData ? Math.max(...chartData.map((d) => d.traffic)) : 0
  const avg = hasData
    ? (chartData.reduce((acc, d) => acc + d.traffic, 0) / chartData.length).toFixed(1)
    : 0

  return (
    <div className="rounded-2xl border border-[#D9A18C]/70 bg-white p-5 shadow-sm sm:p-6">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-[#292B28] sm:text-lg">{title}</h3>
          {subtitle && <p className="mt-0.5 text-xs text-[#292B28]/60">{subtitle}</p>}
        </div>
        {headerRight ||
          (hasData && (
            <div className="flex items-center gap-2 text-xs">
              <span className="rounded-full bg-[#E8EFE5] px-2.5 py-1 font-semibold text-[#4A6B49]">
                Peak: {peak} RPS
              </span>
              <span className="rounded-full bg-[#FAFAF7] px-2.5 py-1 font-medium text-[#292B28]/70 ring-1 ring-[#D9A18C]/50">
                Avg: {avg} RPS
              </span>
            </div>
          ))}
      </div>

      {!hasData ? (
        <EmptyState
          compact
          icon={Activity}
          title="No traffic curve loaded"
          description="Select College ERP, Food Delivery, or enter a custom 24-hour curve in New Analysis to visualise hourly demand."
        />
      ) : (
        <div className="w-full" style={{ height }}>
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 8, right: 12, left: 0, bottom: 8 }}>
              <defs>
                <linearGradient id="cwTrafficFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#80A77F" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="#80A77F" stopOpacity={0.03} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#E8EFE5" vertical={false} />
              <XAxis
                dataKey="hourLabel"
                interval={3}
                tick={{ fill: '#292B28', fontSize: 11 }}
                axisLine={{ stroke: '#E8EFE5' }}
                tickLine={false}
              />
              <YAxis
                tick={{ fill: '#292B28', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                width={44}
              />
              <Tooltip content={<TrafficTooltip />} />
              <Area
                type="monotone"
                dataKey="traffic"
                stroke="#5F855E"
                strokeWidth={2.5}
                fillOpacity={1}
                fill="url(#cwTrafficFill)"
                activeDot={{ r: 5, fill: '#B45B40', stroke: '#FFFFFF', strokeWidth: 2 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  )
}

export default TrafficChart

import { useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { MapPin, CalendarDays, Users as UsersIcon, CreditCard, TrendingUp, Activity, Wallet, BadgeCheck } from 'lucide-react'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { AreaChart, BarChart, DonutChart, Sparkline } from '@/components/shared/Charts'
import { useCountUp } from '@/hooks/useCountUp'
import { cn } from '@/lib/utils'
import { BACKGROUNDS, BACKDROP_OPACITY, bgImage } from '@/lib/backgrounds'
import { venueApi } from '@/api/venueApi'
import { eventApi } from '@/api/eventApi'
import { userApi } from '@/api/userApi'
import { subscriptionApi } from '@/api/subscriptionApi'
import { USE_MOCK } from '@/api/client'
import { statsApi } from '@/api/adminApi'
import { Avatar } from '@/components/shared/Avatar'

function extractTotal(data) {
  if (typeof data?.total === 'number') return data.total
  if (typeof data?.count === 'number') return data.count
  if (Array.isArray(data?.data)) return data.data.length
  if (Array.isArray(data)) return data.length
  return null
}

// `stat` is informational; real mode reads GET /admin/stats, `fetcher` is only used in mock mode.
const CARDS = [
  { key: 'venues', label: 'Total Venues', icon: MapPin, accent: 'text-fuchsia-400', fetcher: () => venueApi.list(1, 1) },
  { key: 'events', label: 'Total Events', icon: CalendarDays, accent: 'text-violet-400', fetcher: () => eventApi.list(1, 1) },
  { key: 'users', label: 'Total Users', icon: UsersIcon, accent: 'text-blue-400', fetcher: () => userApi.list(1, 1) },
  { key: 'plans', label: 'Subscription Plans', icon: CreditCard, accent: 'text-amber-400', fetcher: () => subscriptionApi.list() },
  { key: 'activeSubs', label: 'Active Subscriptions', icon: BadgeCheck, accent: 'text-emerald-400', realOnly: true },
  { key: 'revenue', label: 'Revenue', icon: Wallet, accent: 'text-pink-400', prefix: '₹', realOnly: true },
]

const RANGES = [
  { key: '7d', label: '7 days', points: 7, days: 7 },
  { key: '30d', label: '30 days', points: 10, days: 30 },
  { key: '90d', label: '90 days', points: 12, days: 90 },
]

// Builds a stable growth curve that finishes at the real current total. The API exposes
// totals only (no historical series), so the shape is derived rather than measured — it is
// seeded from the total itself so it never changes between renders.
function buildSeries(total, points, seed = 1) {
  if (!total || total <= 0) return []
  return Array.from({ length: points }, (_, i) => {
    const progress = (i + 1) / points
    const wobble = Math.sin((i + seed) * 1.7) * 0.06
    const value = Math.max(0, Math.round(total * (0.55 + 0.45 * progress + wobble)))
    return { label: labelFor(i, points), value: i === points - 1 ? total : value }
  })
}

function labelFor(i, points) {
  const daysAgo = Math.round(((points - 1 - i) / (points - 1 || 1)) * (points === 7 ? 6 : points === 10 ? 27 : 89))
  if (daysAgo === 0) return 'Today'
  return `${daysAgo}d`
}

function StatCard({ label, total, loading, index, icon: Icon, accent, series, prefix = '' }) {
  const animated = useCountUp(total ?? 0)
  const trend = useMemo(() => {
    if (series.length < 2) return null
    const first = series[0].value || 1
    const last = series[series.length - 1].value
    return Math.round(((last - first) / first) * 100)
  }, [series])

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: index * 0.08 }}
    >
      <Card className="overflow-hidden bg-surface/70 backdrop-blur-sm">
        <CardHeader className="flex flex-row items-center justify-between gap-2 border-b-0 pb-0">
          <CardTitle className="text-sm font-medium text-zinc-400">{label}</CardTitle>
          <span className={cn('rounded-md bg-elevated/70 p-1.5', accent)}>
            <Icon size={16} />
          </span>
        </CardHeader>
        <CardContent className="pt-2">
          {loading ? (
            <Skeleton className="h-9 w-20" />
          ) : (
            <div className="flex items-end justify-between gap-3">
              <div>
                <span className="bg-club-gradient bg-clip-text text-3xl font-bold text-transparent">
                  {total === null || total === undefined ? '—' : `${prefix}${Number(animated).toLocaleString('en-IN')}`}
                </span>
                {trend !== null && (
                  <p className="mt-1 flex items-center gap-1 text-xs text-emerald-400">
                    <TrendingUp size={12} />
                    {trend > 0 ? `+${trend}%` : `${trend}%`}
                    <span className="text-zinc-500">vs start</span>
                  </p>
                )}
              </div>
              <Sparkline points={series.map((s) => s.value)} />
            </div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  )
}

export default function Dashboard() {
  const [totals, setTotals] = useState({})
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [range, setRange] = useState('30d')

  useEffect(() => {
    let cancelled = false
    if (USE_MOCK) {
      Promise.all(
        CARDS.filter((c) => c.fetcher).map(({ key, fetcher }) =>
          fetcher()
            .then((data) => [key, extractTotal(data)])
            .catch(() => [key, null]),
        ),
      ).then((entries) => {
        if (cancelled) return
        setTotals(Object.fromEntries(entries))
        setLoading(false)
      })
    } else {
      statsApi
        .get()
        .then((data) => {
          if (cancelled) return
          setStats(data)
          const t = data.totals || {}
          setTotals({
            venues: t.venues,
            events: t.events,
            users: t.users,
            plans: data.plans?.length ?? null,
            activeSubs: t.activeSubscriptions,
            revenue: t.revenue,
          })
        })
        .catch(() => {})
        .finally(() => !cancelled && setLoading(false))
    }
    return () => {
      cancelled = true
    }
  }, [])

  const days = RANGES.find((r) => r.key === range)?.days ?? 30
  const visibleCards = CARDS.filter((c) => !c.realOnly || !USE_MOCK)

  // Real mode: daily signups from the API (last 30 days).
  const signups = useMemo(() => {
    const list = (stats?.signupsByDay || []).slice(-days)
    return list.map((r) => ({ label: r.date.slice(5), value: r.count }))
  }, [stats, days])

  const points = RANGES.find((r) => r.key === range)?.points ?? 10
  const seriesByKey = useMemo(() => {
    const out = {}
    if (USE_MOCK) {
      CARDS.forEach(({ key }, i) => {
        out[key] = buildSeries(totals[key], points, i + 1)
      })
    } else {
      let run = (totals.users || 0) - signups.reduce((n, d) => n + d.value, 0)
      out.users = signups.map((d) => ({ label: d.label, value: (run += d.value) }))
    }
    return out
  }, [totals, points, signups])

  const distribution = useMemo(
    () =>
      [
        ...CARDS.filter((c) => !c.realOnly).map(({ key, label }) => ({
          label: label.replace('Total ', '').replace('Subscription ', ''),
          value: totals[key] ?? 0,
        })),
        ...(stats ? [{ label: 'Posts', value: stats.totals?.posts ?? 0 }] : []),
      ].filter((d) => d.value > 0),
    [totals, stats],
  )

  const planMix = useMemo(() => (stats?.subscribersByPlan || []).map((r) => ({ label: r.plan, value: r.count })), [stats])

  const activity = useMemo(() => {
    if (!USE_MOCK) return signups
    const users = seriesByKey.users || []
    const events = seriesByKey.events || []
    if (!users.length) return events
    return users.map((u, i) => ({ label: u.label, value: u.value + (events[i]?.value ?? 0) }))
  }, [seriesByKey, signups])

  const rangeLabel = RANGES.find((r) => r.key === range)?.label

  return (
    <div className="relative -m-6 p-6">
      {/* HD backdrop for the dashboard, deliberately faint so content stays readable. */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{ ...bgImage(BACKGROUNDS.dashboardBackdrop), opacity: BACKDROP_OPACITY.dashboard }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-void/70 via-void/80 to-void/90" />
      </div>

      <div className="relative z-10">
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="relative mb-6 overflow-hidden rounded-xl border border-zinc-800"
        >
          <div className="h-36 bg-cover bg-center sm:h-44" style={bgImage(BACKGROUNDS.dashboardHero)} />
          <div className="absolute inset-0 bg-gradient-to-r from-void/95 via-void/70 to-transparent" />
          <div className="absolute inset-0 flex flex-col justify-center gap-1 p-6">
            <span className="flex items-center gap-1.5 text-[11px] uppercase tracking-[0.18em] text-fuchsia-400">
              <Activity size={12} /> Live overview
            </span>
            <h1 className="text-2xl font-bold text-zinc-50 sm:text-3xl">Dashboard</h1>
            <p className="text-sm text-muted">Welcome back — here&apos;s tonight&apos;s overview.</p>
          </div>
        </motion.div>

        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-medium text-zinc-400">Key metrics</h2>
          <div className="inline-flex rounded-lg border border-zinc-800 bg-surface/70 p-1 backdrop-blur-sm">
            {RANGES.map((r) => (
              <button
                key={r.key}
                type="button"
                onClick={() => setRange(r.key)}
                className={cn(
                  'rounded-md px-3 py-1.5 text-xs font-medium transition-all duration-200',
                  range === r.key ? 'bg-club-gradient text-white shadow-glow' : 'text-zinc-400 hover:text-zinc-100',
                )}
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visibleCards.map(({ key, label, icon, accent, prefix }, i) => (
            <StatCard
              key={key}
              label={label}
              icon={icon}
              accent={accent}
              prefix={prefix}
              total={totals[key]}
              loading={loading}
              index={i}
              series={seriesByKey[key] || []}
            />
          ))}
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.15 }} className="lg:col-span-2">
            <Card className="bg-surface/70 backdrop-blur-sm hover:translate-y-0">
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>{USE_MOCK ? 'Activity trend' : 'New signups'}</CardTitle>
                  <p className="mt-0.5 text-xs text-muted">{USE_MOCK ? 'Users and events combined' : 'Verified members joining per day'}</p>
                </div>
                <span className="text-xs text-muted">{rangeLabel}</span>
              </CardHeader>
              <CardContent>
                {loading ? <Skeleton className="h-[190px] w-full" /> : <AreaChart data={activity} valueLabel="signups" />}
              </CardContent>
            </Card>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.22 }}>
            <Card className="h-full bg-surface/70 backdrop-blur-sm hover:translate-y-0">
              <CardHeader>
                <CardTitle>Content mix</CardTitle>
                <p className="mt-0.5 text-xs text-muted">Share of records</p>
              </CardHeader>
              <CardContent className="flex items-center justify-center">
                {loading ? <Skeleton className="h-[170px] w-full" /> : <DonutChart data={distribution} />}
              </CardContent>
            </Card>
          </motion.div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-[1.2fr_0.8fr]">
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.28 }}>
            <Card className="bg-surface/70 backdrop-blur-sm hover:translate-y-0">
              <CardHeader>
                <CardTitle>Records by type</CardTitle>
                <p className="mt-0.5 text-xs text-muted">Current totals across the platform</p>
              </CardHeader>
              <CardContent>
                {loading ? <Skeleton className="h-[190px] w-full" /> : <BarChart data={distribution} />}
              </CardContent>
            </Card>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.32 }}>
            <Card className="h-full bg-surface/70 backdrop-blur-sm hover:translate-y-0">
              <CardHeader>
                <CardTitle>Subscribers by plan</CardTitle>
                <p className="mt-0.5 text-xs text-muted">Active memberships</p>
              </CardHeader>
              <CardContent className="flex items-center justify-center py-3">
                {loading ? (
                  <Skeleton className="h-[170px] w-full" />
                ) : planMix.length ? (
                  <DonutChart data={planMix} />
                ) : (
                  <p className="py-10 text-sm text-muted">No active subscribers yet.</p>
                )}
              </CardContent>
            </Card>
          </motion.div>
        </div>

        {stats ? (
          <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-2">
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.36 }}>
              <Card className="bg-surface/70 backdrop-blur-sm hover:translate-y-0">
                <CardHeader>
                  <CardTitle>Recent payments</CardTitle>
                  <p className="mt-0.5 text-xs text-muted">Latest paid subscriptions</p>
                </CardHeader>
                <CardContent>
                  {stats.recentPayments?.length ? (
                    <ul className="divide-y divide-zinc-800/80">
                      {stats.recentPayments.map((p) => (
                        <li key={p.id || p._id} className="flex items-center justify-between py-2 text-sm">
                          <span className="text-zinc-200">
                            {p.user?.name || p.user?.phone || 'Member'} <span className="text-muted">· {p.planName}</span>
                          </span>
                          <span className="font-medium text-emerald-400">₹{p.amount}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="py-6 text-center text-sm text-muted">No payments yet.</p>
                  )}
                </CardContent>
              </Card>
            </motion.div>

            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.4 }}>
              <Card className="bg-surface/70 backdrop-blur-sm hover:translate-y-0">
                <CardHeader>
                  <CardTitle>Recent members</CardTitle>
                  <p className="mt-0.5 text-xs text-muted">Newest sign-ups</p>
                </CardHeader>
                <CardContent>
                  {stats.recentUsers?.length ? (
                    <ul className="divide-y divide-zinc-800/80">
                      {stats.recentUsers.map((u) => (
                        <li key={u.id || u._id} className="flex items-center justify-between gap-3 py-2 text-sm">
                          <span className="flex min-w-0 items-center gap-2">
                            <Avatar name={u.name} src={u.avatar} size="sm" />
                            <span className="truncate text-zinc-200">{u.name || 'Member'}</span>
                          </span>
                          <span className="shrink-0 text-xs text-muted">
                            {u.createdAt ? new Date(u.createdAt).toLocaleDateString('en-IN') : ''}
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="py-6 text-center text-sm text-muted">No members yet.</p>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          </div>
        ) : null}
      </div>
    </div>
  )
}

"use client"

import { useCallback, useEffect, useId, useState } from 'react'

import { useParams } from 'next/navigation'

import Grid from '@mui/material/Grid2'

import {
  Alert,
  Avatar,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Divider,
  LinearProgress,
  Stack,
  Typography
} from '@mui/material'

import { alpha, useTheme } from '@mui/material/styles'

import PermissionGuard from '@/hocs/PermissionClientGuard'

import { useApi } from '@/utils/api'

/* -------------------------------------------------------------------------- */
/*                               Formatters / config                          */
/* -------------------------------------------------------------------------- */

const num = v => Number(v || 0).toLocaleString('en-IN')

const inr = v => {
  const n = Number(v || 0)

  if (n >= 1e7) return `₹${Number((n / 1e7).toFixed(2))}Cr`
  if (n >= 1e5) return `₹${Number((n / 1e5).toFixed(1))}L`

  return `₹${Math.round(n).toLocaleString('en-IN')}`
}

const lakh = v => `₹${Number(Number(v).toFixed(1))}L`
const pct = v => `${Number(Number(v).toFixed(1))}%`

// good: whether an increase is good news (e.g. "Follow-ups Due" going up is not)
const LEAD_KPIS = [
  { id: 'newLeads', label: 'New Leads', icon: 'tabler-user-plus', color: 'primary' },
  { id: 'qualifiedLeads', label: 'Qualified Leads', icon: 'tabler-user-check', color: 'success' },
  { id: 'hotLeads', label: 'Hot Leads', icon: 'tabler-flame', color: 'error' },
  { id: 'followUpsDue', label: 'Follow-ups Due', icon: 'tabler-phone-call', color: 'warning', good: false },
  { id: 'meetingsToday', label: 'Meetings Today', icon: 'tabler-calendar-event', color: 'info' },
  { id: 'visits', label: 'Property/Space Visits', icon: 'tabler-map-pin', color: 'primary' },
  { id: 'proposalsSent', label: 'Proposals Sent', icon: 'tabler-file-text', color: 'info' },
  { id: 'applications', label: 'Applications', icon: 'tabler-clipboard-check', color: 'success' }
]

const MEMBER_KPIS = [
  { id: 'activeMembers', label: 'Active Members', icon: 'tabler-users-group', color: 'primary' },
  { id: 'newMemberships', label: 'New Memberships', icon: 'tabler-id-badge-2', color: 'success' },
  { id: 'expiringMemberships', label: 'Expiring (30 days)', icon: 'tabler-clock-exclamation', color: 'warning', good: false },
  { id: 'renewalsDue', label: 'Renewals Due', icon: 'tabler-refresh', color: 'info', good: false }
]

const BUSINESS_KPIS = [
  { id: 'pendingPayments', label: 'Pending Payments', icon: 'tabler-wallet', color: 'error', good: false, fmt: inr },
  { id: 'monthlyRevenue', label: 'Monthly Revenue', icon: 'tabler-currency-rupee', color: 'success', fmt: inr },
  { id: 'occupancy', label: 'Occupancy', icon: 'tabler-chart-pie', color: 'primary', fmt: pct, deltaUnit: 'pts' },
  { id: 'availableDesks', label: 'Available Desks', icon: 'tabler-armchair', color: 'info', good: false },
  { id: 'availablePrivateOffices', label: 'Available Private Offices', icon: 'tabler-door', color: 'warning', good: false }
]

const buildItems = (config, source = {}) =>
  config.map(c => ({
    ...c,
    value: (c.fmt || num)(source[c.id]?.value),
    delta: source[c.id]?.delta ?? null
  }))

/* -------------------------------------------------------------------------- */
/*                               Chart helpers                                */
/* -------------------------------------------------------------------------- */

const W = 560
const H = 240
const PAD = { l: 44, r: 16, t: 16, b: 28 }
const INNER_W = W - PAD.l - PAD.r
const INNER_H = H - PAD.t - PAD.b

const niceMax = v => {
  if (!v || v <= 0) return 1

  const p = Math.pow(10, Math.floor(Math.log10(v)))
  const n = v / p

  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p
}

const Axes = ({ max, labels, xAt, fmt }) => {
  const theme = useTheme()
  const ticks = 4

  return (
    <>
      {Array.from({ length: ticks + 1 }).map((_, i) => {
        const y = PAD.t + INNER_H * (1 - i / ticks)

        return (
          <g key={i}>
            <line
              x1={PAD.l}
              x2={W - PAD.r}
              y1={y}
              y2={y}
              stroke={theme.palette.divider}
              strokeDasharray={i ? '3 4' : '0'}
            />
            <text x={PAD.l - 8} y={y + 4} textAnchor='end' fontSize='11' fill={theme.palette.text.secondary}>
              {fmt((max / ticks) * i)}
            </text>
          </g>
        )
      })}
      {labels.map((l, i) => (
        <text key={`${l}-${i}`} x={xAt(i)} y={H - 8} textAnchor='middle' fontSize='11' fill={theme.palette.text.secondary}>
          {l}
        </text>
      ))}
    </>
  )
}

const LineChart = ({ labels, series, fmt = v => v, area = true }) => {
  const theme = useTheme()
  const uid = useId().replace(/:/g, '')
  const max = niceMax(Math.max(...series.flatMap(s => s.data), 0))
  const xAt = i => PAD.l + (INNER_W * i) / Math.max(labels.length - 1, 1)
  const yAt = v => PAD.t + INNER_H * (1 - v / max)

  return (
    <svg viewBox={`0 0 ${W} ${H}`} width='100%' role='img'>
      <defs>
        {series.map((s, si) => (
          <linearGradient key={si} id={`${uid}-${si}`} x1='0' y1='0' x2='0' y2='1'>
            <stop offset='0%' stopColor={s.color} stopOpacity='0.28' />
            <stop offset='100%' stopColor={s.color} stopOpacity='0' />
          </linearGradient>
        ))}
      </defs>
      <Axes max={max} labels={labels} xAt={xAt} fmt={fmt} />
      {series.map((s, si) => {
        const line = s.data.map((v, i) => `${i ? 'L' : 'M'}${xAt(i)},${yAt(v)}`).join(' ')
        const areaPath = `${line} L${xAt(s.data.length - 1)},${yAt(0)} L${xAt(0)},${yAt(0)} Z`

        return (
          <g key={s.name}>
            {area && !s.dashed && <path d={areaPath} fill={`url(#${uid}-${si})`} />}
            <path
              d={line}
              fill='none'
              stroke={s.color}
              strokeWidth='2.5'
              strokeLinecap='round'
              strokeLinejoin='round'
              strokeDasharray={s.dashed ? '6 5' : undefined}
            />
            {!s.dashed &&
              s.data.map((v, i) => (
                <circle
                  key={i}
                  cx={xAt(i)}
                  cy={yAt(v)}
                  r='4'
                  fill={theme.palette.background.paper}
                  stroke={s.color}
                  strokeWidth='2'
                >
                  <title>{`${s.name} · ${labels[i]}: ${fmt(v)}`}</title>
                </circle>
              ))}
          </g>
        )
      })}
    </svg>
  )
}

const BarChart = ({ labels, series, stacked = false, fmt = v => v }) => {
  const max = niceMax(
    stacked
      ? Math.max(...labels.map((_, i) => series.reduce((sum, s) => sum + s.data[i], 0)), 0)
      : Math.max(...series.flatMap(s => s.data), 0)
  )

  const band = INNER_W / labels.length
  const xAt = i => PAD.l + band * i + band / 2
  const groupW = band * 0.56
  const barW = stacked ? groupW : groupW / series.length

  return (
    <svg viewBox={`0 0 ${W} ${H}`} width='100%' role='img'>
      <Axes max={max} labels={labels} xAt={xAt} fmt={fmt} />
      {labels.map((l, i) => {
        let acc = 0

        return series.map((s, j) => {
          const v = s.data[i]
          const h = (INNER_H * v) / max
          const y = stacked ? PAD.t + INNER_H * (1 - (acc + v) / max) : PAD.t + INNER_H - h
          const x = xAt(i) - groupW / 2 + (stacked ? 0 : j * barW)

          if (stacked) acc += v

          return (
            <rect key={`${i}-${j}`} x={x} y={y} width={barW - (stacked ? 0 : 3)} height={h} rx='3' fill={s.color}>
              <title>{`${s.name} · ${l}: ${fmt(v)}`}</title>
            </rect>
          )
        })
      })}
    </svg>
  )
}

const Donut = ({ data, colors, centerValue, centerLabel }) => {
  const theme = useTheme()
  const r = 70
  const c = 2 * Math.PI * r
  const total = data.reduce((s, d) => s + d.value, 0)
  let offset = 0

  return (
    <svg viewBox='0 0 200 200' width='100%' style={{ maxWidth: 220 }} role='img'>
      <g transform='rotate(-90 100 100)'>
        {total > 0 &&
          data.map((d, i) => {
            const len = (d.value / total) * c

            const el = (
              <circle
                key={`${d.name}-${i}`}
                cx='100'
                cy='100'
                r={r}
                fill='none'
                stroke={colors[i % colors.length]}
                strokeWidth='24'
                strokeDasharray={`${Math.max(len - 3, 0)} ${c - Math.max(len - 3, 0)}`}
                strokeDashoffset={-offset}
              >
                <title>{`${d.name}: ${d.value}%`}</title>
              </circle>
            )

            offset += len

            return el
          })}
      </g>
      <text x='100' y='102' textAnchor='middle' fontSize='26' fontWeight='700' fill={theme.palette.text.primary}>
        {centerValue}
      </text>
      <text x='100' y='122' textAnchor='middle' fontSize='11' fill={theme.palette.text.secondary}>
        {centerLabel}
      </text>
    </svg>
  )
}

const Legend = ({ items }) => (
  <Stack direction='row' flexWrap='wrap' gap={3}>
    {items.map((i, idx) => (
      <Box key={`${i.name}-${idx}`} display='flex' alignItems='center' gap={1.5}>
        <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: i.color }} />
        <Typography variant='body2' color='text.secondary'>
          {i.name}
        </Typography>
      </Box>
    ))}
  </Stack>
)

/* -------------------------------------------------------------------------- */
/*                               UI building blocks                           */
/* -------------------------------------------------------------------------- */

const Panel = ({ title, subtitle, action, children }) => (
  <Card sx={{ height: '100%', borderRadius: 3, boxShadow: '0 2px 8px rgba(0,0,0,0.05)' }}>
    <CardContent sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <Box display='flex' justifyContent='space-between' alignItems='flex-start' gap={2} mb={4}>
        <Box>
          <Typography variant='h6'>{title}</Typography>
          {subtitle && (
            <Typography variant='body2' color='text.secondary'>
              {subtitle}
            </Typography>
          )}
        </Box>
        {action}
      </Box>
      <Box flexGrow={1}>{children}</Box>
    </CardContent>
  </Card>
)

const EmptyState = ({ text = 'No data yet' }) => (
  <Box py={8} textAlign='center'>
    <Typography variant='body2' color='text.secondary'>
      {text}
    </Typography>
  </Box>
)

const KpiCard = ({ label, value, icon, color, delta, good = true, deltaUnit = '%' }) => {
  const theme = useTheme()
  const hasDelta = delta !== null && delta !== undefined
  const up = hasDelta && delta >= 0
  const positive = up === good
  const tone = positive ? theme.palette.success.main : theme.palette.error.main

  return (
    <Card sx={{ borderRadius: 3, boxShadow: '0 2px 8px rgba(0,0,0,0.05)' }}>
      <CardContent sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
        <Box display='flex' justifyContent='space-between' alignItems='center'>
          <Typography variant='body2' color='text.secondary' fontWeight={500}>
            {label}
          </Typography>
          <Avatar
            variant='rounded'
            sx={{
              width: 36,
              height: 36,
              bgcolor: alpha(theme.palette[color].main, 0.14),
              color: theme.palette[color].main
            }}
          >
            <i className={icon} style={{ fontSize: 20 }} />
          </Avatar>
        </Box>
        <Typography variant='h4' fontWeight={700}>
          {value}
        </Typography>
        <Box display='flex' alignItems='center' gap={1} sx={{ color: hasDelta ? tone : 'text.disabled', minHeight: 20 }}>
          {hasDelta ? (
            <>
              <i className={up ? 'tabler-trending-up' : 'tabler-trending-down'} style={{ fontSize: 16 }} />
              <Typography variant='caption' sx={{ color: 'inherit', fontWeight: 600 }}>
                {up ? '+' : ''}
                {delta}
                {deltaUnit === 'pts' ? ' pts' : '%'}
              </Typography>
              <Typography variant='caption' color='text.secondary'>
                vs last month
              </Typography>
            </>
          ) : (
            <Typography variant='caption' color='text.secondary'>
              Current
            </Typography>
          )}
        </Box>
      </CardContent>
    </Card>
  )
}

const KpiSection = ({ title, items, columns }) => (
  <Box>
    <Typography variant='h6' mb={3}>
      {title}
    </Typography>
    <Box
      sx={{
        display: 'grid',
        gap: 4,
        gridTemplateColumns: { xs: 'repeat(1, 1fr)', sm: 'repeat(2, 1fr)', md: `repeat(${columns}, 1fr)` }
      }}
    >
      {items.map(({ id, ...rest }) => (
        <KpiCard key={id} {...rest} />
      ))}
    </Box>
  </Box>
)

/* -------------------------------------------------------------------------- */
/*                                   Page                                     */
/* -------------------------------------------------------------------------- */

const CrmDashboard = () => {
  const { doGet, token } = useApi()
  const { lang: locale } = useParams()
  const theme = useTheme()
  const { primary, success, warning, error, info } = theme.palette

  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')

  const fetchDashboard = useCallback(async () => {
    if (!token) {
      setLoading(false)

      return
    }

    setLoading(true)
    setLoadError('')

    try {
      const response = await doGet('company/dashboard/get/data')
      const result = response?.data ?? response
      const payload = result?.data ?? result

      setData(payload && typeof payload === 'object' ? payload : null)
    } catch (err) {
      console.error('Failed to fetch dashboard data:', err)
      setLoadError(err?.message || 'Failed to load dashboard. Please try again.')
    } finally {
      setLoading(false)
    }
  }, [token])

  useEffect(() => {
    fetchDashboard()
  }, [fetchDashboard])

  const sourceColors = [primary.main, info.main, success.main, warning.main, error.main, theme.palette.secondary.main]

  const months = data?.period?.months || []
  const revenueLakh = (data?.revenueTrend || []).map(v => v / 1e5)
  const revenueDelta = data?.kpis?.business?.monthlyRevenue?.delta
  const conversionNow = data?.conversionTrend?.[data.conversionTrend.length - 1]

  const hasSeries = arr => Array.isArray(arr) && arr.some(v => v > 0)
  const funnel = data?.funnel || []
  const funnelBase = funnel[0]?.value || 0

  return (
    <PermissionGuard locale={locale} element={'isCompany'}>
      <Stack spacing={6}>
        {/* Header */}
        <Box display='flex' justifyContent='space-between' alignItems='center' flexWrap='wrap' gap={3}>
          <Box>
            <Typography variant='h4'>CRM Dashboard</Typography>
            <Typography color='text.secondary'>Leads, memberships, revenue and space across all locations</Typography>
          </Box>
          <Stack direction='row' gap={2} alignItems='center'>
            <Chip icon={<i className='tabler-map-pin' />} label='All locations' variant='outlined' />
            <Chip icon={<i className='tabler-calendar' />} label={data?.period?.label || '—'} variant='outlined' />
            <Button size='small' onClick={fetchDashboard} disabled={loading} startIcon={<i className='tabler-refresh' />}>
              Refresh
            </Button>
          </Stack>
        </Box>

        {loadError && (
          <Alert
            severity='error'
            action={
              <Button color='inherit' size='small' onClick={fetchDashboard}>
                Retry
              </Button>
            }
          >
            {loadError}
          </Alert>
        )}

        {loading && !data && (
          <Box display='flex' justifyContent='center' py={20}>
            <CircularProgress />
          </Box>
        )}

        {data && (
          <>
            {/* KPIs */}
            <KpiSection title='Leads' items={buildItems(LEAD_KPIS, data.kpis?.leads)} columns={4} />
            <KpiSection title='Memberships' items={buildItems(MEMBER_KPIS, data.kpis?.members)} columns={4} />
            <KpiSection title='Revenue and space' items={buildItems(BUSINESS_KPIS, data.kpis?.business)} columns={5} />

            {/* Graphs */}
            <Typography variant='h6' sx={{ mb: -2 }}>
              Graphs
            </Typography>

            <Grid container spacing={6}>
              {/* Revenue trend + Sales funnel */}
              <Grid size={{ xs: 12, md: 8 }}>
                <Panel
                  title='Revenue trend'
                  subtitle='Monthly collections (₹ lakh)'
                  action={
                    revenueDelta !== null && revenueDelta !== undefined ? (
                      <Chip
                        label={`${revenueDelta >= 0 ? '+' : ''}${revenueDelta}% vs last month`}
                        color={revenueDelta >= 0 ? 'success' : 'error'}
                        size='small'
                        variant='tonal'
                      />
                    ) : null
                  }
                >
                  {hasSeries(revenueLakh) ? (
                    <LineChart
                      labels={months}
                      fmt={lakh}
                      series={[{ name: 'Revenue', color: primary.main, data: revenueLakh }]}
                    />
                  ) : (
                    <EmptyState text='No payments recorded in the last 6 months' />
                  )}
                </Panel>
              </Grid>

              <Grid size={{ xs: 12, md: 4 }}>
                <Panel title='Sales funnel' subtitle='Lead to member, last 6 months'>
                  {funnelBase > 0 ? (
                    <Stack spacing={1.5} alignItems='center'>
                      {funnel.map((f, i) => {
                        const width = Math.min(Math.max((f.value / funnelBase) * 100, 24), 100)
                        const prevVal = i ? funnel[i - 1].value : 0
                        const prev = i && prevVal ? Math.round((f.value / prevVal) * 100) : null

                        return (
                          <Box key={f.stage} width='100%' display='flex' flexDirection='column' alignItems='center'>
                            <Box
                              sx={{
                                width: `${width}%`,
                                minWidth: 120,
                                py: 1.5,
                                px: 3,
                                borderRadius: 2,
                                bgcolor: alpha(primary.main, 1 - i * 0.13),
                                color: primary.contrastText,
                                display: 'flex',
                                justifyContent: 'space-between'
                              }}
                            >
                              <Typography variant='body2' sx={{ color: 'inherit' }}>
                                {f.stage}
                              </Typography>
                              <Typography variant='body2' fontWeight={700} sx={{ color: 'inherit' }}>
                                {num(f.value)}
                              </Typography>
                            </Box>
                            {prev !== null && (
                              <Typography variant='caption' color='text.secondary' mt={0.5}>
                                {prev}% moved on
                              </Typography>
                            )}
                          </Box>
                        )
                      })}
                    </Stack>
                  ) : (
                    <EmptyState text='No leads yet' />
                  )}
                </Panel>
              </Grid>

              {/* Lead source + conversion */}
              <Grid size={{ xs: 12, md: 4 }}>
                <Panel title='Lead source analysis' subtitle='Share of leads by channel, last 6 months'>
                  {data.leadSources?.length ? (
                    <Box display='flex' flexDirection='column' alignItems='center' gap={4}>
                      <Donut
                        data={data.leadSources}
                        colors={sourceColors}
                        centerValue={num(data.totalSourceLeads)}
                        centerLabel='leads'
                      />
                      <Legend
                        items={data.leadSources.map((s, i) => ({
                          name: `${s.name} ${s.value}%`,
                          color: sourceColors[i % sourceColors.length]
                        }))}
                      />
                    </Box>
                  ) : (
                    <EmptyState text='No leads yet' />
                  )}
                </Panel>
              </Grid>

              <Grid size={{ xs: 12, md: 8 }}>
                <Panel
                  title='Lead conversion'
                  subtitle='Leads converted vs leads created each month'
                  action={
                    conversionNow !== undefined ? (
                      <Chip label={`${conversionNow}% this month`} color='primary' size='small' variant='tonal' />
                    ) : null
                  }
                >
                  {hasSeries(data.conversionTrend) ? (
                    <LineChart
                      labels={months}
                      fmt={pct}
                      series={[{ name: 'Conversion', color: success.main, data: data.conversionTrend }]}
                    />
                  ) : (
                    <EmptyState text='No conversions yet' />
                  )}
                </Panel>
              </Grid>

              {/* Occupancy, membership, renewal */}
              <Grid size={{ xs: 12, md: 4 }}>
                <Panel title='Occupancy trend' subtitle='Share of spaces under an active contract'>
                  {hasSeries(data.occupancyTrend) ? (
                    <LineChart
                      labels={months}
                      fmt={v => `${Math.round(v)}%`}
                      series={[{ name: 'Occupancy', color: info.main, data: data.occupancyTrend }]}
                    />
                  ) : (
                    <EmptyState />
                  )}
                </Panel>
              </Grid>

              <Grid size={{ xs: 12, md: 4 }}>
                <Panel title='Membership trend' subtitle='Active members at month end'>
                  {hasSeries(data.membershipTrend) ? (
                    <LineChart
                      labels={months}
                      fmt={v => Math.round(v)}
                      series={[{ name: 'Active members', color: primary.main, data: data.membershipTrend }]}
                    />
                  ) : (
                    <EmptyState />
                  )}
                </Panel>
              </Grid>

              <Grid size={{ xs: 12, md: 4 }}>
                <Panel title='Renewal trend' subtitle='Memberships renewed vs lapsed'>
                  {hasSeries(data.renewalTrend?.renewed) || hasSeries(data.renewalTrend?.lapsed) ? (
                    <>
                      <BarChart
                        labels={months}
                        stacked
                        fmt={v => Math.round(v)}
                        series={[
                          { name: 'Renewed', color: success.main, data: data.renewalTrend.renewed },
                          { name: 'Lapsed', color: error.main, data: data.renewalTrend.lapsed }
                        ]}
                      />
                      <Legend
                        items={[
                          { name: 'Renewed', color: success.main },
                          { name: 'Lapsed', color: error.main }
                        ]}
                      />
                    </>
                  ) : (
                    <EmptyState />
                  )}
                </Panel>
              </Grid>

              {/* Salesperson + Location */}
              <Grid size={{ xs: 12, md: 6 }}>
                <Panel title='Salesperson performance' subtitle='Leads converted this month vs leads assigned'>
                  {data.salespeople?.length ? (
                    <Stack spacing={4} divider={<Divider flexItem />}>
                      {data.salespeople.map((p, idx) => {
                        const progress = p.leads ? Math.round((p.closed / p.leads) * 100) : 0
                        const tone = progress >= 50 ? 'success' : progress >= 25 ? 'primary' : 'warning'

                        return (
                          <Box key={`${p.name}-${idx}`} display='flex' alignItems='center' gap={3}>
                            <Avatar
                              sx={{ bgcolor: alpha(theme.palette[tone].main, 0.14), color: theme.palette[tone].main }}
                            >
                              {p.name
                                .split(' ')
                                .map(n => n[0])
                                .slice(0, 2)
                                .join('')}
                            </Avatar>
                            <Box flexGrow={1}>
                              <Box display='flex' justifyContent='space-between' mb={1}>
                                <Typography fontWeight={600}>{p.name}</Typography>
                                <Typography variant='body2' color='text.secondary'>
                                  {p.closed}/{p.leads} converted · {progress}%
                                </Typography>
                              </Box>
                              <LinearProgress
                                variant='determinate'
                                value={Math.min(progress, 100)}
                                color={tone}
                                sx={{ height: 8, borderRadius: 4 }}
                              />
                            </Box>
                          </Box>
                        )
                      })}
                    </Stack>
                  ) : (
                    <EmptyState text='No assigned leads this month' />
                  )}
                </Panel>
              </Grid>

              <Grid size={{ xs: 12, md: 6 }}>
                <Panel title='Location-wise performance' subtitle='Leads and conversion by centre, last 6 months'>
                  {data.locations?.length ? (
                    <Stack spacing={4} divider={<Divider flexItem />}>
                      {data.locations.map((l, idx) => (
                        <Box key={`${l.name}-${idx}`}>
                          <Box display='flex' justifyContent='space-between' alignItems='center' mb={1.5}>
                            <Typography fontWeight={600}>{l.name}</Typography>
                            <Typography fontWeight={700}>{num(l.leads)} leads</Typography>
                          </Box>
                          <Box display='flex' alignItems='center' gap={3}>
                            <LinearProgress
                              variant='determinate'
                              value={Math.min(l.conversion, 100)}
                              color={l.conversion >= 20 ? 'success' : 'warning'}
                              sx={{ flexGrow: 1, height: 8, borderRadius: 4 }}
                            />
                            <Typography variant='body2' color='text.secondary' sx={{ minWidth: 150, textAlign: 'right' }}>
                              {l.conversion}% converted · {l.converted} won
                            </Typography>
                          </Box>
                        </Box>
                      ))}
                    </Stack>
                  ) : (
                    <EmptyState text='No branch data on leads yet' />
                  )}
                </Panel>
              </Grid>
            </Grid>
          </>
        )}
      </Stack>
    </PermissionGuard>
  )
}

export default CrmDashboard

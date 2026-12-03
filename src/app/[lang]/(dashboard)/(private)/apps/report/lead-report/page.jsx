'use client'

import { useMemo, useState } from 'react'

import {
  Box, Card, CardContent, Typography, Grid, TextField, MenuItem, Button,
  Table, TableHead, TableBody, TableRow, TableCell, TableContainer,
  TablePagination, Chip, LinearProgress, Stack, InputAdornment, Paper
} from '@mui/material'

import SearchIcon from '@mui/icons-material/Search'
import DownloadIcon from '@mui/icons-material/Download'
import RestartAltIcon from '@mui/icons-material/RestartAlt'

// ---------- Static data (replace with API response) ----------
const leadsData = [
  { id: 1, name: 'Amit Sharma', phone: '9876543210', email: 'amit@example.com', source: 'Website', status: 'New', assignedTo: 'Rahul', interestedIn: 'Private Cabin', createdAt: '2026-11-01', followUp: '2026-12-05' },
  { id: 2, name: 'Neha Verma', phone: '9812345678', email: 'neha@example.com', source: 'Instagram', status: 'Contacted', assignedTo: 'Priya', interestedIn: 'Hot Desk', createdAt: '2026-11-04', followUp: '2026-12-06' },
  { id: 3, name: 'Karan Singh', phone: '9898989898', email: 'karan@example.com', source: 'Referral', status: 'Qualified', assignedTo: 'Rahul', interestedIn: 'Dedicated Desk', createdAt: '2026-11-08', followUp: '2026-12-08' },
  { id: 4, name: 'Pooja Gupta', phone: '9123456780', email: 'pooja@example.com', source: 'Walk-in', status: 'Converted', assignedTo: 'Priya', interestedIn: 'Meeting Room', createdAt: '2026-11-10', followUp: '-' },
  { id: 5, name: 'Rohit Yadav', phone: '9345678901', email: 'rohit@example.com', source: 'Website', status: 'Lost', assignedTo: 'Amit', interestedIn: 'Private Cabin', createdAt: '2026-11-12', followUp: '-' },
  { id: 6, name: 'Sneha Joshi', phone: '9456789012', email: 'sneha@example.com', source: 'Google Ads', status: 'Contacted', assignedTo: 'Amit', interestedIn: 'Hot Desk', createdAt: '2026-11-15', followUp: '2026-12-04' },
  { id: 7, name: 'Vikas Mehta', phone: '9567890123', email: 'vikas@example.com', source: 'Instagram', status: 'Converted', assignedTo: 'Rahul', interestedIn: 'Dedicated Desk', createdAt: '2026-11-18', followUp: '-' },
  { id: 8, name: 'Anjali Rao', phone: '9678901234', email: 'anjali@example.com', source: 'Referral', status: 'New', assignedTo: 'Priya', interestedIn: 'Private Cabin', createdAt: '2026-11-22', followUp: '2026-12-07' },
  { id: 9, name: 'Deepak Kumar', phone: '9789012345', email: 'deepak@example.com', source: 'Website', status: 'Qualified', assignedTo: 'Amit', interestedIn: 'Meeting Room', createdAt: '2026-11-25', followUp: '2026-12-09' },
  { id: 10, name: 'Ritu Saxena', phone: '9890123456', email: 'ritu@example.com', source: 'Walk-in', status: 'New', assignedTo: 'Rahul', interestedIn: 'Hot Desk', createdAt: '2026-11-28', followUp: '2026-12-10' }
]

const STATUSES = ['New', 'Contacted', 'Qualified', 'Converted', 'Lost']

const STATUS_COLORS = {
  New: 'info',
  Contacted: 'warning',
  Qualified: 'secondary',
  Converted: 'success',
  Lost: 'error'
}

const initialFilters = { search: '', status: '', source: '', assignedTo: '', from: '', to: '' }

const SummaryCard = ({ title, value, subtitle, color = 'primary.main' }) => (
  <Card variant='outlined' sx={{ height: '100%' }}>
    <CardContent>
      <Typography variant='body2' color='text.secondary'>{title}</Typography>
      <Typography variant='h4' sx={{ fontWeight: 700, color, my: 0.5 }}>{value}</Typography>
      {subtitle && <Typography variant='caption' color='text.secondary'>{subtitle}</Typography>}
    </CardContent>
  </Card>
)

const BreakdownCard = ({ title, rows, total }) => (
  <Card variant='outlined' sx={{ height: '100%' }}>
    <CardContent>
      <Typography variant='h6' sx={{ mb: 2 }}>{title}</Typography>
      <Stack spacing={2}>
        {rows.length === 0 && <Typography color='text.secondary'>No data</Typography>}
        {rows.map(([label, count]) => (
          <Box key={label}>
            <Stack direction='row' justifyContent='space-between' sx={{ mb: 0.5 }}>
              <Typography variant='body2'>{label}</Typography>
              <Typography variant='body2' sx={{ fontWeight: 600 }}>
                {count} ({total ? Math.round((count / total) * 100) : 0}%)
              </Typography>
            </Stack>
            <LinearProgress
              variant='determinate'
              value={total ? (count / total) * 100 : 0}
              sx={{ height: 8, borderRadius: 4 }}
            />
          </Box>
        ))}
      </Stack>
    </CardContent>
  </Card>
)

const countBy = (arr, key) => {

  const map = {}

  arr.forEach(item => { map[item[key]] = (map[item[key]] || 0) + 1 })

  return Object.entries(map).sort((a, b) => b[1] - a[1])
}

const LeadReportPage = () => {
  // To use an API: fetch in useEffect and setLeads(response.data)
  const [leads] = useState(leadsData)
  const [filters, setFilters] = useState(initialFilters)
  const [page, setPage] = useState(0)
  const [rowsPerPage, setRowsPerPage] = useState(5)

  const sources = useMemo(() => [...new Set(leads.map(l => l.source))], [leads])
  const agents = useMemo(() => [...new Set(leads.map(l => l.assignedTo))], [leads])

  const handleChange = e => {
    setFilters(prev => ({ ...prev, [e.target.name]: e.target.value }))
    setPage(0)
  }

  const filtered = useMemo(() => {
    const q = filters.search.trim().toLowerCase()

    return leads.filter(l => {
      if (q && ![l.name, l.phone, l.email].some(v => v.toLowerCase().includes(q))) return false
      if (filters.status && l.status !== filters.status) return false
      if (filters.source && l.source !== filters.source) return false
      if (filters.assignedTo && l.assignedTo !== filters.assignedTo) return false
      if (filters.from && l.createdAt < filters.from) return false
      if (filters.to && l.createdAt > filters.to) return false

      return true
    })
  }, [leads, filters])

  const total = filtered.length
  const converted = filtered.filter(l => l.status === 'Converted').length
  const lost = filtered.filter(l => l.status === 'Lost').length
  const open = total - converted - lost
  const conversionRate = total ? ((converted / total) * 100).toFixed(1) : '0.0'

  const statusRows = STATUSES.map(s => [s, filtered.filter(l => l.status === s).length])
  const sourceRows = countBy(filtered, 'source')
  const agentRows = countBy(filtered, 'assignedTo')

  const exportCSV = () => {
    const headers = ['ID', 'Name', 'Phone', 'Email', 'Source', 'Status', 'Assigned To', 'Interested In', 'Created At', 'Follow Up']

    const lines = filtered.map(l =>
      [l.id, l.name, l.phone, l.email, l.source, l.status, l.assignedTo, l.interestedIn, l.createdAt, l.followUp]
        .map(v => `"${String(v).replace(/"/g, '""')}"`)
        .join(',')
    )

    const blob = new Blob([[headers.join(','), ...lines].join('\n')], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')

    a.href = url
    a.download = 'lead-report.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <Box sx={{ p: { xs: 2, md: 4 } }}>
      {/* Header */}
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        justifyContent='space-between'
        alignItems={{ xs: 'flex-start', sm: 'center' }}
        spacing={2}
        sx={{ mb: 3 }}
      >
        <Box>
          <Typography variant='h5' sx={{ fontWeight: 700 }}>Lead Report</Typography>
          <Typography variant='body2' color='text.secondary'>
            Track lead sources, status and conversion performance
          </Typography>
        </Box>
        <Button variant='contained' startIcon={<DownloadIcon />} onClick={exportCSV} disabled={!total}>
          Export CSV
        </Button>
      </Stack>

      {/* Filters */}
      <Card variant='outlined' sx={{ mb: 3 }}>
        <CardContent>
          <Grid container spacing={2}>
            <Grid item xs={12} md={4}>
              <TextField
                fullWidth size='small' name='search' label='Search name / phone / email'
                value={filters.search} onChange={handleChange}
                InputProps={{ startAdornment: (<InputAdornment position='start'><SearchIcon fontSize='small' /></InputAdornment>) }}
              />
            </Grid>
            <Grid item xs={6} md={2}>
              <TextField select fullWidth size='small' name='status' label='Status' value={filters.status} onChange={handleChange}>
                <MenuItem value=''>All</MenuItem>
                {STATUSES.map(s => <MenuItem key={s} value={s}>{s}</MenuItem>)}
              </TextField>
            </Grid>
            <Grid item xs={6} md={2}>
              <TextField select fullWidth size='small' name='source' label='Source' value={filters.source} onChange={handleChange}>
                <MenuItem value=''>All</MenuItem>
                {sources.map(s => <MenuItem key={s} value={s}>{s}</MenuItem>)}
              </TextField>
            </Grid>
            <Grid item xs={12} md={2}>
              <TextField select fullWidth size='small' name='assignedTo' label='Assigned To' value={filters.assignedTo} onChange={handleChange}>
                <MenuItem value=''>All</MenuItem>
                {agents.map(a => <MenuItem key={a} value={a}>{a}</MenuItem>)}
              </TextField>
            </Grid>
            <Grid item xs={12} md={2}>
              <Button fullWidth variant='outlined' startIcon={<RestartAltIcon />}
                onClick={() => { setFilters(initialFilters); setPage(0) }}>
                Reset
              </Button>
            </Grid>
            <Grid item xs={6} md={3}>
              <TextField fullWidth size='small' type='date' name='from' label='From' value={filters.from}
                onChange={handleChange} InputLabelProps={{ shrink: true }} />
            </Grid>
            <Grid item xs={6} md={3}>
              <TextField fullWidth size='small' type='date' name='to' label='To' value={filters.to}
                onChange={handleChange} InputLabelProps={{ shrink: true }} />
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      {/* Summary cards */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={6} md={3}><SummaryCard title='Total Leads' value={total} subtitle='Based on current filters' /></Grid>
        <Grid item xs={6} md={3}><SummaryCard title='Open Leads' value={open} color='warning.main' subtitle='In pipeline' /></Grid>
        <Grid item xs={6} md={3}><SummaryCard title='Converted' value={converted} color='success.main' subtitle={`Lost: ${lost}`} /></Grid>
        <Grid item xs={6} md={3}><SummaryCard title='Conversion Rate' value={`${conversionRate}%`} color='secondary.main' subtitle='Converted / Total' /></Grid>
      </Grid>

      {/* Breakdowns */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={12} md={4}><BreakdownCard title='By Status' rows={statusRows} total={total} /></Grid>
        <Grid item xs={12} md={4}><BreakdownCard title='By Source' rows={sourceRows} total={total} /></Grid>
        <Grid item xs={12} md={4}><BreakdownCard title='By Assigned Agent' rows={agentRows} total={total} /></Grid>
      </Grid>

      {/* Table */}
      <Paper variant='outlined'>
        <TableContainer>
          <Table size='small'>
            <TableHead>
              <TableRow>
                {['#', 'Name', 'Contact', 'Source', 'Interested In', 'Assigned To', 'Status', 'Created', 'Follow Up'].map(h => (
                  <TableCell key={h} sx={{ fontWeight: 700 }}>{h}</TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {filtered.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage).map((l, i) => (
                <TableRow key={l.id} hover>
                  <TableCell>{page * rowsPerPage + i + 1}</TableCell>
                  <TableCell>{l.name}</TableCell>
                  <TableCell>
                    <Typography variant='body2'>{l.phone}</Typography>
                    <Typography variant='caption' color='text.secondary'>{l.email}</Typography>
                  </TableCell>
                  <TableCell>{l.source}</TableCell>
                  <TableCell>{l.interestedIn}</TableCell>
                  <TableCell>{l.assignedTo}</TableCell>
                  <TableCell>
                    <Chip size='small' label={l.status} color={STATUS_COLORS[l.status]} variant='tonal' />
                  </TableCell>
                  <TableCell>{l.createdAt}</TableCell>
                  <TableCell>{l.followUp}</TableCell>
                </TableRow>
              ))}
              {filtered.length === 0 && (
                <TableRow>
                  <TableCell colSpan={9} align='center' sx={{ py: 5 }}>
                    <Typography color='text.secondary'>No leads found</Typography>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
        <TablePagination
          component='div'
          count={filtered.length}
          page={page}
          onPageChange={(_, p) => setPage(p)}
          rowsPerPage={rowsPerPage}
          onRowsPerPageChange={e => { setRowsPerPage(parseInt(e.target.value, 10)); setPage(0) }}
          rowsPerPageOptions={[5, 10, 25]}
        />
      </Paper>
    </Box>
  )
}

export default LeadReportPage

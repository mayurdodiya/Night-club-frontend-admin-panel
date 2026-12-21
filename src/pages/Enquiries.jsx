import { useState } from 'react'
import { DataTable } from '@/components/shared/DataTable'
import { Pagination } from '@/components/shared/Pagination'
import { toast } from '@/components/ui/toaster'
import { enquiryApi } from '@/api/adminApi'
import { usePagedList } from '@/hooks/usePagedList'

const STATUSES = ['new', 'contacted', 'confirmed', 'cancelled']

export default function Enquiries() {
  const [page, setPage] = useState(1)
  const [status, setStatus] = useState('')
  const limit = 10
  const { rows, total, loading, refetch } = usePagedList((p, l) => enquiryApi.list(p, l, status), page, limit, [status])

  async function changeStatus(row, next) {
    try {
      await enquiryApi.setStatus(row.id || row._id, next)
      toast.success('Status updated')
      refetch()
    } catch {
      /* toast shown by api client */
    }
  }

  const columns = [
    {
      key: 'name',
      header: 'Guest',
      render: (r) => (
        <div>
          <p className="font-medium text-zinc-100">{r.name}</p>
          <p className="text-xs text-muted">{r.contact || '—'}</p>
        </div>
      ),
    },
    { key: 'venueName', header: 'Venue', render: (r) => r.venueName || '—' },
    { key: 'offerType', header: 'Type', render: (r) => r.offerType || '—' },
    { key: 'guests', header: 'Guests', render: (r) => r.guests ?? '—' },
    { key: 'date', header: 'Date', render: (r) => r.date || '—' },
    { key: 'requirements', header: 'Requirements', render: (r) => <span className="line-clamp-2 max-w-xs text-sm text-zinc-300">{r.requirements || '—'}</span> },
    { key: 'user', header: 'User', render: (r) => (r.user && typeof r.user === 'object' ? r.user.name || r.user.phone : r.user ? String(r.user).slice(-6) : 'Guest') },
    {
      key: 'status',
      header: 'Status',
      render: (r) => (
        <select
          aria-label="Enquiry status"
          value={r.status}
          onChange={(e) => changeStatus(r, e.target.value)}
          className="h-8 rounded-md border border-zinc-700 bg-surface px-2 text-xs capitalize text-zinc-100 focus:outline-none focus:ring-2 focus:ring-fuchsia-600"
        >
          {STATUSES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      ),
    },
  ]

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="mb-1 text-xs font-medium uppercase tracking-[0.18em] text-fuchsia-400">Bookings</p>
          <h1 className="text-2xl font-bold text-zinc-100">Enquiries</h1>
        </div>
        <select
          aria-label="Filter by status"
          value={status}
          onChange={(e) => { setStatus(e.target.value); setPage(1) }}
          className="h-10 rounded-md border border-zinc-700 bg-surface px-2 text-sm capitalize text-zinc-100 focus:outline-none focus:ring-2 focus:ring-fuchsia-600"
        >
          <option value="">All statuses</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>
      <div className="rounded-lg border border-zinc-800 bg-surface">
        <DataTable columns={columns} rows={rows} loading={loading} emptyMessage="No enquiries yet." />
        <Pagination page={page} limit={limit} total={total} onPageChange={setPage} />
      </div>
    </div>
  )
}

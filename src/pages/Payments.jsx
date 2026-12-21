import { useState } from 'react'
import { DataTable } from '@/components/shared/DataTable'
import { Pagination } from '@/components/shared/Pagination'
import { Badge } from '@/components/ui/badge'
import { paymentApi } from '@/api/adminApi'
import { usePagedList } from '@/hooks/usePagedList'

const VARIANT = { paid: 'success', created: 'warning', pending: 'warning', failed: 'danger' }

export default function Payments() {
  const [page, setPage] = useState(1)
  const limit = 10
  const { rows, total, loading } = usePagedList(paymentApi.list, page, limit)

  const columns = [
    {
      key: 'user',
      header: 'User',
      render: (r) => (
        <div>
          <p className="font-medium text-zinc-100">{r.user?.name || 'Unknown user'}</p>
          <p className="text-xs text-muted">{r.user ? `${r.user.countryCode || ''} ${r.user.phone || ''}`.trim() : ''}</p>
        </div>
      ),
    },
    { key: 'planName', header: 'Plan', render: (r) => r.planName || '—' },
    { key: 'amount', header: 'Amount', render: (r) => <span className="font-medium text-zinc-100">₹{Number(r.amount || 0).toLocaleString('en-IN')}</span> },
    { key: 'status', header: 'Status', render: (r) => <Badge variant={VARIANT[r.status] || 'default'} className="capitalize">{r.status}</Badge> },
    { key: 'provider', header: 'Provider', render: (r) => r.provider || '—' },
    { key: 'createdAt', header: 'Date', render: (r) => (r.paidAt || r.createdAt ? new Date(r.paidAt || r.createdAt).toLocaleString('en-IN') : '—') },
  ]

  return (
    <div>
      <div className="mb-6">
        <p className="mb-1 text-xs font-medium uppercase tracking-[0.18em] text-fuchsia-400">Revenue</p>
        <h1 className="text-2xl font-bold text-zinc-100">Payments</h1>
      </div>
      <div className="rounded-lg border border-zinc-800 bg-surface">
        <DataTable columns={columns} rows={rows} loading={loading} emptyMessage="No payments yet." />
        <Pagination page={page} limit={limit} total={total} onPageChange={setPage} />
      </div>
    </div>
  )
}

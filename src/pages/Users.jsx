import { useState } from 'react'
import { useEffect } from 'react'
import { CalendarDays, Disc3, Eye, ListMusic, Mail, Phone, ShieldCheck, Trash2, Ban, CheckCircle2, Users as UsersIcon } from 'lucide-react'
import { DataTable } from '@/components/shared/DataTable'
import { Pagination } from '@/components/shared/Pagination'
import { Avatar } from '@/components/shared/Avatar'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { SearchInput } from '@/components/shared/SearchInput'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { useUsers } from '@/hooks/useUsers'
import { userApi } from '@/api/userApi'

const uid = (u) => u.id || u._id
const fmtDate = (d) => (d ? new Date(d).toLocaleDateString('en-IN') : '—')

function StatusPill({ status }) {
  const blocked = status === 'blocked'
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${blocked ? 'border-red-400/20 bg-red-400/10 text-red-300' : 'border-emerald-400/20 bg-emerald-400/10 text-emerald-300'}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${blocked ? 'bg-red-400' : 'bg-emerald-400'}`} /> {blocked ? 'Blocked' : 'Active'}
    </span>
  )
}

function ActionButtons({ user, onView, onToggle, onDelete }) {
  const blocked = user.status === 'blocked'
  const base = 'inline-flex h-8 w-8 items-center justify-center rounded-md border border-zinc-700 bg-zinc-900/70 text-zinc-400 transition-colors'
  return (
    <div className="flex gap-2">
      <button type="button" aria-label={`View ${user.name || 'user'} details`} onClick={() => onView(user)} className={`${base} hover:border-fuchsia-400/50 hover:bg-fuchsia-500/10 hover:text-fuchsia-300`}><Eye size={15} /></button>
      <button type="button" aria-label={blocked ? 'Unblock user' : 'Block user'} title={blocked ? 'Unblock' : 'Block'} onClick={() => onToggle(user)} className={`${base} hover:border-amber-400/50 hover:text-amber-300`}>{blocked ? <CheckCircle2 size={15} /> : <Ban size={15} />}</button>
      <button type="button" aria-label="Delete user" onClick={() => onDelete(user)} className={`${base} hover:border-red-400/50 hover:text-red-400`}><Trash2 size={15} /></button>
    </div>
  )
}

function getColumns(actions) {
  return [
  {
    key: 'name',
    header: 'Member',
    render: (row) => (
      <div className="flex items-center gap-3">
        <Avatar name={row.name} src={row.avatar} size="md" ring />
        <div className="min-w-0">
          <p className="truncate font-medium text-zinc-100">{row.name || 'Unknown user'}</p>
          <p className="text-xs text-muted">{row.tier && row.tier !== 'Member' ? `${row.tier} Member` : 'Member'}{row.username ? ` · @${row.username}` : ''}</p>
        </div>
      </div>
    ),
  },
  {
    key: 'phone',
    header: 'Contact',
    render: (row) => (
      <div className="space-y-1 text-xs">
        <p className="flex items-center gap-1.5 text-zinc-300"><Phone size={12} className="text-fuchsia-400" /> {row.countryCode || ''} {row.phone || '—'}</p>
        <p className="flex items-center gap-1.5 text-muted"><Mail size={12} /> {row.email || '—'}</p>
      </div>
    ),
  },
  {
    key: 'createdAt',
    header: 'Joined date',
    render: (row) => (
      <span className="inline-flex items-center gap-1.5 text-sm text-zinc-300">
        <CalendarDays size={14} className="text-blue-400" />
        {row.createdAt ? new Date(row.createdAt).toLocaleDateString('en-IN') : '—'}
      </span>
    ),
  },
  {
    key: 'status',
    header: 'Status',
    render: (row) => <StatusPill status={row.status} />,
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) => <ActionButtons user={row} {...actions} />,
    },
  ]
}

export default function Users() {
  const [page, setPage] = useState(1)
  const limit = 10
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const { rows, total, loading, setStatus, deleteUser } = useUsers(page, limit, { search, status: statusFilter })
  const [selectedUser, setSelectedUser] = useState(null)
  const [details, setDetails] = useState(null)
  const [deleting, setDeleting] = useState(null)
  const [viewMode, setViewMode] = useState('grid')
  const actions = {
    onView: setSelectedUser,
    onToggle: (u) => setStatus(uid(u), u.status === 'blocked' ? 'active' : 'blocked').then(() => setSelectedUser((cur) => (cur && uid(cur) === uid(u) ? { ...cur, status: u.status === 'blocked' ? 'active' : 'blocked' } : cur))).catch(() => {}),
    onDelete: setDeleting,
  }
  const columns = getColumns(actions)

  useEffect(() => {
    setDetails(null)
    if (!selectedUser) return undefined
    let cancelled = false
    userApi.get(uid(selectedUser)).then((d) => !cancelled && setDetails(d)).catch(() => {})
    return () => { cancelled = true }
  }, [selectedUser])

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="mb-1 flex items-center gap-2 text-xs font-medium uppercase tracking-[0.18em] text-fuchsia-400">
            <ShieldCheck size={13} /> Community
          </p>
          <h1 className="text-2xl font-bold text-zinc-100">Members</h1>
          <p className="mt-1 text-sm text-muted">Manage registered members and their account details.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <SearchInput className="w-56" placeholder="Search name, phone, email..." onSearch={(q) => { setSearch(q); setPage(1) }} />
          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value); setPage(1) }}
            className="h-10 rounded-md border border-zinc-700 bg-surface px-2 text-sm text-zinc-100 focus:outline-none focus:ring-2 focus:ring-fuchsia-600"
          >
            <option value="">All statuses</option>
            <option value="active">Active</option>
            <option value="blocked">Blocked</option>
          </select>
          <div className="inline-flex rounded-lg border border-zinc-800 bg-surface p-1">
            <button
              type="button"
              aria-label="Grid view"
              onClick={() => setViewMode('grid')}
              className={`rounded-md p-2 transition-colors ${viewMode === 'grid' ? 'bg-club-gradient text-white' : 'text-zinc-400 hover:text-zinc-100'}`}
            >
              <Disc3 size={16} />
            </button>
            <button
              type="button"
              aria-label="List view"
              onClick={() => setViewMode('list')}
              className={`rounded-md p-2 transition-colors ${viewMode === 'list' ? 'bg-club-gradient text-white' : 'text-zinc-400 hover:text-zinc-100'}`}
            >
              <ListMusic size={16} />
            </button>
          </div>
          <div className="flex items-center gap-2 rounded-lg border border-fuchsia-500/20 bg-surface/70 px-3 py-2 text-sm text-zinc-300">
            <UsersIcon size={16} className="text-fuchsia-400" />
            <span className="font-semibold text-zinc-100">{total ?? rows.length}</span> members
          </div>
        </div>
      </div>
      {viewMode === 'list' ? (
        <div className="overflow-hidden rounded-xl border border-fuchsia-500/15 bg-surface/85 shadow-[0_12px_30px_rgba(0,0,0,0.18)] backdrop-blur-sm">
          <DataTable columns={columns} rows={rows} loading={loading} emptyMessage="No users found." />
          <Pagination page={page} limit={limit} total={total} onPageChange={setPage} />
        </div>
      ) : loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => <div key={index} className="h-72 animate-pulse rounded-xl border border-zinc-800 bg-surface" />)}
        </div>
      ) : rows.length === 0 ? (
        <div className="rounded-xl border border-zinc-800 bg-surface p-8 text-center text-sm text-muted">No users found.</div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {rows.map((user) => (
            <div key={user.id || user._id} className="group overflow-hidden rounded-xl border border-fuchsia-500/15 bg-surface/90 p-5 shadow-[0_12px_30px_rgba(0,0,0,0.16)] transition-all hover:-translate-y-1 hover:border-fuchsia-400/40">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <Avatar name={user.name} src={user.avatar} size="lg" ring />
                  <div className="min-w-0">
                    <h2 className="truncate font-semibold text-zinc-100">{user.name || 'Unknown user'}</h2>
                    <p className="text-xs text-muted">{user.tier && user.tier !== 'Member' ? `${user.tier} Member` : 'Member'}</p>
                  </div>
                </div>
                <ActionButtons user={user} {...actions} />
              </div>
              <div className="mt-5 space-y-2 border-t border-zinc-800/80 pt-4 text-sm">
                <p className="flex items-center gap-2 text-zinc-300"><Mail size={14} className="text-fuchsia-400" />{user.email || 'Not provided'}</p>
                <p className="flex items-center gap-2 text-zinc-400"><Phone size={14} className="text-blue-400" />{user.countryCode || ''} {user.phone || 'Not provided'}</p>
                <div className="flex items-center justify-between pt-2 text-xs">
                  <span className="flex items-center gap-1.5 text-zinc-500"><CalendarDays size={13} />Joined {user.createdAt ? new Date(user.createdAt).toLocaleDateString('en-IN') : '—'}</span>
                  <StatusPill status={user.status} />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
      {viewMode === 'grid' ? <div className="mt-4 rounded-lg border border-zinc-800 bg-surface/70"><Pagination page={page} limit={limit} total={total} onPageChange={setPage} /></div> : null}

      <Dialog open={!!selectedUser} onOpenChange={(open) => !open && setSelectedUser(null)}>
        <DialogContent className="max-w-md border-fuchsia-500/25 bg-[linear-gradient(145deg,rgba(35,25,48,0.98),rgba(14,14,22,0.98))] p-0 shadow-[0_0_45px_rgba(168,85,247,0.25)]">
          {selectedUser ? (
            <div>
              <div className="relative flex h-64 items-center justify-center overflow-hidden rounded-t-lg bg-black/40 sm:h-72">
                {selectedUser.avatar ? (
                  <img src={selectedUser.avatar} alt={selectedUser.name || 'User profile'} className="h-full w-full object-contain" />
                ) : (
                  <div className="flex h-full items-center justify-center">
                    <Avatar name={selectedUser.name} size="lg" className="h-28 w-28 text-3xl ring-4 ring-white/20" />
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
              </div>
              <div className="p-6">
                <DialogHeader className="flex flex-col items-center text-center">
                <DialogTitle className="text-xl">{selectedUser.name || 'Unknown user'}</DialogTitle>
                <p className="mt-1 text-sm text-muted">{details?.userType || (selectedUser.tier && selectedUser.tier !== 'Member' ? `${selectedUser.tier} Member` : 'Member')}{selectedUser.username ? ` · @${selectedUser.username}` : ''}</p>
                </DialogHeader>

                <div className="mt-5 grid gap-2">
                <div className="rounded-lg border border-white/5 bg-black/20 p-3">
                  <p className="mb-1 text-[11px] uppercase tracking-wider text-zinc-500">Contact</p>
                  <p className="flex items-center gap-2 text-sm text-zinc-200"><Mail size={14} className="text-fuchsia-400" />{selectedUser.email || 'Not provided'}</p>
                  <p className="mt-2 flex items-center gap-2 text-sm text-zinc-200"><Phone size={14} className="text-blue-400" />{selectedUser.countryCode || ''} {selectedUser.phone || 'Not provided'}</p>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="rounded-lg border border-white/5 bg-black/20 p-3">
                    <p className="mb-1 text-[11px] uppercase tracking-wider text-zinc-500">Joined</p>
                    <p className="flex items-center gap-2 text-sm text-zinc-200"><CalendarDays size={14} className="text-blue-400" />{selectedUser.createdAt ? new Date(selectedUser.createdAt).toLocaleDateString('en-IN') : '—'}</p>
                  </div>
                  <div className="rounded-lg border border-white/5 bg-black/20 p-3">
                    <p className="mb-1 text-[11px] uppercase tracking-wider text-zinc-500">Status</p>
                    <StatusPill status={selectedUser.status} />
                  </div>
                </div>
                <div className="rounded-lg border border-white/5 bg-black/20 p-3">
                  <p className="mb-2 text-[11px] uppercase tracking-wider text-zinc-500">Subscriptions</p>
                  {!details ? <p className="text-xs text-muted">Loading...</p> : details.subscriptions?.length ? (
                    <ul className="space-y-1 text-xs text-zinc-300">
                      {details.subscriptions.map((s) => (
                        <li key={s.id || s._id} className="flex justify-between"><span>{s.planName || 'Plan'} · {s.status}</span><span className="text-muted">till {fmtDate(s.endsAt)}</span></li>
                      ))}
                    </ul>
                  ) : <p className="text-xs text-muted">No subscriptions</p>}
                </div>
                <div className="rounded-lg border border-white/5 bg-black/20 p-3">
                  <p className="mb-2 text-[11px] uppercase tracking-wider text-zinc-500">Payments</p>
                  {!details ? <p className="text-xs text-muted">Loading...</p> : details.payments?.length ? (
                    <ul className="space-y-1 text-xs text-zinc-300">
                      {details.payments.map((p) => (
                        <li key={p.id || p._id} className="flex justify-between"><span>{p.planName || 'Plan'} · ₹{p.amount} · {p.status}</span><span className="text-muted">{fmtDate(p.createdAt)}</span></li>
                      ))}
                    </ul>
                  ) : <p className="text-xs text-muted">No payments</p>}
                </div>
                <div className="flex justify-end gap-2 pt-1">
                  <Button variant="secondary" size="sm" onClick={() => actions.onToggle(selectedUser)}>{selectedUser.status === 'blocked' ? 'Unblock' : 'Block'}</Button>
                  <Button variant="destructive" size="sm" onClick={() => { setDeleting(selectedUser) }}>Delete</Button>
                </div>
                </div>
              </div>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={`Delete ${deleting?.name || 'this user'}?`}
        description="This removes the account and hides their posts. It cannot be undone."
        confirmLabel="Delete"
        onConfirm={() => deleting && deleteUser(uid(deleting)).then(() => setSelectedUser(null)).catch(() => {})}
      />
    </div>
  )
}

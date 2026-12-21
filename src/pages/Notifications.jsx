import { useState } from 'react'
import { Send } from 'lucide-react'
import { DataTable } from '@/components/shared/DataTable'
import { Pagination } from '@/components/shared/Pagination'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { toast } from '@/components/ui/toaster'
import { notificationApi } from '@/api/adminApi'
import { usePagedList } from '@/hooks/usePagedList'

export default function Notifications() {
  const [page, setPage] = useState(1)
  const limit = 10
  const { rows, total, loading, refetch } = usePagedList(notificationApi.list, page, limit)
  const [title, setTitle] = useState('')
  const [message, setMessage] = useState('')
  const [sending, setSending] = useState(false)

  async function send(e) {
    e.preventDefault()
    if (!title.trim()) return toast.error('Title is required')
    setSending(true)
    try {
      const res = await notificationApi.broadcast({ title: title.trim(), message })
      toast.success(res.message || 'Notification sent')
      setTitle('')
      setMessage('')
      setPage(1)
      refetch()
    } catch {
      /* toast shown by api client */
    } finally {
      setSending(false)
    }
  }

  const columns = [
    { key: 'title', header: 'Title', render: (r) => <span className="font-medium text-zinc-100">{r.title}</span> },
    { key: 'message', header: 'Message', render: (r) => <span className="line-clamp-2 max-w-md text-sm text-zinc-300">{r.message || '—'}</span> },
    { key: 'recipients', header: 'Recipients', render: (r) => r.recipients },
    { key: 'createdAt', header: 'Sent', render: (r) => (r.createdAt ? new Date(r.createdAt).toLocaleString('en-IN') : '—') },
  ]

  return (
    <div>
      <div className="mb-6">
        <p className="mb-1 text-xs font-medium uppercase tracking-[0.18em] text-fuchsia-400">Engagement</p>
        <h1 className="text-2xl font-bold text-zinc-100">Notifications</h1>
      </div>

      <form onSubmit={send} className="mb-6 space-y-3 rounded-lg border border-zinc-800 bg-surface p-5">
        <h2 className="text-sm font-medium text-zinc-300">Broadcast to all active members</h2>
        <div>
          <Label htmlFor="n-title">Title</Label>
          <Input id="n-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Tonight at Skyline Lounge" />
        </div>
        <div>
          <Label htmlFor="n-msg">Message</Label>
          <Textarea id="n-msg" value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Doors open at 9 PM. Gold members skip the queue." />
        </div>
        <div className="flex justify-end">
          <Button type="submit" disabled={sending}><Send size={15} /> {sending ? 'Sending...' : 'Send notification'}</Button>
        </div>
      </form>

      <h2 className="mb-2 text-sm font-medium text-zinc-400">History</h2>
      <div className="rounded-lg border border-zinc-800 bg-surface">
        <DataTable columns={columns} rows={rows.map((r, i) => ({ ...r, id: `${r.createdAt}-${i}` }))} loading={loading} emptyMessage="No notifications sent yet." />
        <Pagination page={page} limit={limit} total={total} onPageChange={setPage} />
      </div>
    </div>
  )
}

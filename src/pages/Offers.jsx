import { useEffect, useState } from 'react'
import { Plus, Pencil, Trash2 } from 'lucide-react'
import { DataTable } from '@/components/shared/DataTable'
import { Pagination } from '@/components/shared/Pagination'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { ImageUploader } from '@/components/shared/ImageUploader'
import { VenueSelect } from '@/components/shared/VenueSelect'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { toast } from '@/components/ui/toaster'
import { uploadApi } from '@/api/uploadApi'
import { offerApi } from '@/api/adminApi'
import { venueApi } from '@/api/venueApi'
import { usePagedList } from '@/hooks/usePagedList'
import { cn } from '@/lib/utils'

const TABS = {
  banners: {
    label: 'Home banners',
    api: offerApi.banners,
    singular: 'banner',
    required: 'title',
    fields: [
      { key: 'title', label: 'Title *' },
      { key: 'subtitle', label: 'Subtitle' },
      { key: 'code', label: 'Code', placeholder: 'NIGHT50' },
      { key: 'venueLabel', label: 'Venue label' },
      { key: 'dateLabel', label: 'Date label', placeholder: 'This Saturday' },
      { key: 'tag', label: 'Tag', placeholder: 'LIMITED / TONIGHT / HOT' },
    ],
    thumb: (r) => r.image,
    primary: (r) => r.title,
    secondary: (r) => [r.subtitle, r.code && `Code: ${r.code}`, r.tag].filter(Boolean).join(' · '),
  },
  packages: {
    label: 'Offer packages',
    api: offerApi.packages,
    singular: 'package',
    required: 'tabTitle',
    fields: [
      { key: 'tabTitle', label: 'Tab title *', placeholder: 'Corporate' },
      { key: 'cardTitle', label: 'Card title *' },
      { key: 'cardSubtitle', label: 'Card subtitle' },
    ],
    thumb: (r) => r.image,
    primary: (r) => `${r.tabTitle} — ${r.cardTitle}`,
    secondary: (r) => r.cardSubtitle,
  },
}

function ResourceTab({ cfg }) {
  const [page, setPage] = useState(1)
  const limit = 10
  const { rows, total, loading, refetch } = usePagedList(cfg.api.list, page, limit)
  const [open, setOpen] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState({})
  const [confirmId, setConfirmId] = useState(null)
  const [saving, setSaving] = useState(false)
  const isBanner = cfg.singular === 'banner'
  // Venues for the "Linked venue" dropdown (home banners only).
  const [venues, setVenues] = useState([])
  useEffect(() => {
    if (!isBanner) return
    venueApi
      .list(1, 100)
      .then((d) => setVenues(d.data || []))
      .catch(() => {})
  }, [isBanner])

  const blank = () => ({ ...Object.fromEntries(cfg.fields.map((f) => [f.key, ''])), image: [], sortOrder: '', isActive: true, venue: '' })

  function openCreate() {
    setEditingId(null)
    setForm(blank())
    setOpen(true)
  }
  function openEdit(row) {
    setEditingId(row.id || row._id)
    setForm({
      ...blank(),
      ...Object.fromEntries(cfg.fields.map((f) => [f.key, row[f.key] || ''])),
      image: row.image ? [row.image] : [],
      sortOrder: row.sortOrder ?? '',
      isActive: row.isActive !== false,
      venue: (row.venue && (row.venue._id || row.venue.id || row.venue)) || '',
    })
    setOpen(true)
  }

  async function submit(e) {
    e.preventDefault()
    if (!String(form[cfg.required] || '').trim()) return toast.error('Please fill the required fields')
    if (cfg.singular === 'package' && !form.cardTitle.trim()) return toast.error('Please fill the required fields')
    const payload = {
      ...Object.fromEntries(cfg.fields.map((f) => [f.key, form[f.key]])),
      image: form.image[0] || '',
      sortOrder: form.sortOrder === '' ? 0 : Number(form.sortOrder),
      isActive: form.isActive,
      // Only banners can be linked to a venue ('' = not linked).
      ...(isBanner ? { venue: form.venue || '' } : {}),
    }
    setSaving(true)
    try {
      if (editingId) await cfg.api.update(editingId, payload)
      else await cfg.api.create(payload)
      toast.success(`Offer ${cfg.singular} ${editingId ? 'updated' : 'created'}`)
      setOpen(false)
      refetch()
    } catch {
      /* toast shown by api client */
    } finally {
      setSaving(false)
    }
  }

  async function toggleActive(row, isActive) {
    try {
      await cfg.api.update(row.id || row._id, { isActive })
      refetch()
    } catch {
      /* toast shown by api client */
    }
  }

  async function remove(id) {
    try {
      await cfg.api.remove(id)
      toast.success('Deleted')
      refetch()
    } catch {
      /* toast shown by api client */
    }
  }

  const columns = [
    {
      key: 'image',
      header: '',
      render: (r) => (cfg.thumb(r) ? <img src={cfg.thumb(r)} alt="" className="h-12 w-16 rounded-md border border-zinc-800 object-cover" loading="lazy" /> : <div className="h-12 w-16 rounded-md border border-zinc-800 bg-elevated" />),
    },
    {
      key: 'title',
      header: 'Details',
      render: (r) => (
        <div>
          <p className="font-medium text-zinc-100">{cfg.primary(r)}</p>
          <p className="text-xs text-muted">{cfg.secondary(r) || '—'}</p>
        </div>
      ),
    },
    { key: 'sortOrder', header: 'Order', render: (r) => r.sortOrder ?? 0 },
    { key: 'isActive', header: 'Active', render: (r) => <Switch checked={r.isActive !== false} onCheckedChange={(v) => toggleActive(r, v)} /> },
    {
      key: 'actions',
      header: '',
      render: (r) => (
        <div className="flex gap-2">
          <Button variant="ghost" size="icon" onClick={() => openEdit(r)} aria-label="Edit"><Pencil size={16} /></Button>
          <Button variant="ghost" size="icon" onClick={() => setConfirmId(r.id || r._id)} aria-label="Delete"><Trash2 size={16} className="text-red-400" /></Button>
        </div>
      ),
    },
  ]

  return (
    <div>
      <div className="mb-4 flex justify-end">
        <Button onClick={openCreate}><Plus size={16} /> New {cfg.singular}</Button>
      </div>
      <div className="rounded-lg border border-zinc-800 bg-surface">
        <DataTable columns={columns} rows={rows} loading={loading} emptyMessage={`No ${cfg.label.toLowerCase()} yet.`} />
        <Pagination page={page} limit={limit} total={total} onPageChange={setPage} />
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editingId ? 'Edit' : 'New'} {cfg.singular}</DialogTitle></DialogHeader>
          <form onSubmit={submit} className="space-y-4">
            {cfg.fields.map((f) => (
              <div key={f.key}>
                <Label htmlFor={`o-${f.key}`}>{f.label}</Label>
                <Input id={`o-${f.key}`} placeholder={f.placeholder} value={form[f.key] ?? ''} onChange={(e) => setForm({ ...form, [f.key]: e.target.value })} />
              </div>
            ))}
            {isBanner ? (
              <div>
                <Label htmlFor="o-venue">Linked venue</Label>
                <VenueSelect
                  id="o-venue"
                  venues={venues}
                  value={form.venue || ''}
                  emptyLabel="No venue (opens the Venue tab with all venues)"
                  onChange={(id) => {
                    const v = venues.find((x) => (x.id || x._id) === id)
                    // Fill the "Venue label" with the venue name only if it is still empty.
                    setForm({ ...form, venue: id, venueLabel: form.venueLabel || (v ? v.name : '') })
                  }}
                />
                {(() => {
                  const sel = venues.find((x) => (x.id || x._id) === form.venue)
                  if (sel && sel.isActive === false) {
                    return <p className="mt-1 text-xs text-amber-400">This venue is inactive, so it is hidden in the app. Tapping this banner will not open it until you activate the venue.</p>
                  }
                  return <p className="mt-1 text-xs text-muted">When set, tapping this banner in the app opens that venue's page.</p>
                })()}
              </div>
            ) : null}
            <ImageUploader value={form.image || []} onChange={(v) => setForm({ ...form, image: v.slice(-1) })} uploadFn={uploadApi.image} label="Image" />
            <div className="grid grid-cols-2 gap-3">
              <div><Label htmlFor="o-sort">Sort order</Label><Input id="o-sort" type="number" value={form.sortOrder ?? ''} onChange={(e) => setForm({ ...form, sortOrder: e.target.value })} /></div>
              <label className="flex items-end gap-2 pb-2 text-sm text-zinc-300"><Switch checked={!!form.isActive} onCheckedChange={(v) => setForm({ ...form, isActive: v })} /> Active</label>
            </div>
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={saving}>{saving ? 'Saving...' : editingId ? 'Save changes' : 'Create'}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!confirmId}
        onOpenChange={(o) => !o && setConfirmId(null)}
        title={`Delete this ${cfg.singular}?`}
        description="This cannot be undone."
        confirmLabel="Delete"
        onConfirm={() => confirmId && remove(confirmId)}
      />
    </div>
  )
}

export default function Offers() {
  const [tab, setTab] = useState('banners')
  return (
    <div>
      <div className="mb-6">
        <p className="mb-1 text-xs font-medium uppercase tracking-[0.18em] text-fuchsia-400">Promotions</p>
        <h1 className="text-2xl font-bold text-zinc-100">Offers</h1>
      </div>
      <div className="mb-5 inline-flex rounded-lg border border-zinc-800 bg-surface p-1">
        {Object.entries(TABS).map(([key, t]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={cn('rounded-md px-4 py-1.5 text-sm font-medium transition-colors', tab === key ? 'bg-club-gradient text-white' : 'text-zinc-400 hover:text-zinc-100')}
          >
            {t.label}
          </button>
        ))}
      </div>
      <ResourceTab key={tab} cfg={TABS[tab]} />
    </div>
  )
}

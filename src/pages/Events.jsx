import { useEffect, useState } from 'react'
import { CalendarDays, Disc3, ListMusic, MapPin, Pencil, Plus, Trash2 } from 'lucide-react'
import { DataTable } from '@/components/shared/DataTable'
import { Pagination } from '@/components/shared/Pagination'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { ImageUploader } from '@/components/shared/ImageUploader'
import { VideoUploader } from '@/components/shared/MediaUploader'
import { TagInput } from '@/components/shared/TagInput'
import { SearchInput } from '@/components/shared/SearchInput'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Tooltip } from '@/components/ui/tooltip'
import { toast } from '@/components/ui/toaster'
import { uploadApi } from '@/api/uploadApi'
import { venueApi } from '@/api/venueApi'
import { useEvents } from '@/hooks/useEvents'

const emptyForm = {
  name: '',
  organizer: '',
  venue: '',
  location: '',
  address: '',
  description: '',
  eventType: '',
  startsAt: '',
  endsAt: '',
  price: '',
  priceLabel: '',
  interestedCount: '',
  imageUrls: [],
  videoUrls: [],
  amenities: [],
  offers: [],
  isFeatured: false,
  isActive: true,
}

const num = (v) => (v === '' || v === null || v === undefined ? undefined : Number(v))

// ISO string <-> value of <input type="datetime-local"> (local time, no seconds)
function isoToLocal(iso) {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}
function localToIso(v) {
  if (!v) return undefined
  const d = new Date(v)
  return Number.isNaN(d.getTime()) ? undefined : d.toISOString()
}

export default function Events() {
  const [page, setPage] = useState(1)
  const limit = 10
  const [search, setSearch] = useState('')
  const { rows, total, loading, createEvent, updateEvent, deleteEvent, setFeatured } = useEvents(page, limit, search)
  const [venues, setVenues] = useState([])
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    venueApi
      .list(1, 100)
      .then((d) => setVenues(d.data || []))
      .catch(() => {})
  }, [])

  const set = (patch) => setForm((f) => ({ ...f, ...patch }))
  const bind = (key) => ({ value: form[key], onChange: (e) => set({ [key]: e.target.value }) })

  const [formOpen, setFormOpen] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [confirmId, setConfirmId] = useState(null)
  const [viewMode, setViewMode] = useState('grid')
  const [selectedEvent, setSelectedEvent] = useState(null)

  function openCreate() {
    setEditingId(null)
    setForm(emptyForm)
    setFormOpen(true)
  }

  function openEdit(row) {
    setEditingId(row.id || row._id)
    const sv = (v) => (v === undefined || v === null ? '' : v)
    setForm({
      ...emptyForm,
      name: row.name || '',
      organizer: row.organizer || '',
      venue: row.venue?._id || row.venue?.id || (typeof row.venue === 'string' ? row.venue : ''),
      location: row.location || '',
      address: row.address || '',
      description: row.description || '',
      eventType: row.eventType || '',
      startsAt: isoToLocal(row.startsAt),
      endsAt: isoToLocal(row.endsAt),
      price: sv(row.priceValue ?? row.price),
      priceLabel: row.priceLabel || '',
      interestedCount: sv(row.interestedCount),
      imageUrls: row.imageUrls || [],
      videoUrls: row.videoUrls || [],
      amenities: row.amenities || [],
      offers: row.offers || [],
      isFeatured: !!row.isFeatured,
      isActive: row.isActive !== false,
    })
    setFormOpen(true)
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (!form.name.trim()) {
      toast.error('Name is required')
      return
    }
    if (form.startsAt && form.endsAt && new Date(form.endsAt) < new Date(form.startsAt)) {
      toast.error('End time must be after the start time')
      return
    }
    const payload = {
      name: form.name.trim(),
      organizer: form.organizer,
      venue: form.venue || undefined,
      location: form.location,
      address: form.address,
      description: form.description,
      eventType: form.eventType,
      startsAt: localToIso(form.startsAt),
      endsAt: localToIso(form.endsAt),
      price: num(form.price),
      priceLabel: form.priceLabel,
      interestedCount: num(form.interestedCount),
      imageUrls: form.imageUrls,
      videoUrls: form.videoUrls,
      amenities: form.amenities,
      offers: form.offers,
      isFeatured: form.isFeatured,
      isActive: form.isActive,
    }
    setSaving(true)
    try {
      if (editingId) await updateEvent(editingId, payload)
      else await createEvent(payload)
      setFormOpen(false)
    } catch {
      /* error toast shown by the api client */
    } finally {
      setSaving(false)
    }
  }

  const columns = [
    {
      key: 'name',
      header: 'Event',
      render: (row) => (
        <div className="flex items-center gap-3">
          {row.imageUrls?.[0] ? (
            <img src={row.imageUrls[0]} alt="" className="h-12 w-16 rounded-md border border-zinc-800 object-cover" loading="lazy" />
          ) : (
            <div className="h-12 w-16 rounded-md border border-zinc-800 bg-elevated" />
          )}
          <span className="font-medium text-zinc-100">{row.name}</span>
        </div>
      ),
    },
    { key: 'date', header: 'Date', render: (row) => row.dateTimeLabel || row.dateLabel || '—' },
    { key: 'venue', header: 'Venue', render: (row) => row.venueName || row.location || row.address || '—' },
    { key: 'isActive', header: 'Active', render: (row) => <Badge variant={row.isActive === false ? 'danger' : 'success'}>{row.isActive === false ? 'Hidden' : 'Active'}</Badge> },
    {
      key: 'isFeatured',
      header: 'Featured',
      render: (row) => {
        // An inactive event cannot be turned ON here; clicking explains why (a disabled switch could not).
        const blocked = row.isActive === false && !row.isFeatured
        return (
          <Tooltip content={blocked ? 'Inactive event. Make it Active first, then it can be Featured.' : ''}>
            <Switch
              checked={!!row.isFeatured}
              className={blocked ? 'opacity-50 cursor-not-allowed' : undefined}
              onCheckedChange={(checked) => (blocked ? toast.error('This event is inactive. Make it Active first, then it can be Featured.') : setFeatured(row.id || row._id, checked))}
            />
          </Tooltip>
        )
      },
    },
    {
      key: 'actions',
      header: '',
      render: (row) => (
        <div className="flex gap-2">
          <Button variant="ghost" size="icon" onClick={() => openEdit(row)}>
            <Pencil size={16} />
          </Button>
          <Button variant="ghost" size="icon" onClick={() => setConfirmId(row.id || row._id)}>
            <Trash2 size={16} className="text-red-400" />
          </Button>
        </div>
      ),
    },
  ]

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="mb-1 text-xs font-medium uppercase tracking-[0.18em] text-fuchsia-400">Club calendar</p>
          <h1 className="text-2xl font-bold text-zinc-100">Events</h1>
        </div>
        <div className="flex items-center gap-2">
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
          <SearchInput className="w-56" placeholder="Search events..." onSearch={(q) => { setSearch(q); setPage(1) }} />
          <Button onClick={openCreate}>
            <Plus size={16} />
            New Event
          </Button>
        </div>
      </div>

      {viewMode === 'list' ? (
        <div className="rounded-lg border border-zinc-800 bg-surface">
          <DataTable columns={columns} rows={rows} loading={loading} emptyMessage="No events yet." />
          <Pagination page={page} limit={limit} total={total} onPageChange={setPage} />
        </div>
      ) : loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => <div key={index} className="h-80 animate-pulse rounded-xl border border-zinc-800 bg-surface" />)}
        </div>
      ) : rows.length === 0 ? (
        <div className="rounded-lg border border-zinc-800 bg-surface p-8 text-center text-sm text-muted">No events yet.</div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {rows.map((event) => (
            <div
              key={event.id || event._id}
              role="button"
              tabIndex={0}
              onClick={() => setSelectedEvent(event)}
              onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && setSelectedEvent(event)}
              className="group cursor-pointer overflow-hidden rounded-xl border border-fuchsia-500/15 bg-surface/90 shadow-[0_12px_30px_rgba(0,0,0,0.16)] transition-all hover:-translate-y-1 hover:border-fuchsia-400/40"
            >
              {event.imageUrls?.[0] ? (
                <img src={event.imageUrls[0]} alt={event.name} className="h-44 w-full object-cover transition-transform duration-500 group-hover:scale-105" loading="lazy" />
              ) : <div className="h-44 bg-elevated" />}
              <div className="space-y-3 p-4">
                <div className="flex items-start justify-between gap-3">
                  <h2 className="font-semibold text-zinc-100">{event.name}</h2>
                  {event.isFeatured ? <span className="rounded-full bg-fuchsia-500/15 px-2 py-1 text-[10px] font-medium text-fuchsia-300">Featured</span> : null}
                </div>
                <p className="line-clamp-2 min-h-10 text-sm leading-relaxed text-muted">{event.description}</p>
                <p className="flex items-center gap-1.5 text-xs text-zinc-400"><MapPin size={13} className="text-fuchsia-400" />{event.venueName || event.location || event.address}</p>
                <div className="flex items-center justify-between border-t border-zinc-800/80 pt-3">
                  <span className="flex items-center gap-1.5 text-xs text-zinc-500"><CalendarDays size={13} /> {event.dateTimeLabel || event.dateLabel || 'Date not set'}</span>
                  <div className="flex gap-1">
                    <Button variant="ghost" size="icon" onClick={(e) => { e.stopPropagation(); openEdit(event) }} aria-label={`Edit ${event.name}`}><Pencil size={15} /></Button>
                    <Button variant="ghost" size="icon" onClick={(e) => { e.stopPropagation(); setConfirmId(event.id || event._id) }} aria-label={`Delete ${event.name}`}><Trash2 size={15} className="text-red-400" /></Button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {viewMode === 'grid' ? (
        <div className="mt-4 rounded-lg border border-zinc-800 bg-surface/70">
          <Pagination page={page} limit={limit} total={total} onPageChange={setPage} />
        </div>
      ) : null}

      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>{editingId ? 'Edit Event' : 'New Event'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div><Label htmlFor="e-name">Name *</Label><Input id="e-name" {...bind('name')} /></div>
              <div><Label htmlFor="e-org">Organizer</Label><Input id="e-org" {...bind('organizer')} /></div>
              <div>
                <Label htmlFor="e-venue">Venue</Label>
                <select
                  id="e-venue"
                  value={form.venue}
                  onChange={(e) => set({ venue: e.target.value })}
                  className="h-10 w-full rounded-md border border-zinc-700 bg-surface px-2 text-sm text-zinc-100 focus:outline-none focus:ring-2 focus:ring-fuchsia-600"
                >
                  <option value="">No venue</option>
                  {venues.map((v) => (
                    <option key={v.id || v._id} value={v.id || v._id}>{v.name}</option>
                  ))}
                </select>
              </div>
              <div><Label htmlFor="e-type">Event type</Label><Input id="e-type" placeholder="Music Festival" {...bind('eventType')} /></div>
              <div><Label htmlFor="e-location">Location</Label><Input id="e-location" placeholder="Auto-filled from venue" {...bind('location')} /></div>
              <div><Label htmlFor="e-address">Address</Label><Input id="e-address" {...bind('address')} /></div>
              <div><Label htmlFor="e-start">Starts at</Label><Input id="e-start" type="datetime-local" {...bind('startsAt')} /></div>
              <div><Label htmlFor="e-end">Ends at</Label><Input id="e-end" type="datetime-local" {...bind('endsAt')} /></div>
              <div><Label htmlFor="e-price">Price (₹)</Label><Input id="e-price" type="number" min="0" {...bind('price')} /></div>
              <div><Label htmlFor="e-plabel">Price label</Label><Input id="e-plabel" placeholder="₹1,500 onwards" {...bind('priceLabel')} /></div>
              <div><Label htmlFor="e-int">Interested count</Label><Input id="e-int" type="number" min="0" {...bind('interestedCount')} /></div>
            </div>
            <div>
              <Label htmlFor="e-desc">Description</Label>
              <Textarea id="e-desc" {...bind('description')} />
            </div>
            <ImageUploader value={form.imageUrls} onChange={(imageUrls) => set({ imageUrls })} uploadFn={uploadApi.image} label="Event Images (first image is the cover)" />
            <VideoUploader value={form.videoUrls} onChange={(videoUrls) => set({ videoUrls })} uploadFn={uploadApi.media} label="Event Videos" max={5} />
            <TagInput label="Amenities" value={form.amenities} onChange={(amenities) => set({ amenities })} placeholder="Valet, Live DJ... (Enter to add)" />
            <TagInput label="Offers" value={form.offers} onChange={(offers) => set({ offers })} placeholder="Early bird 20% off... (Enter to add)" />
            <div className="flex flex-wrap gap-6">
              <label className="flex items-center gap-2 text-sm text-zinc-300"><Tooltip content={!form.isActive ? 'Turn Active on first, then this event can be Featured.' : ''}><Switch checked={form.isFeatured} className={!form.isActive ? 'opacity-50 cursor-not-allowed' : undefined} onCheckedChange={(v) => (!form.isActive ? toast.error('This event is inactive. Turn Active on first, then it can be Featured.') : set({ isFeatured: v }))} /></Tooltip> Featured</label>
              <label className="flex items-center gap-2 text-sm text-zinc-300"><Switch checked={form.isActive} onCheckedChange={(v) => set(v ? { isActive: true } : { isActive: false, isFeatured: false })} /> Active (visible in app)</label>
            </div>
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setFormOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>{saving ? 'Saving...' : editingId ? 'Save changes' : 'Create event'}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={!!selectedEvent} onOpenChange={(open) => !open && setSelectedEvent(null)}>
        <DialogContent className="max-w-xl border-fuchsia-500/25 bg-[linear-gradient(145deg,rgba(35,25,48,0.98),rgba(14,14,22,0.98))] p-0 shadow-[0_0_45px_rgba(168,85,247,0.25)]">
          {selectedEvent ? (
            <div>
              {selectedEvent.imageUrls?.[0] ? (
                <img src={selectedEvent.imageUrls[0]} alt={selectedEvent.name} className="h-64 w-full rounded-t-lg object-cover sm:h-72" />
              ) : null}
              <div className="space-y-4 p-6">
                <DialogHeader>
                  <div className="flex items-start justify-between gap-3 pr-5">
                    <DialogTitle className="text-xl">{selectedEvent.name}</DialogTitle>
                    {selectedEvent.isFeatured ? <span className="rounded-full bg-fuchsia-500/15 px-2.5 py-1 text-xs font-medium text-fuchsia-300">Featured</span> : null}
                  </div>
                </DialogHeader>
                <p className="text-sm leading-relaxed text-zinc-300">{selectedEvent.description || 'No description available.'}</p>
                <div className="grid gap-2 sm:grid-cols-2">
                  <div className="rounded-lg border border-white/5 bg-black/20 p-3 text-sm text-zinc-300"><MapPin size={14} className="mr-2 inline text-fuchsia-400" />{[selectedEvent.venueName, selectedEvent.address || selectedEvent.location].filter(Boolean).join(' · ') || 'Address not provided'}</div>
                  <div className="rounded-lg border border-white/5 bg-black/20 p-3 text-sm text-zinc-300"><CalendarDays size={14} className="mr-2 inline text-blue-400" />{selectedEvent.dateTimeLabel || selectedEvent.dateLabel || 'Date not set'}</div>
                </div>
                {selectedEvent.amenities?.length ? <div><p className="mb-2 text-xs uppercase tracking-wider text-zinc-500">Amenities</p><div className="flex flex-wrap gap-2">{selectedEvent.amenities.map((item) => <span key={item} className="rounded-full bg-elevated px-2.5 py-1 text-xs text-zinc-300">{item}</span>)}</div></div> : null}
                {selectedEvent.offers?.length ? <div><p className="mb-2 text-xs uppercase tracking-wider text-zinc-500">Offers</p><div className="flex flex-wrap gap-2">{selectedEvent.offers.map((item) => <span key={item} className="rounded-full border border-emerald-400/20 bg-emerald-400/10 px-2.5 py-1 text-xs text-emerald-300">{item}</span>)}</div></div> : null}
                <div className="text-xs text-zinc-500">Coordinates: {selectedEvent.latitude ?? '—'}, {selectedEvent.longitude ?? '—'}</div>
              </div>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!confirmId}
        onOpenChange={(open) => !open && setConfirmId(null)}
        title="Delete this event?"
        description="This cannot be undone."
        confirmLabel="Delete"
        onConfirm={() => confirmId && deleteEvent(confirmId)}
      />
    </div>
  )
}

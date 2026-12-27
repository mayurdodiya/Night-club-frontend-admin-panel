import { useEffect, useRef, useState } from 'react'
import { Plus, Pencil, Trash2, Star, Upload, X } from 'lucide-react'
import { DataTable } from '@/components/shared/DataTable'
import { Pagination } from '@/components/shared/Pagination'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { ImageUploader } from '@/components/shared/ImageUploader'
import { VideoUploader } from '@/components/shared/MediaUploader'
import { TagInput } from '@/components/shared/TagInput'
import { SearchInput } from '@/components/shared/SearchInput'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Tooltip } from '@/components/ui/tooltip'
import { Badge } from '@/components/ui/badge'
import { toast } from '@/components/ui/toaster'
import { uploadApi } from '@/api/uploadApi'
import { USE_MOCK } from '@/api/client'
import { appConfigApi } from '@/api/adminApi'
import { useVenues } from '@/hooks/useVenues'
import { cn } from '@/lib/utils'

const MENU_TAGS = ['BEVERAGES', 'APPETIZERS', 'MAINS', 'SPECIALS']
const DEFAULT_CATEGORIES = ['All', 'Popular', 'Trending', 'Rooftop', 'Techno', 'Lounge']

const emptyMenu = { title: '', chipTitle: '', tag: 'BEVERAGES', description: '', priceRange: '', image: '' }

const emptyForm = {
  name: '',
  tagline: '',
  location: '',
  address: '',
  latitude: '',
  longitude: '',
  description: '',
  imageUrls: [],
  videoUrl: '',
  categories: ['All'],
  amenities: [],
  offers: [],
  menus: [],
  rating: '',
  reviewsCount: '',
  goingCount: '',
  priceForTwo: '',
  venueType: '',
  music: '',
  timing: '',
  ageLimit: '',
  statusLabel: 'OPEN NOW',
  slotsLeft: '',
  isFeatured: false,
  isTrending: false,
  isNearYou: false,
  isActive: true,
  sortOrder: '',
}

const num = (v) => (v === '' || v === null || v === undefined ? undefined : Number(v))

function Field({ label, id, children, className }) {
  return (
    <div className={className}>
      <Label htmlFor={id}>{label}</Label>
      {children}
    </div>
  )
}

function MenuRow({ menu, onChange, onRemove }) {
  const fileRef = useRef(null)
  const [uploading, setUploading] = useState(false)

  async function pick(e) {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    try {
      const res = await uploadApi.image(file)
      onChange({ ...menu, image: res.url || res.data?.url || '' })
    } catch (err) {
      toast.error(err.response?.data?.message || 'Upload failed')
    } finally {
      setUploading(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  return (
    <div className="relative space-y-2 rounded-lg border border-zinc-800 bg-black/20 p-3">
      <button type="button" onClick={onRemove} aria-label="Remove menu" className="absolute right-2 top-2 text-zinc-500 hover:text-red-400">
        <X size={16} />
      </button>
      <div className="grid grid-cols-1 gap-2 pr-6 sm:grid-cols-3">
        <Input placeholder="Title" value={menu.title} onChange={(e) => onChange({ ...menu, title: e.target.value })} />
        <Input placeholder="Chip title" value={menu.chipTitle} onChange={(e) => onChange({ ...menu, chipTitle: e.target.value })} />
        <select
          value={menu.tag || ''}
          onChange={(e) => onChange({ ...menu, tag: e.target.value })}
          className="h-10 rounded-md border border-zinc-700 bg-surface px-2 text-sm text-zinc-100 focus:outline-none focus:ring-2 focus:ring-fuchsia-600"
        >
          {MENU_TAGS.map((t) => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>
      </div>
      <Input placeholder="Price range (e.g. ₹400 - ₹900)" value={menu.priceRange} onChange={(e) => onChange({ ...menu, priceRange: e.target.value })} />
      <Textarea className="min-h-16" placeholder="Description" value={menu.description} onChange={(e) => onChange({ ...menu, description: e.target.value })} />
      <div className="flex items-center gap-3">
        {menu.image ? <img src={menu.image} alt="" className="h-12 w-12 rounded-md border border-zinc-700 object-cover" /> : null}
        <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={pick} />
        <Button type="button" variant="secondary" size="sm" disabled={uploading} onClick={() => fileRef.current?.click()}>
          <Upload size={14} /> {uploading ? 'Uploading...' : menu.image ? 'Replace image' : 'Menu image'}
        </Button>
      </div>
    </div>
  )
}

export default function Venues() {
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const limit = 10
  const { rows, total, loading, createVenue, updateVenue, deleteVenue, setFeatured, setTrending, setNearYou } = useVenues(page, limit, search)

  const [formOpen, setFormOpen] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [confirmId, setConfirmId] = useState(null)
  const [saving, setSaving] = useState(false)
  const [categoryOptions, setCategoryOptions] = useState(DEFAULT_CATEGORIES)

  useEffect(() => {
    if (USE_MOCK) return
    appConfigApi
      .get()
      .then((cfg) => cfg.venueCategories?.length && setCategoryOptions(cfg.venueCategories))
      .catch(() => {})
  }, [])

  const set = (patch) => setForm((f) => ({ ...f, ...patch }))
  const bind = (key) => ({ value: form[key], onChange: (e) => set({ [key]: e.target.value }) })

  function openCreate() {
    setEditingId(null)
    setForm(emptyForm)
    setFormOpen(true)
  }

  function openEdit(row) {
    setEditingId(row.id || row._id)
    const s = (v) => (v === undefined || v === null ? '' : v)
    setForm({
      ...emptyForm,
      name: row.name || '',
      tagline: row.tagline || '',
      location: row.location || '',
      address: row.address || '',
      latitude: s(row.latitude),
      longitude: s(row.longitude),
      description: row.description || '',
      imageUrls: row.imageUrls || [],
      videoUrl: row.videoUrl || '',
      categories: row.categories?.length ? row.categories : ['All'],
      amenities: row.amenities || [],
      offers: row.offers || [],
      menus: (row.menus || []).map((m) => ({ ...emptyMenu, ...m })),
      rating: s(row.rating),
      reviewsCount: s(row.reviewsCount),
      goingCount: s(row.goingCount),
      priceForTwo: s(row.priceForTwo),
      venueType: row.venueType || '',
      music: row.music || '',
      timing: row.timing || '',
      ageLimit: row.ageLimit || '',
      statusLabel: row.statusLabel || '',
      slotsLeft: s(row.slotsLeft),
      isFeatured: !!row.isFeatured,
      isTrending: !!row.isTrending,
      isNearYou: !!row.isNearYou,
      isActive: row.isActive !== false,
      sortOrder: s(row.sortOrder),
    })
    setFormOpen(true)
  }

  function buildPayload(f) {
    return {
      name: f.name.trim(),
      tagline: f.tagline,
      location: f.location,
      address: f.address,
      latitude: num(f.latitude),
      longitude: num(f.longitude),
      description: f.description,
      imageUrls: f.imageUrls,
      videoUrl: f.videoUrl,
      categories: f.categories.includes('All') ? f.categories : ['All', ...f.categories],
      amenities: f.amenities,
      offers: f.offers,
      menus: f.menus
        .filter((m) => m.title.trim())
        .map(({ title, chipTitle, tag, description, priceRange, image }) => ({ title: title.trim(), chipTitle, tag, description, priceRange, image })),
      rating: num(f.rating),
      reviewsCount: num(f.reviewsCount),
      goingCount: num(f.goingCount),
      priceForTwo: num(f.priceForTwo),
      venueType: f.venueType,
      music: f.music,
      timing: f.timing,
      ageLimit: f.ageLimit,
      statusLabel: f.statusLabel,
      slotsLeft: num(f.slotsLeft),
      isFeatured: f.isFeatured,
      isTrending: f.isTrending,
      isNearYou: f.isNearYou,
      isActive: f.isActive,
      sortOrder: num(f.sortOrder),
    }
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (!form.name.trim()) {
      toast.error('Name is required')
      return
    }
    if (form.rating !== '' && (Number(form.rating) < 0 || Number(form.rating) > 5)) {
      toast.error('Rating must be between 0 and 5')
      return
    }
    setSaving(true)
    try {
      const payload = buildPayload(form)
      if (editingId) await updateVenue(editingId, payload)
      else await createVenue(payload)
      setFormOpen(false)
    } catch {
      /* error toast shown by the api client */
    } finally {
      setSaving(false)
    }
  }

  function toggleCategory(cat) {
    if (cat === 'All') return
    set({ categories: form.categories.includes(cat) ? form.categories.filter((c) => c !== cat) : [...form.categories, cat] })
  }

  const columns = [
    {
      key: 'image',
      header: '',
      render: (row) =>
        row.imageUrls?.[0] ? (
          <img src={row.imageUrls[0]} alt="" className="h-12 w-16 rounded-md border border-zinc-800 object-cover" loading="lazy" />
        ) : (
          <div className="h-12 w-16 rounded-md border border-zinc-800 bg-elevated" />
        ),
    },
    { key: 'name', header: 'Name', render: (row) => <span className="font-medium text-zinc-100">{row.name}</span> },
    { key: 'location', header: 'Location', render: (row) => row.location || row.address || '—' },
    {
      key: 'rating',
      header: 'Rating',
      render: (row) => (
        <span className="inline-flex items-center gap-1 text-zinc-200">
          <Star size={13} className="fill-amber-400 text-amber-400" /> {Number(row.ratingValue ?? row.rating ?? 0).toFixed(1)}
        </span>
      ),
    },
    {
      key: 'price',
      header: 'Price',
      render: (row) => row.priceLabel || (row.priceForTwo ? `₹${row.priceForTwo} for two` : '—'),
    },
    {
      key: 'isFeatured',
      header: 'Featured',
      render: (row) => {
        // An inactive venue cannot be turned ON here; clicking explains why (a disabled switch could not).
        const blocked = row.isActive === false && !row.isFeatured
        return (
          <Tooltip content={blocked ? 'Inactive venue. Make it Active first, then it can be Featured.' : ''}>
            <Switch
              checked={!!row.isFeatured}
              className={blocked ? 'opacity-50 cursor-not-allowed' : undefined}
              onCheckedChange={(checked) => (blocked ? toast.error('This venue is inactive. Make it Active first, then it can be Featured.') : setFeatured(row.id || row._id, checked))}
            />
          </Tooltip>
        )
      },
    },
    {
      key: 'isTrending',
      header: 'Trending',
      render: (row) => (
        <div className="flex flex-col items-start gap-1">
          <Tooltip content={row.isActive === false && !row.isTrending ? 'Inactive venue. Make it Active first, then it can be added to Trending tonight.' : ''}>
            <Switch
              checked={!!row.isTrending}
              className={row.isActive === false && !row.isTrending ? 'opacity-50 cursor-not-allowed' : undefined}
              onCheckedChange={(checked) =>
                row.isActive === false && !row.isTrending
                  ? toast.error('This venue is inactive. Make it Active first, then it can be added to Trending tonight.')
                  : setTrending(row.id || row._id, checked)
              }
              aria-label="Show in Trending tonight"
            />
          </Tooltip>
          {row.isTrending && row.isActive === false ? (
            <Tooltip content="Inactive venues are hidden in the app, so this one will not appear in Trending tonight until it is made Active.">
              <span className="cursor-help text-[10px] font-medium leading-tight text-amber-400">Hidden — inactive</span>
            </Tooltip>
          ) : null}
        </div>
      ),
    },
    {
      key: 'isNearYou',
      header: "Don't miss",
      render: (row) => {
        const blocked = row.isActive === false && !row.isNearYou
        return (
          <div className="flex flex-col items-start gap-1">
            <Tooltip content={blocked ? 'Inactive venue. Make it Active first, then it can be added to Don\'t miss.' : ''}>
              <Switch
                checked={!!row.isNearYou}
                className={blocked ? 'opacity-50 cursor-not-allowed' : undefined}
                onCheckedChange={(checked) => (blocked ? toast.error('This venue is inactive. Make it Active first, then it can be added to Don\'t miss.') : setNearYou(row.id || row._id, checked))}
                aria-label="Show in Don&apos;t miss"
              />
            </Tooltip>
            {row.isNearYou && row.isActive === false ? (
              <Tooltip content="Inactive venues are hidden in the app, so this one will not appear in Don&apos;t miss until it is made Active.">
                <span className="cursor-help text-[10px] font-medium leading-tight text-amber-400">Hidden — inactive</span>
              </Tooltip>
            ) : null}
          </div>
        )
      },
    },
    {
      key: 'isActive',
      header: 'Active',
      render: (row) => <Badge variant={row.isActive === false ? 'danger' : 'success'}>{row.isActive === false ? 'Hidden' : 'Active'}</Badge>,
    },
    {
      key: 'actions',
      header: '',
      render: (row) => (
        <div className="flex gap-2">
          <Button variant="ghost" size="icon" onClick={() => openEdit(row)} aria-label={`Edit ${row.name}`}>
            <Pencil size={16} />
          </Button>
          <Button variant="ghost" size="icon" onClick={() => setConfirmId(row.id || row._id)} aria-label={`Delete ${row.name}`}>
            <Trash2 size={16} className="text-red-400" />
          </Button>
        </div>
      ),
    },
  ]

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-zinc-100">Venues</h1>
        <div className="flex items-center gap-2">
          <SearchInput
            className="w-64"
            placeholder="Search venues..."
            onSearch={(q) => {
              setSearch(q)
              setPage(1)
            }}
          />
          <Button onClick={openCreate}>
            <Plus size={16} />
            New Venue
          </Button>
        </div>
      </div>

      <div className="rounded-lg border border-zinc-800 bg-surface">
        <DataTable columns={columns} rows={rows} loading={loading} emptyMessage="No venues found." />
        <Pagination page={page} limit={limit} total={total} onPageChange={setPage} />
      </div>

      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>{editingId ? 'Edit Venue' : 'New Venue'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Name *" id="v-name"><Input id="v-name" {...bind('name')} /></Field>
              <Field label="Tagline" id="v-tagline"><Input id="v-tagline" {...bind('tagline')} /></Field>
              <Field label="Location (short)" id="v-location"><Input id="v-location" placeholder="1 MG Mall, MG Road" {...bind('location')} /></Field>
              <Field label="Address" id="v-address"><Input id="v-address" {...bind('address')} /></Field>
              <Field label="Latitude" id="v-lat"><Input id="v-lat" type="number" step="any" {...bind('latitude')} /></Field>
              <Field label="Longitude" id="v-lng"><Input id="v-lng" type="number" step="any" {...bind('longitude')} /></Field>
            </div>
            <Field label="Description" id="v-desc">
              <Textarea id="v-desc" {...bind('description')} />
            </Field>

            <ImageUploader value={form.imageUrls} onChange={(imageUrls) => set({ imageUrls })} uploadFn={uploadApi.image} label="Venue Images (first image is the cover)" />
            <VideoUploader
              value={form.videoUrl ? [form.videoUrl] : []}
              onChange={(v) => set({ videoUrl: v[0] || '' })}
              uploadFn={uploadApi.media}
              label="Venue Video"
            />

            <div>
              <p className="mb-2 text-sm font-medium text-zinc-300">Categories</p>
              <div className="flex flex-wrap gap-2">
                {Array.from(new Set([...categoryOptions, ...form.categories])).map((cat) => {
                  const on = form.categories.includes(cat)
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => toggleCategory(cat)}
                      className={cn(
                        'rounded-full border px-3 py-1 text-xs transition-colors',
                        on ? 'border-transparent bg-club-gradient text-white' : 'border-zinc-700 text-zinc-400 hover:text-zinc-100',
                        cat === 'All' && 'cursor-default opacity-80',
                      )}
                    >
                      {cat}
                    </button>
                  )
                })}
              </div>
            </div>

            <TagInput label="Amenities" value={form.amenities} onChange={(amenities) => set({ amenities })} placeholder="Valet, Live DJ... (Enter to add)" />
            <TagInput label="Offers" value={form.offers} onChange={(offers) => set({ offers })} placeholder="2+1 on cocktails... (Enter to add)" />

            <div>
              <div className="mb-2 flex items-center justify-between">
                <p className="text-sm font-medium text-zinc-300">Menus</p>
                <Button type="button" variant="secondary" size="sm" onClick={() => set({ menus: [...form.menus, { ...emptyMenu }] })}>
                  <Plus size={14} /> Add menu
                </Button>
              </div>
              <div className="space-y-2">
                {form.menus.map((m, i) => (
                  <MenuRow
                    key={m._id || i}
                    menu={m}
                    onChange={(next) => set({ menus: form.menus.map((x, idx) => (idx === i ? next : x)) })}
                    onRemove={() => set({ menus: form.menus.filter((_, idx) => idx !== i) })}
                  />
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Field label="Rating (0-5)" id="v-rating"><Input id="v-rating" type="number" step="0.1" min="0" max="5" {...bind('rating')} /></Field>
              <Field label="Reviews count" id="v-reviews"><Input id="v-reviews" type="number" min="0" {...bind('reviewsCount')} /></Field>
              <Field label="Going count" id="v-going"><Input id="v-going" type="number" min="0" {...bind('goingCount')} /></Field>
              <Field label="Price for two (₹)" id="v-price"><Input id="v-price" type="number" min="0" {...bind('priceForTwo')} /></Field>
              <Field label="Venue type" id="v-type"><Input id="v-type" placeholder="Night Club" {...bind('venueType')} /></Field>
              <Field label="Music" id="v-music"><Input id="v-music" placeholder="Techno, House" {...bind('music')} /></Field>
              <Field label="Timing" id="v-timing"><Input id="v-timing" placeholder="8 PM - 2 AM" {...bind('timing')} /></Field>
              <Field label="Age limit" id="v-age"><Input id="v-age" placeholder="21+" {...bind('ageLimit')} /></Field>
              <Field label="Status label" id="v-status"><Input id="v-status" placeholder="OPEN NOW" {...bind('statusLabel')} /></Field>
              <Field label="Slots left" id="v-slots"><Input id="v-slots" type="number" min="0" {...bind('slotsLeft')} /></Field>
              <Field label="Sort order" id="v-sort"><Input id="v-sort" type="number" {...bind('sortOrder')} /></Field>
            </div>

            <div className="flex flex-wrap gap-6">
              <label className="flex items-center gap-2 text-sm text-zinc-300">
                <Tooltip content={!form.isActive ? 'Turn Active on first, then this venue can be Featured.' : ''}>
                  <Switch
                    checked={form.isFeatured}
                    className={!form.isActive ? 'opacity-50 cursor-not-allowed' : undefined}
                    onCheckedChange={(v) => (!form.isActive ? toast.error('This venue is inactive. Turn Active on first, then it can be Featured.') : set({ isFeatured: v }))}
                  />
                </Tooltip> Featured
              </label>
              <label className="flex items-center gap-2 text-sm text-zinc-300">
                <Tooltip content={!form.isActive ? 'Turn Active on first, then this venue can be added to Trending tonight.' : ''}>
                  <Switch
                    checked={form.isTrending}
                    className={!form.isActive ? 'opacity-50 cursor-not-allowed' : undefined}
                    onCheckedChange={(v) => (!form.isActive ? toast.error('This venue is inactive. Turn Active on first, then it can be added to Trending tonight.') : set({ isTrending: v }))}
                  />
                </Tooltip> Show in "Trending tonight" (Home)
              </label>
              <label className="flex items-center gap-2 text-sm text-zinc-300">
                <Tooltip content={!form.isActive ? 'Turn Active on first, then this venue can be added to Don\'t miss.' : ''}>
                  <Switch
                    checked={form.isNearYou}
                    className={!form.isActive ? 'opacity-50 cursor-not-allowed' : undefined}
                    onCheckedChange={(v) => (!form.isActive ? toast.error('This venue is inactive. Turn Active on first, then it can be added to Don\'t miss.') : set({ isNearYou: v }))}
                  />
                </Tooltip> Show in "Don&apos;t miss" (Home)
              </label>
              <label className="flex items-center gap-2 text-sm text-zinc-300">
                <Switch checked={form.isActive} onCheckedChange={(v) => set(v ? { isActive: true } : { isActive: false, isFeatured: false, isTrending: false, isNearYou: false })} /> Active (visible in app)
              </label>
            </div>

            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setFormOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>{saving ? 'Saving...' : editingId ? 'Save changes' : 'Create venue'}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!confirmId}
        onOpenChange={(open) => !open && setConfirmId(null)}
        title="Delete this venue?"
        description="This cannot be undone."
        confirmLabel="Delete"
        onConfirm={() => confirmId && deleteVenue(confirmId)}
      />
    </div>
  )
}

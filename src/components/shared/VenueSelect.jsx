import { useEffect, useRef, useState } from 'react'
import { ChevronDown, Check } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

function StatusBadge({ venue }) {
  const inactive = venue.isActive === false
  return <Badge variant={inactive ? 'danger' : 'success'}>{inactive ? 'Inactive' : 'Active'}</Badge>
}

/**
 * Venue picker: venue name on the left, an Active / Inactive badge on the right.
 * (A native <select> cannot render badges inside its options, so this is a small custom dropdown.)
 * `value` is a venue id ('' = none).
 */
export function VenueSelect({ id, venues, value, onChange, emptyLabel = 'No venue' }) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef(null)
  const selected = venues.find((v) => (v.id || v._id) === value)

  useEffect(() => {
    if (!open) return undefined
    const onDown = (e) => { if (rootRef.current && !rootRef.current.contains(e.target)) setOpen(false) }
    const onKey = (e) => { if (e.key === 'Escape') { e.stopPropagation(); setOpen(false) } }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey, true)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey, true)
    }
  }, [open])

  const pick = (vid) => { onChange(vid); setOpen(false) }
  const rowCls = 'flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-sm hover:bg-elevated focus:bg-elevated focus:outline-none'

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        id={id}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="flex h-10 w-full items-center justify-between gap-3 rounded-md border border-zinc-700 bg-surface px-3 text-sm text-zinc-100 focus:outline-none focus:ring-2 focus:ring-fuchsia-600"
      >
        <span className="flex min-w-0 flex-1 items-center justify-between gap-3">
          <span className={cn('truncate', !selected && 'text-zinc-400')}>{selected ? selected.name : emptyLabel}</span>
          {selected ? <StatusBadge venue={selected} /> : null}
        </span>
        <ChevronDown size={16} className={cn('shrink-0 text-zinc-400 transition-transform', open && 'rotate-180')} />
      </button>

      {open ? (
        <ul role="listbox" className="absolute left-0 right-0 z-50 mt-1 max-h-60 overflow-auto rounded-md border border-zinc-700 bg-surface py-1 shadow-xl">
          <li role="option" aria-selected={!value}>
            <button type="button" className={cn(rowCls, 'text-zinc-300')} onClick={() => pick('')}>
              <span className="truncate">{emptyLabel}</span>
              {!value ? <Check size={14} className="shrink-0 text-fuchsia-400" /> : null}
            </button>
          </li>
          {venues.map((v) => {
            const vid = v.id || v._id
            return (
              <li key={vid} role="option" aria-selected={vid === value}>
                <button type="button" className={cn(rowCls, 'text-zinc-100')} onClick={() => pick(vid)}>
                  <span className="truncate">{v.name}</span>
                  <span className="flex shrink-0 items-center gap-2">
                    <StatusBadge venue={v} />
                    {vid === value ? <Check size={14} className="text-fuchsia-400" /> : null}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      ) : null}
    </div>
  )
}

import { useState } from 'react'
import { X } from 'lucide-react'

// Free-text chips: type and press Enter (or comma) to add, click x to remove.
export function TagInput({ value = [], onChange, placeholder = 'Type and press Enter', label, splitComma = true }) {
  const [draft, setDraft] = useState('')

  function commit() {
    const parts = (splitComma ? draft.split(',') : [draft]).map((s) => s.trim()).filter(Boolean)
    if (parts.length) onChange([...value, ...parts.filter((p) => !value.includes(p))])
    setDraft('')
  }

  return (
    <div>
      {label ? <p className="mb-1 text-sm font-medium text-zinc-300">{label}</p> : null}
      <div className="flex min-h-10 flex-wrap items-center gap-1.5 rounded-md border border-zinc-700 bg-surface px-2 py-1.5 focus-within:ring-2 focus-within:ring-fuchsia-600">
        {value.map((tag) => (
          <span key={tag} className="inline-flex items-center gap-1 rounded-full bg-elevated px-2.5 py-0.5 text-xs text-zinc-200">
            {tag}
            <button type="button" aria-label={`Remove ${tag}`} onClick={() => onChange(value.filter((t) => t !== tag))} className="text-zinc-400 hover:text-white">
              <X size={12} />
            </button>
          </span>
        ))}
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || (splitComma && e.key === ',')) {
              e.preventDefault()
              commit()
            } else if (e.key === 'Backspace' && !draft && value.length) {
              onChange(value.slice(0, -1))
            }
          }}
          onBlur={commit}
          placeholder={value.length ? '' : placeholder}
          className="min-w-[8rem] flex-1 bg-transparent px-1 text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none"
        />
      </div>
    </div>
  )
}

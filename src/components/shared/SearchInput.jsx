import { useEffect, useState } from 'react'
import { Search } from 'lucide-react'

// Debounced search box; calls onSearch(value) 350ms after typing stops.
export function SearchInput({ onSearch, placeholder = 'Search...', className = '' }) {
  const [text, setText] = useState('')
  useEffect(() => {
    const t = setTimeout(() => onSearch(text.trim()), 350)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text])
  return (
    <div className={`relative ${className}`}>
      <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
      <input
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={placeholder}
        className="h-10 w-full rounded-md border border-zinc-700 bg-surface pl-9 pr-3 text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-fuchsia-600"
      />
    </div>
  )
}

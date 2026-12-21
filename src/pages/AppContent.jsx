import { useEffect, useState } from 'react'
import { Save } from 'lucide-react'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { toast } from '@/components/ui/toaster'
import { TagInput } from '@/components/shared/TagInput'
import { appConfigApi } from '@/api/adminApi'

const SECTIONS = [
  { key: 'tickerMessages', title: 'Ticker messages', hint: 'Scrolling messages shown at the top of the app home screen.', placeholder: 'DJ Kyra @ Juliet tonight' },
  { key: 'venueCategories', title: 'Venue categories', hint: 'Filter chips on the venues screen. "All" is always kept first.', placeholder: 'Rooftop' },
  { key: 'interests', title: 'Interests', hint: 'Options users can pick on their profile.', placeholder: 'Techno' },
  { key: 'planBenefits', title: 'Plan benefits', hint: 'Benefit list shown on the subscription screen.', placeholder: 'VIP Table Reservations' },
]

function Section({ section, initial, onSaved }) {
  const [items, setItems] = useState(initial)
  const [saving, setSaving] = useState(false)
  const dirty = JSON.stringify(items) !== JSON.stringify(initial)

  async function save() {
    let value = items
    if (section.key === 'venueCategories') value = ['All', ...items.filter((c) => c !== 'All')]
    setSaving(true)
    try {
      const res = await appConfigApi.setSetting(section.key, value)
      toast.success(`${section.title} saved`)
      onSaved(res?.value ?? value)
    } catch {
      /* toast shown by api client */
    } finally {
      setSaving(false)
    }
  }

  return (
    <Card className="hover:translate-y-0">
      <CardHeader className="flex flex-row items-start justify-between gap-3">
        <div>
          <CardTitle>{section.title}</CardTitle>
          <p className="mt-0.5 text-xs text-muted">{section.hint}</p>
        </div>
        <Button size="sm" disabled={!dirty || saving} onClick={save}>
          <Save size={14} /> {saving ? 'Saving...' : 'Save'}
        </Button>
      </CardHeader>
      <CardContent>
        <TagInput value={items} onChange={setItems} placeholder={`${section.placeholder} (Enter to add)`} splitComma={section.key !== 'tickerMessages'} />
      </CardContent>
    </Card>
  )
}

export default function AppContent() {
  const [config, setConfig] = useState(null)

  useEffect(() => {
    appConfigApi
      .get()
      .then(setConfig)
      .catch(() => setConfig({}))
  }, [])

  return (
    <div>
      <div className="mb-6">
        <p className="mb-1 text-xs font-medium uppercase tracking-[0.18em] text-fuchsia-400">Mobile app</p>
        <h1 className="text-2xl font-bold text-zinc-100">App content</h1>
        <p className="mt-1 text-sm text-muted">Changes go live in the app the next time it loads its config.</p>
      </div>
      {!config ? (
        <Skeleton className="h-40 w-full" />
      ) : (
        <div className="space-y-4">
          {SECTIONS.map((s) => (
            <Section key={s.key} section={s} initial={config[s.key] || []} onSaved={(v) => setConfig((c) => ({ ...c, [s.key]: v }))} />
          ))}
        </div>
      )}
    </div>
  )
}

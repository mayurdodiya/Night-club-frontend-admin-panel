import { useState } from 'react'
import { Pencil, Plus, Trash2, Check } from 'lucide-react'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { toast } from '@/components/ui/toaster'
import { EmptyState } from '@/components/shared/EmptyState'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { TagInput } from '@/components/shared/TagInput'
import { useSubscriptions } from '@/hooks/useSubscriptions'

const TONES = ['silver', 'gold', 'platinum']

const emptyForm = {
  name: '',
  amount: '',
  duration: 'month',
  durationDays: '30',
  blurb: '',
  tone: 'silver',
  popular: false,
  perks: [],
  isActive: true,
  sortOrder: '',
}

export default function Subscriptions() {
  const { plans, loading, createPlan, updatePlan, deletePlan } = useSubscriptions()
  const [formOpen, setFormOpen] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [confirmId, setConfirmId] = useState(null)
  const [saving, setSaving] = useState(false)

  const set = (patch) => setForm((f) => ({ ...f, ...patch }))
  const bind = (key) => ({ value: form[key], onChange: (e) => set({ [key]: e.target.value }) })

  function openCreate() {
    setEditingId(null)
    setForm({ ...emptyForm, sortOrder: String((plans.length || 0) + 1) })
    setFormOpen(true)
  }

  function openEdit(plan) {
    setEditingId(plan.id || plan._id)
    setForm({
      name: plan.name || '',
      amount: String(plan.amount ?? ''),
      duration: plan.duration || 'month',
      durationDays: String(plan.durationDays ?? 30),
      blurb: plan.blurb || '',
      tone: plan.tone || 'silver',
      popular: !!plan.popular,
      perks: plan.perks || [],
      isActive: plan.isActive !== false,
      sortOrder: String(plan.sortOrder ?? ''),
    })
    setFormOpen(true)
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (!form.name.trim()) return toast.error('Name is required')
    if (form.amount === '' || Number(form.amount) < 0) return toast.error('Enter a valid amount')
    const payload = {
      name: form.name.trim(),
      amount: Number(form.amount),
      duration: form.duration,
      durationDays: Number(form.durationDays) || 30,
      blurb: form.blurb,
      tone: form.tone,
      popular: form.popular,
      perks: form.perks,
      isActive: form.isActive,
      sortOrder: Number(form.sortOrder) || 0,
    }
    setSaving(true)
    try {
      if (editingId) await updatePlan(editingId, payload)
      else await createPlan(payload)
      setFormOpen(false)
    } catch {
      /* toast shown by api client */
    } finally {
      setSaving(false)
    }
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-zinc-100">Subscriptions</h1>
        <Button onClick={openCreate}>
          <Plus size={16} />
          New Plan
        </Button>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-32 w-full" />
          ))}
        </div>
      ) : plans.length === 0 ? (
        <EmptyState message="No subscription plans found." />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {plans.map((plan) => (
            <Card key={plan.id || plan._id} className={plan.isActive === false ? 'opacity-60' : ''}>
              <CardHeader className="flex flex-row items-center justify-between">
                <div className="flex items-center gap-2">
                  <CardTitle>{plan.name || 'Plan'}</CardTitle>
                  {plan.popular ? <Badge variant="warning">Popular</Badge> : null}
                  {plan.isActive === false ? <Badge variant="danger">Inactive</Badge> : null}
                </div>
                <div className="flex gap-1">
                  <Button variant="ghost" size="icon" onClick={() => openEdit(plan)} aria-label={`Edit ${plan.name}`}>
                    <Pencil size={16} />
                  </Button>
                  <Button variant="ghost" size="icon" onClick={() => setConfirmId(plan.id || plan._id)} aria-label={`Delete ${plan.name}`}>
                    <Trash2 size={16} className="text-red-400" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <span className="text-2xl font-bold text-zinc-100">₹{plan.amount}</span>
                <p className="text-sm text-muted">per {plan.duration || 'period'}{plan.durationDays ? ` · ${plan.durationDays} days` : ''}</p>
                {plan.blurb ? <p className="mt-2 text-sm text-zinc-400">{plan.blurb}</p> : null}
                {plan.perks?.length ? (
                  <ul className="mt-3 space-y-1">
                    {plan.perks.map((perk) => (
                      <li key={perk} className="flex items-start gap-2 text-xs text-zinc-300">
                        <Check size={13} className="mt-0.5 shrink-0 text-emerald-400" />
                        {perk}
                      </li>
                    ))}
                  </ul>
                ) : null}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingId ? 'Edit Plan' : 'New Plan'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div><Label htmlFor="s-name">Name *</Label><Input id="s-name" placeholder="Gold" {...bind('name')} /></div>
              <div><Label htmlFor="s-amount">Amount (₹) *</Label><Input id="s-amount" type="number" min="0" {...bind('amount')} /></div>
              <div><Label htmlFor="s-duration">Duration label</Label><Input id="s-duration" placeholder="month" {...bind('duration')} /></div>
              <div><Label htmlFor="s-days">Duration (days)</Label><Input id="s-days" type="number" min="1" {...bind('durationDays')} /></div>
              <div>
                <Label htmlFor="s-tone">Colour tone</Label>
                <select
                  id="s-tone"
                  {...bind('tone')}
                  className="h-10 w-full rounded-md border border-zinc-700 bg-surface px-2 text-sm text-zinc-100 focus:outline-none focus:ring-2 focus:ring-fuchsia-600"
                >
                  {TONES.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>
              <div><Label htmlFor="s-sort">Sort order</Label><Input id="s-sort" type="number" {...bind('sortOrder')} /></div>
            </div>
            <div><Label htmlFor="s-blurb">Blurb</Label><Input id="s-blurb" {...bind('blurb')} /></div>
            <TagInput label="Perks" value={form.perks} onChange={(perks) => set({ perks })} placeholder="Add a perk and press Enter" splitComma={false} />
            <div className="flex flex-wrap gap-6">
              <label className="flex items-center gap-2 text-sm text-zinc-300"><Switch checked={form.popular} onCheckedChange={(v) => set({ popular: v })} /> Popular</label>
              <label className="flex items-center gap-2 text-sm text-zinc-300"><Switch checked={form.isActive} onCheckedChange={(v) => set({ isActive: v })} /> Active</label>
            </div>
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setFormOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>{saving ? 'Saving...' : editingId ? 'Save changes' : 'Create plan'}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!confirmId}
        onOpenChange={(open) => !open && setConfirmId(null)}
        title="Delete this plan?"
        description="Plans with active subscribers cannot be deleted — mark them inactive instead."
        confirmLabel="Delete"
        onConfirm={() => confirmId && deletePlan(confirmId).catch(() => {})}
      />
    </div>
  )
}

import { useEffect, useState, useCallback } from 'react'
import { subscriptionApi } from '@/api/subscriptionApi'
import { toast } from '@/components/ui/toaster'

export function useSubscriptions() {
  const [plans, setPlans] = useState([])
  const [loading, setLoading] = useState(true)

  const load = useCallback(() => {
    setLoading(true)
    subscriptionApi
      .list()
      .then((data) => setPlans(data.data || data.plans || data || []))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    load()
  }, [load])

  async function createPlan(payload) {
    await subscriptionApi.create(payload)
    toast.success('Plan created')
    load()
  }

  async function updatePlan(id, payload) {
    await subscriptionApi.update(id, typeof payload === 'object' ? payload : { amount: payload })
    toast.success('Plan updated')
    load()
  }

  async function deletePlan(id) {
    await subscriptionApi.remove(id)
    toast.success('Plan deleted')
    load()
  }

  return { plans, loading, createPlan, updatePlan, deletePlan, refetch: load }
}

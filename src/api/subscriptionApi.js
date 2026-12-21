import { client, USE_MOCK } from './client'
import { delay, mockDb } from '@/mocks/mockData'

let nextMockId = 100
const unwrap = (r) => r.data.data ?? r.data

export const subscriptionApi = {
  list: () => {
    if (USE_MOCK) return delay(mockDb.plans)
    return client.get('/subscription').then((r) => r.data)
  },
  create: (payload) => {
    if (USE_MOCK) {
      const plan = { _id: `plan-mock-${nextMockId++}`, ...payload }
      mockDb.plans.push(plan)
      return delay(plan)
    }
    return client.post('/subscription', payload).then(unwrap)
  },
  update: (id, payload) => {
    if (USE_MOCK) {
      const idx = mockDb.plans.findIndex((p) => p._id === id)
      if (idx !== -1) mockDb.plans[idx] = { ...mockDb.plans[idx], ...payload }
      return delay(mockDb.plans[idx])
    }
    return client.put(`/subscription/${id}`, payload).then(unwrap)
  },
  remove: (id) => {
    if (USE_MOCK) {
      mockDb.plans = mockDb.plans.filter((p) => p._id !== id)
      return delay({ success: true })
    }
    return client.delete(`/subscription/${id}`).then((r) => r.data)
  },
}

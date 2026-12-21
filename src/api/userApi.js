import { client, USE_MOCK } from './client'
import { delay, mockDb, paginate } from '@/mocks/mockData'

export const userApi = {
  list: (page = 1, limit = 10, { search = '', status = '' } = {}) => {
    if (USE_MOCK) {
      const q = search.trim().toLowerCase()
      let items = mockDb.users
      if (q) items = items.filter((u) => `${u.name} ${u.email} ${u.phone}`.toLowerCase().includes(q))
      return delay(paginate(items, page, limit))
    }
    return client
      .get('/user', { params: { page, limit, ...(search ? { search } : {}), ...(status ? { status } : {}) } })
      .then((r) => r.data)
  },
  get: (id) => {
    if (USE_MOCK) return delay({ ...(mockDb.users.find((u) => (u.id || u._id) === id) || {}), subscriptions: [], payments: [] })
    return client.get(`/user/${id}`).then((r) => r.data.data)
  },
  setStatus: (id, status) => {
    if (USE_MOCK) return delay({ id, status })
    return client.put(`/user/${id}/status`, { status }).then((r) => r.data.data ?? r.data)
  },
  remove: (id) => {
    if (USE_MOCK) return delay({ success: true })
    return client.delete(`/user/${id}`).then((r) => r.data)
  },
}

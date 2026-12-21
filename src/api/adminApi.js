import { client } from './client'

const unwrap = (r) => r.data.data ?? r.data
const list = (url, page = 1, limit = 10, params = {}) =>
  client.get(url, { params: { page, limit, ...params } }).then((r) => r.data)

export const statsApi = { get: () => client.get('/admin/stats').then(unwrap) }

export const offerApi = {
  banners: {
    list: (page, limit) => list('/offer/admin/list', page, limit),
    create: (p) => client.post('/offer', p).then(unwrap),
    update: (id, p) => client.put(`/offer/${id}`, p).then(unwrap),
    remove: (id) => client.delete(`/offer/${id}`).then((r) => r.data),
  },
  packages: {
    list: (page, limit) => list('/offer/packages/admin/list', page, limit),
    create: (p) => client.post('/offer/packages', p).then(unwrap),
    update: (id, p) => client.put(`/offer/packages/${id}`, p).then(unwrap),
    remove: (id) => client.delete(`/offer/packages/${id}`).then((r) => r.data),
  },
}

export const enquiryApi = {
  list: (page, limit, status) => list('/offer/enquiry/admin/list', page, limit, status ? { status } : {}),
  setStatus: (id, status) => client.put(`/offer/enquiry/${id}/status`, { status }).then(unwrap),
}

export const paymentApi = { list: (page, limit) => list('/payment/admin/list', page, limit) }

export const notificationApi = {
  list: (page, limit) => list('/notification/admin/list', page, limit),
  broadcast: (payload) => client.post('/notification/broadcast', payload).then((r) => r.data),
}

export const appConfigApi = {
  get: () => client.get('/app/config').then(unwrap),
  setSetting: (key, value) => client.put(`/app/settings/${key}`, { value }).then(unwrap),
}

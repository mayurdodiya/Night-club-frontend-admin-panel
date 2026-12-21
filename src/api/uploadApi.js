import { client, USE_MOCK } from './client'
import { delay } from '@/mocks/mockData'

function send(path, file) {
  const form = new FormData()
  form.append('file', file)
  return client.post(path, form).then((r) => r.data)
}

export const uploadApi = {
  image: (file) => (USE_MOCK ? delay({ url: URL.createObjectURL(file) }, 300) : send('/upload/image', file)),
  logo: (file) => (USE_MOCK ? delay({ url: URL.createObjectURL(file) }, 300) : send('/upload/logo', file)),
  // Images or videos (venue / event video, menu photos...). Resolves to { url, type, ... }.
  media: (file) => (USE_MOCK ? delay({ url: URL.createObjectURL(file), type: file.type.startsWith('video/') ? 'video' : 'image' }, 300) : send('/upload/media', file)),
}

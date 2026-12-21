import axios from 'axios'
import { toast } from '@/components/ui/toaster'

export const USE_MOCK = import.meta.env.VITE_USE_MOCK !== 'false'

const TOKEN_KEY = 'nightclub_admin_token'

export function getToken() {
  return localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY)
}
export function setToken(token, remember = true) {
  if (remember) {
    localStorage.setItem(TOKEN_KEY, token)
  } else {
    sessionStorage.setItem(TOKEN_KEY, token)
  }
}
export function clearToken() {
  localStorage.removeItem(TOKEN_KEY)
  sessionStorage.removeItem(TOKEN_KEY)
}

export const client = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:3005/api',
})

client.interceptors.request.use((config) => {
  const token = getToken()
  if (token) config.headers['x-auth-token'] = token
  return config
})

let unauthorizedHandler = null
export function onUnauthorized(handler) {
  unauthorizedHandler = handler
}

export function errorMessage(error, fallback = 'Something went wrong') {
  return error?.response?.data?.message || error?.message || fallback
}

client.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status
    const isLogin = error.config?.url?.includes('/auth/admin/login')
    if (status === 401 && !isLogin) {
      clearToken()
      unauthorizedHandler?.()
    }
    // Login shows its own message; callers can opt out with { silent: true }.
    if (!isLogin && !error.config?.silent && status !== 401) toast.error(errorMessage(error))
    return Promise.reject(error)
  },
)

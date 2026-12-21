import { useEffect, useState, useCallback } from 'react'
import { userApi } from '@/api/userApi'
import { toast } from '@/components/ui/toaster'

export function useUsers(page, limit, { search = '', status = '' } = {}) {
  const [rows, setRows] = useState([])
  const [total, setTotal] = useState(null)
  const [loading, setLoading] = useState(true)

  const load = useCallback(() => {
    setLoading(true)
    userApi
      .list(page, limit, { search, status })
      .then((data) => {
        setRows(data.data || data.users || data || [])
        setTotal(typeof data.total === 'number' ? data.total : null)
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [page, limit, search, status])

  useEffect(() => {
    load()
  }, [load])

  async function setStatus(id, next) {
    await userApi.setStatus(id, next)
    toast.success(next === 'blocked' ? 'User blocked' : 'User unblocked')
    load()
  }

  async function deleteUser(id) {
    await userApi.remove(id)
    toast.success('User deleted')
    load()
  }

  return { rows, total, loading, setStatus, deleteUser, refetch: load }
}

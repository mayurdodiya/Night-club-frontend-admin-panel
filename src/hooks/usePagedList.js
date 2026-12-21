import { useEffect, useState, useCallback } from 'react'

// Generic paginated loader for the simple admin lists (offers, enquiries, payments, notifications).
export function usePagedList(fetcher, page, limit, deps = []) {
  const [rows, setRows] = useState([])
  const [total, setTotal] = useState(null)
  const [loading, setLoading] = useState(true)

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const load = useCallback(() => {
    setLoading(true)
    fetcher(page, limit)
      .then((data) => {
        setRows(data.data || [])
        setTotal(typeof data.total === 'number' ? data.total : null)
      })
      .catch(() => {})
      .finally(() => setLoading(false))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, limit, ...deps])

  useEffect(() => {
    load()
  }, [load])

  return { rows, total, loading, refetch: load }
}

import { useEffect, useState, useCallback } from 'react'
import { venueApi } from '@/api/venueApi'
import { toast } from '@/components/ui/toaster'

export function useVenues(page, limit, search = "") {
  const [rows, setRows] = useState([])
  const [total, setTotal] = useState(null)
  const [loading, setLoading] = useState(true)

  const load = useCallback(() => {
    setLoading(true)
    venueApi
      .list(page, limit, search)
      .then((data) => {
        setRows(data.data || data.venues || data || [])
        setTotal(typeof data.total === 'number' ? data.total : null)
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [page, limit, search])

  useEffect(() => {
    load()
  }, [load])

  async function createVenue(payload) {
    await venueApi.create(payload)
    toast.success('Venue created')
    load()
  }

  async function updateVenue(id, payload) {
    await venueApi.update(id, payload)
    toast.success('Venue updated')
    load()
  }

  async function deleteVenue(id) {
    await venueApi.remove(id)
    toast.success('Venue deleted')
    load()
  }

  async function setFeatured(id, isFeatured) {
    await venueApi.setFeatured(id, isFeatured)
    toast.success(isFeatured ? 'Marked as featured' : 'Removed from featured')
    load()
  }

  // Home "Trending tonight" on/off. Sends only this one field, so nothing else on the venue changes.
  async function setTrending(id, isTrending) {
    await venueApi.update(id, { isTrending })
    toast.success(isTrending ? 'Added to Trending tonight' : 'Removed from Trending tonight')
    load()
  }

  // Home "Don\'t miss" on/off (only this one field is sent).
  async function setNearYou(id, isNearYou) {
    await venueApi.update(id, { isNearYou })
    toast.success(isNearYou ? 'Added to Don\'t miss' : 'Removed from Don\'t miss')
    load()
  }

  return { rows, total, loading, createVenue, updateVenue, deleteVenue, setFeatured, setTrending, setNearYou, refetch: load }
}

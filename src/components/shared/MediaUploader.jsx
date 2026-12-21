import { useRef, useState } from 'react'
import { Upload, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { toast } from '@/components/ui/toaster'

// Upload a single video (or list of videos) via uploadApi.media. value: string[]; max = 1 for a single video.
export function VideoUploader({ value = [], onChange, uploadFn, label = 'Video', max = 1 }) {
  const inputRef = useRef(null)
  const [uploading, setUploading] = useState(false)

  async function handleFile(e) {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    try {
      const result = await uploadFn(file)
      const url = result.url || result.data?.url
      if (!url) throw new Error('Upload response had no url field')
      onChange(max === 1 ? [url] : [...value, url])
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || 'Upload failed')
    } finally {
      setUploading(false)
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  return (
    <div>
      <p className="mb-2 text-sm font-medium text-zinc-300">{label}</p>
      <div className="mb-2 flex flex-wrap gap-2">
        {value.map((url, i) => (
          <div key={url + i} className="relative overflow-hidden rounded-md border border-zinc-700 bg-black">
            <video src={url} controls preload="metadata" className="h-24 w-40 object-cover" />
            <button
              type="button"
              onClick={() => onChange(value.filter((_, idx) => idx !== i))}
              className="absolute right-0 top-0 rounded-bl-md bg-black/70 p-0.5 text-white"
              aria-label="Remove video"
            >
              <X size={12} />
            </button>
          </div>
        ))}
      </div>
      <input ref={inputRef} type="file" accept="video/*" className="hidden" onChange={handleFile} />
      <Button type="button" variant="secondary" size="sm" disabled={uploading} onClick={() => inputRef.current?.click()}>
        <Upload size={14} />
        {uploading ? 'Uploading...' : value.length && max === 1 ? 'Replace video' : 'Add video'}
      </Button>
    </div>
  )
}

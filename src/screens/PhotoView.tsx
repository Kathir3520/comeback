import { useEffect, useRef, useState } from 'react'
import { Button } from '../components/ui'
import { deletePhoto, getPhoto, resizeImage, savePhoto } from '../lib/photos'

/** Your own photo for one exercise, stored only on this device. */
export function PhotoView({ exerciseId }: { exerciseId: string }) {
  const [url, setUrl] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const input = useRef<HTMLInputElement>(null)

  const load = async () => {
    const blob = await getPhoto(exerciseId)
    setUrl((old) => {
      if (old) URL.revokeObjectURL(old)
      return blob ? URL.createObjectURL(blob) : null
    })
  }
  useEffect(() => {
    void load()
    return () => setUrl((old) => (old && URL.revokeObjectURL(old), null))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [exerciseId])

  const pick = async (file?: File) => {
    if (!file) return
    setBusy(true)
    setError(null)
    try {
      await savePhoto(exerciseId, await resizeImage(file, 900))
      await load()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save the photo.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex aspect-[4/3] w-full flex-col items-center justify-center gap-3 bg-surface-2 p-4">
      {url ? (
        <img src={url} alt="Your photo for this exercise" className="max-h-[75%] max-w-full rounded-2xl object-contain" />
      ) : (
        <p className="max-w-64 text-center text-[14px] text-muted">Add a photo of the machine or your setup. It is resized and kept only on this device.</p>
      )}
      <div className="flex gap-2">
        <Button variant="secondary" disabled={busy} onClick={() => input.current?.click()}>
          {url ? 'Replace photo' : 'Add photo'}
        </Button>
        {url && (
          <Button variant="ghost" onClick={async () => { await deletePhoto(exerciseId); await load() }}>
            Remove
          </Button>
        )}
      </div>
      {error && <p className="text-[13px] text-danger">{error}</p>}
      <input ref={input} type="file" accept="image/*" className="hidden" onChange={(e) => { void pick(e.target.files?.[0]); e.target.value = '' }} />
    </div>
  )
}

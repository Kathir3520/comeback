// Exercise photos are resized on the device and kept in IndexedDB. Nothing leaves the phone.
const DB_NAME = 'comeback-photos'
const STORE = 'photos'

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') return reject(new Error('Photo storage is not available on this device.'))
    const req = indexedDB.open(DB_NAME, 1)
    req.onupgradeneeded = () => req.result.createObjectStore(STORE)
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error ?? new Error('Could not open photo storage.'))
  })
}

async function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openDB()
  return new Promise<T>((resolve, reject) => {
    const t = db.transaction(STORE, mode)
    const req = fn(t.objectStore(STORE))
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error ?? new Error('Photo storage error.'))
    t.oncomplete = () => db.close()
  })
}

export async function getPhoto(exerciseId: string): Promise<Blob | undefined> {
  try {
    return (await tx<Blob | undefined>('readonly', (s) => s.get(exerciseId) as IDBRequest<Blob | undefined>)) ?? undefined
  } catch {
    return undefined
  }
}

export async function savePhoto(exerciseId: string, blob: Blob): Promise<void> {
  await tx('readwrite', (s) => s.put(blob, exerciseId))
}

export async function deletePhoto(exerciseId: string): Promise<void> {
  await tx('readwrite', (s) => s.delete(exerciseId))
}

/** Resize an image so its longest side is at most maxSide pixels, as JPEG. */
export async function resizeImage(file: File, maxSide = 900): Promise<Blob> {
  const url = URL.createObjectURL(file)
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const i = new Image()
      i.onload = () => resolve(i)
      i.onerror = () => reject(new Error('That file could not be read as an image.'))
      i.src = url
    })
    const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight))
    const w = Math.max(1, Math.round(img.naturalWidth * scale))
    const h = Math.max(1, Math.round(img.naturalHeight * scale))
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Could not resize the image.')
    ctx.drawImage(img, 0, 0, w, h)
    return await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not save the image.'))), 'image/jpeg', 0.82),
    )
  } finally {
    URL.revokeObjectURL(url)
  }
}

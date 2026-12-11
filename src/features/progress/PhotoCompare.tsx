import { useEffect, useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Camera, Images, Trash2 } from 'lucide-react'
import { db } from '../../db'
import { Card } from '../../components/Card'
import { PhotoLog } from '../../db/schema'
import { formatDate, todayLocalDate } from '../../lib/localDate'
import { useToast } from '../../components/Toast'

/** Object URLs for stored blobs, revoked when the photo leaves the screen. */
function usePhotoUrl(photo: PhotoLog | undefined) {
  const blob = photo?.frontPhotoBlob ?? photo?.sidePhotoBlob ?? photo?.backPhotoBlob
  const url = useMemo(() => (blob ? URL.createObjectURL(blob) : undefined), [blob])
  useEffect(() => () => {
    if (url) URL.revokeObjectURL(url)
  }, [url])
  return url
}

function PhotoFrame({ photo, label }: { photo: PhotoLog; label: string }) {
  const url = usePhotoUrl(photo)
  return (
    <figure className="space-y-1.5">
      <div className="aspect-[3/4] overflow-hidden rounded-chip bg-cream-deep">
        {url && <img src={url} alt={`${label} progress photo, ${formatDate(photo.date)}`} className="h-full w-full object-cover" />}
      </div>
      <figcaption className="text-label">
        <span className="font-bold">{label}</span> <span className="text-ink-500">{formatDate(photo.date)}</span>
      </figcaption>
    </figure>
  )
}

export function PhotoCompare() {
  const photos = useLiveQuery(() => db.photoLogs.orderBy('date').toArray(), []) ?? []
  const toast = useToast()
  const [busy, setBusy] = useState(false)
  const first = photos[0]
  const latest = photos.length > 1 ? photos[photos.length - 1] : undefined

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setBusy(true)
    const id = await db.photoLogs.add({ date: todayLocalDate(), frontPhotoBlob: file })
    setBusy(false)
    toast({ message: 'Photo saved on this phone', undo: async () => { await db.photoLogs.delete(id) } })
  }

  async function removeLatest() {
    const target = latest ?? first
    if (target?.id === undefined) return
    await db.photoLogs.delete(target.id)
    toast({ message: 'Photo deleted', undo: async () => { await db.photoLogs.put(target) } })
  }

  return (
    <Card className="space-y-4">
      <div className="flex items-center gap-2">
        <Images size={18} aria-hidden="true" className="text-ink-500" />
        <h3 className="font-display text-lg font-bold">Progress photos</h3>
      </div>

      {first ? (
        <div className="grid grid-cols-2 gap-3">
          <PhotoFrame photo={first} label="First" />
          {latest ? (
            <PhotoFrame photo={latest} label="Latest" />
          ) : (
            <div className="flex aspect-[3/4] items-center justify-center rounded-chip border-2 border-dashed border-cream-edge p-3 text-center text-label text-ink-500">
              Your next photo shows up here, side by side with the first.
            </div>
          )}
        </div>
      ) : (
        <p className="text-label text-ink-500">
          Same spot, same light, every few weeks. Photos stay on this phone and never leave it.
        </p>
      )}

      <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
        <label
          className={`inline-flex min-h-[48px] w-fit cursor-pointer items-center gap-2 rounded-full bg-ink-900 px-6 text-[15px] font-bold text-white transition-transform duration-200 active:scale-[0.97] ${
            busy ? 'pointer-events-none opacity-40' : ''
          }`}
        >
          <Camera size={18} aria-hidden="true" />
          {busy ? 'Saving…' : first ? 'Add a photo' : 'Add your first photo'}
          <input type="file" accept="image/*" className="sr-only" onChange={handleUpload} />
        </label>
        {first && (
          <button
            type="button"
            onClick={removeLatest}
            className="inline-flex min-h-[48px] items-center gap-1.5 text-label font-bold text-ink-500 underline underline-offset-4"
          >
            <Trash2 size={15} aria-hidden="true" />
            Delete latest
          </button>
        )}
      </div>
    </Card>
  )
}

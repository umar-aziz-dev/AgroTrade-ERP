'use client'

import { useState, useTransition, useRef } from 'react'
import Image from 'next/image'
import { createClient } from '@/lib/supabase/client'
import { saveBusinessSettings, saveLogoUrl } from '@/app/actions/settings'

type Props = {
  initialName: string
  initialAddress: string
  initialPhone: string
  initialLogoUrl: string
}

const INPUT = 'w-full rounded border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-gray-900'

export default function BusinessSettingsClient({
  initialName, initialAddress, initialPhone, initialLogoUrl
}: Props) {
  const [name,    setName]    = useState(initialName)
  const [address, setAddress] = useState(initialAddress)
  const [phone,   setPhone]   = useState(initialPhone)
  const [logoUrl, setLogoUrl] = useState(initialLogoUrl)

  const [saveMsg,    setSaveMsg]    = useState<string | null>(null)
  const [saveError,  setSaveError]  = useState<string | null>(null)
  const [logoError,  setLogoError]  = useState<string | null>(null)
  const [uploading,  setUploading]  = useState(false)
  const [isPending,  startTransition] = useTransition()

  const fileRef = useRef<HTMLInputElement>(null)

  async function handleLogoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setLogoError('Only JPEG, PNG, or WebP images are accepted.')
      return
    }
    if (file.size > 2 * 1024 * 1024) {
      setLogoError('Image must be under 2 MB.')
      return
    }

    setLogoError(null)
    setUploading(true)

    try {
      const supabase = createClient()
      const ext = file.name.split('.').pop() ?? 'jpg'
      const path = `logo.${ext}`

      const { error: uploadError } = await supabase.storage
        .from('business-assets')
        .upload(path, file, { upsert: true, contentType: file.type })

      if (uploadError) {
        setLogoError(uploadError.message)
        return
      }

      const { data: urlData } = supabase.storage
        .from('business-assets')
        .getPublicUrl(path)

      // Bust cache so the browser fetches fresh image
      const freshUrl = urlData.publicUrl + `?t=${Date.now()}`

      const res = await saveLogoUrl(urlData.publicUrl)
      if (res.error) {
        setLogoError(res.error)
      } else {
        setLogoUrl(freshUrl)
      }
    } finally {
      setUploading(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setSaveMsg(null)
    setSaveError(null)

    const fd = new FormData(e.currentTarget)

    startTransition(async () => {
      const res = await saveBusinessSettings(fd)
      if (res.error) {
        setSaveError(res.error)
      } else {
        setSaveMsg('Settings saved.')
      }
    })
  }

  return (
    <div className="max-w-2xl space-y-8">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">Business Settings</h1>
        <p className="mt-1 text-sm text-gray-500">
          These details appear on invoices, credit notes, and debit notes.
        </p>
      </div>

      {/* Logo section */}
      <section className="rounded-lg border border-gray-200 bg-white p-5 space-y-4">
        <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">Business Logo</h2>

        <div className="flex items-start gap-6">
          <div className="flex-shrink-0">
            {logoUrl ? (
              <Image
                src={logoUrl}
                alt="Business logo"
                width={120}
                height={60}
                className="rounded border border-gray-200 object-contain bg-gray-50"
                style={{ maxHeight: 60, width: 'auto' }}
                unoptimized
              />
            ) : (
              <div className="w-32 h-16 rounded border border-dashed border-gray-300 bg-gray-50 flex items-center justify-center text-xs text-gray-400">
                No logo yet
              </div>
            )}
          </div>
          <div className="space-y-2">
            <input
              ref={fileRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleLogoUpload}
              className="block text-sm text-gray-600 file:mr-3 file:py-1.5 file:px-3 file:rounded file:border file:border-gray-300 file:text-sm file:font-medium file:text-gray-700 file:bg-white hover:file:bg-gray-50 file:cursor-pointer"
            />
            <p className="text-xs text-gray-400">JPEG, PNG, or WebP · max 2 MB</p>
            {uploading   && <p className="text-xs text-blue-600">Uploading…</p>}
            {logoError   && <p className="text-xs text-red-600">{logoError}</p>}
            {!uploading && !logoError && logoUrl && (
              <p className="text-xs text-green-600">Logo saved.</p>
            )}
          </div>
        </div>
      </section>

      {/* Business info form */}
      <form onSubmit={handleSubmit}>
        <section className="rounded-lg border border-gray-200 bg-white p-5 space-y-4">
          <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">Business Information</h2>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Business Name *</label>
            <input
              type="text"
              name="business_name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. AgroTrade Distributors"
              className={INPUT}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Address</label>
            <textarea
              name="business_address"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              rows={3}
              placeholder="Street, City, Postal Code"
              className={INPUT}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
            <input
              type="text"
              name="business_phone"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="e.g. +92 300 1234567"
              className={INPUT}
            />
          </div>
        </section>

        {saveError && (
          <p className="mt-3 rounded border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{saveError}</p>
        )}
        {saveMsg && (
          <p className="mt-3 rounded border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">{saveMsg}</p>
        )}

        <div className="mt-4 flex justify-end">
          <button
            type="submit"
            disabled={isPending}
            className="rounded bg-gray-900 px-6 py-2 text-sm font-medium text-white hover:bg-gray-700 disabled:opacity-50"
          >
            {isPending ? 'Saving…' : 'Save Settings'}
          </button>
        </div>
      </form>
    </div>
  )
}

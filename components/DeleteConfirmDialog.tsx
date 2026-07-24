'use client'

import { useState } from 'react'

type Props = {
  open: boolean
  title: string
  message: string
  confirmWord: string
  confirmLabel?: string
  onConfirm: () => void
  onCancel: () => void
  pending?: boolean
}

export default function DeleteConfirmDialog({
  open,
  title,
  message,
  confirmWord,
  confirmLabel = 'Delete permanently',
  onConfirm,
  onCancel,
  pending = false,
}: Props) {
  const [typed, setTyped] = useState('')

  if (!open) return null

  function close() {
    setTyped('')
    onCancel()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/30" onClick={close} aria-hidden />
      <div className="relative z-50 w-full max-w-sm rounded-lg bg-white p-6 shadow-xl">
        <h3 className="text-base font-semibold text-gray-900">{title}</h3>
        <p className="mt-2 text-sm text-gray-600">{message}</p>
        <p className="mt-3 text-sm text-gray-700">
          Type <span className="font-semibold">{confirmWord}</span> to confirm:
        </p>
        <input
          autoFocus
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          className="mt-2 w-full rounded border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-red-600"
        />
        <div className="mt-5 flex justify-end gap-3">
          <button
            type="button"
            onClick={close}
            className="rounded border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={typed !== confirmWord || pending}
            onClick={() => { onConfirm(); setTyped('') }}
            className="rounded bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-40"
          >
            {pending ? 'Deleting…' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}

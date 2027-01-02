import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { normalizeSuggestionUrl, submitSuggestion } from '../lib/suggestions'

interface SuggestShowModalProps {
  onClose: () => void
}

export function SuggestShowModal({ onClose }: SuggestShowModalProps) {
  const closeRef = useRef<HTMLButtonElement>(null)
  const [showName, setShowName] = useState('')
  const [url, setUrl] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent'>('idle')

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeRef.current?.focus()
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = previousOverflow
    }
  }, [onClose])

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    const name = showName.trim()
    if (!name) {
      setError('Enter the show name.')
      return
    }
    const normalized = normalizeSuggestionUrl(url)
    if (!normalized) {
      setError('Enter a valid show URL.')
      return
    }
    setError(null)
    setStatus('sending')
    try {
      await submitSuggestion(name, normalized)
      setStatus('sent')
    } catch {
      setStatus('idle')
      setError('Could not submit the suggestion. Please try again.')
    }
  }

  return (
    <div className="modal-backdrop" data-testid="suggest-backdrop" onClick={onClose}>
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="suggest-title"
        onClick={(e) => e.stopPropagation()}
      >
        <button ref={closeRef} type="button" className="modal__close" aria-label="Close" onClick={onClose}>
          ×
        </button>
        <h2 id="suggest-title" className="modal__title">
          Suggest Missing Show
        </h2>
        {status === 'sent' ? (
          <p className="suggest__done">Thanks. Your suggestion was submitted.</p>
        ) : (
          <form className="suggest" onSubmit={onSubmit}>
            <label className="suggest__field" htmlFor="suggest-name">
              <span>Show name</span>
              <input
                id="suggest-name"
                name="showName"
                type="text"
                value={showName}
                onChange={(e) => setShowName(e.target.value)}
                autoComplete="off"
                required
              />
            </label>
            <label className="suggest__field" htmlFor="suggest-url">
              <span>URL</span>
              <input
                id="suggest-url"
                name="url"
                type="text"
                inputMode="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                autoComplete="off"
                required
              />
            </label>
            {error && (
              <p className="suggest__error" role="alert">
                {error}
              </p>
            )}
            <button type="submit" className="button button--active" disabled={status === 'sending'}>
              {status === 'sending' ? 'Submitting…' : 'Submit'}
            </button>
          </form>
        )}
      </div>
    </div>
  )
}

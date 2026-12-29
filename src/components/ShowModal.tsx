import { useEffect, useRef } from 'react'
import type { ReactNode } from 'react'
import type { Show } from '../types'
import { exhibitorListLabel } from '../lib/filters'

interface ShowModalProps {
  show: Show
  onClose: () => void
}

function ExternalLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  )
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  if (children === null || children === undefined || children === '') return null
  return (
    <div className="modal__row">
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  )
}

export function ShowModal({ show, onClose }: ShowModalProps) {
  const closeRef = useRef<HTMLButtonElement>(null)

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

  const place = [show.location, show.city, show.country].filter(Boolean).join(', ')
  const listLabel = exhibitorListLabel(show)

  return (
    <div className="modal-backdrop" onClick={onClose} data-testid="modal-backdrop">
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <button ref={closeRef} type="button" className="modal__close" aria-label="Close" onClick={onClose}>
          ×
        </button>
        <h2 id="modal-title" className="modal__title">
          {show.name}
          {show.flagship && <span className="badge badge--flagship">Flagship</span>}
        </h2>
        <dl className="modal__details">
          <Row label="Date">
            {show.dateDisplay} ({show.startDate} to {show.endDate})
          </Row>
          <Row label="Venue / City / Country">{place}</Row>
          <Row label="Organizer">{show.organizer}</Row>
          <Row label="Frequency">{show.frequency}</Row>
          <Row label="Next edition">{show.nextEdition}</Row>
          <Row label="Product groups">{show.productGroups}</Row>
          <Row label="Application areas">{show.applicationAreas}</Row>
          <Row label="Space (sqm)">{show.spaceSqm}</Row>
          <Row label="Exhibitors">{show.numExhibitors}</Row>
          <Row label="Exhibitor countries">{show.exhibitorCountries}</Row>
          <Row label="Attendees">{show.numAttendees}</Row>
          <Row label="Attendee countries">{show.attendeeCountries}</Row>
          <Row label="Website">
            {show.websiteUrl ? <ExternalLink href={show.websiteUrl}>{show.website ?? show.websiteUrl}</ExternalLink> : show.website}
          </Row>
          <Row label="Exhibitor list (current)">
            {show.exhibitorListStatus === 'Available' && show.exhibitorListUrl ? (
              <ExternalLink href={show.exhibitorListUrl}>{listLabel}</ExternalLink>
            ) : (
              listLabel
            )}
          </Row>
          <Row label="Past exhibitor list">
            {show.pastExhibitorListUrl ? (
              <ExternalLink href={show.pastExhibitorListUrl}>View past exhibitor list</ExternalLink>
            ) : (
              'Not Available'
            )}
          </Row>
          <Row label="Remarks">{show.remarks}</Row>
        </dl>
      </div>
    </div>
  )
}

import type { Show } from '../types'
import { exhibitorListLabel } from '../lib/filters'

interface ShowCardProps {
  show: Show
  onOpen: (show: Show) => void
}

export function ShowCard({ show, onOpen }: ShowCardProps) {
  const label = exhibitorListLabel(show)
  const available = show.exhibitorListStatus === 'Available' && !!show.exhibitorListUrl
  return (
    <article
      className="card"
      role="button"
      tabIndex={0}
      aria-label={`View details for ${show.name}`}
      onClick={() => onOpen(show)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onOpen(show)
        }
      }}
    >
      <h2 className="card__name">
        {show.name}
        {show.flagship && <span className="badge badge--flagship">Flagship</span>}
      </h2>
      <p className="card__line">
        <span className="card__key">Country:</span> {show.country}
      </p>
      <p className="card__line">
        <span className="card__key">Date:</span> {show.dateDisplay}
      </p>
      <p className="card__line">
        <span className="card__key">Exhibitor list:</span>{' '}
        {available ? (
          <a
            className="card__link"
            href={show.exhibitorListUrl ?? undefined}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => e.stopPropagation()}
          >
            {label}
          </a>
        ) : (
          <span className="card__muted">{label}</span>
        )}
      </p>
    </article>
  )
}

import { useMemo, useState } from 'react'
import type { Show } from '../types'
import {
  DEFAULT_FILTERS,
  filterShows,
  formatWindowLabel,
  getActiveDateWindow,
  isDefaultFilters,
  uniqueCountries,
  type FilterState,
} from '../lib/filters'
import { FilterBar } from './FilterBar'
import { ShowCard } from './ShowCard'
import { ShowModal } from './ShowModal'
import { SuggestShowModal } from './SuggestShowModal'

interface MonitorPageProps {
  shows: Show[]
  /** Injectable for tests; defaults to the real current date. */
  today?: Date
  onBack?: () => void
}

export function MonitorPage({ shows, today, onBack }: MonitorPageProps) {
  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS)
  const [columns, setColumns] = useState<2 | 3>(3)
  const [selected, setSelected] = useState<Show | null>(null)
  const [suggestOpen, setSuggestOpen] = useState(false)
  const now = useMemo(() => today ?? new Date(), [today])

  const countries = useMemo(() => uniqueCountries(shows), [shows])
  const visible = useMemo(() => filterShows(shows, filters, now), [shows, filters, now])
  const windowLabel = formatWindowLabel(getActiveDateWindow(now, filters))

  return (
    <div className="monitor">
      <header className="monitor__header">
        <div>
          {onBack && (
            <button type="button" className="link-button" onClick={onBack}>
              ← Home
            </button>
          )}
          <h1 className="monitor__title">Competitor Shows Monitor</h1>
        </div>
        <div className="monitor__actions">
          <button
            type="button"
            className={`button ${filters.currentMonthOnly ? 'button--active' : 'button--ghost'}`}
            aria-pressed={filters.currentMonthOnly}
            onClick={() => setFilters((prev) => ({ ...prev, currentMonthOnly: !prev.currentMonthOnly }))}
          >
            Current Month Shows
          </button>
          <button type="button" className="button button--ghost" onClick={() => setSuggestOpen(true)}>
            Suggest Missing Show
          </button>
        </div>
      </header>

      <FilterBar
        filters={filters}
        countries={countries}
        columns={columns}
        onChange={setFilters}
        onColumnsChange={setColumns}
      />

      <div className="monitor__summary">
        <p aria-live="polite">
          Showing {visible.length} {visible.length === 1 ? 'show' : 'shows'} ({windowLabel})
        </p>
        {!isDefaultFilters(filters) && (
          <button type="button" className="button button--ghost" onClick={() => setFilters(DEFAULT_FILTERS)}>
            Reset Filters
          </button>
        )}
      </div>

      {visible.length === 0 ? (
        <p className="monitor__empty">No shows match the current filters.</p>
      ) : (
        <div className={`grid grid--cols-${columns}`} data-testid="show-grid" data-columns={columns}>
          {visible.map((show) => (
            <ShowCard key={show.id} show={show} onOpen={setSelected} />
          ))}
        </div>
      )}

      {selected && <ShowModal show={selected} onClose={() => setSelected(null)} />}
      {suggestOpen && <SuggestShowModal onClose={() => setSuggestOpen(false)} />}
    </div>
  )
}

import type { ExhibitorListStatus, Show } from '../types'

export type SortOrder = 'asc' | 'desc'
export type AvailabilityFilter = 'all' | ExhibitorListStatus

export interface FilterState {
  sort: SortOrder
  /** Number of coming months after the current month (1-6). */
  months: number
  /** When true, show only the current month (overrides `months`). */
  currentMonthOnly: boolean
  /** Country name, or "all". */
  country: string
  availability: AvailabilityFilter
}

export const MONTH_OPTIONS = [1, 2, 3, 4, 5, 6] as const

export const DEFAULT_FILTERS: FilterState = {
  sort: 'asc',
  months: 3,
  currentMonthOnly: false,
  country: 'all',
  availability: 'all',
}

export interface DateWindow {
  /** First day of the current month, YYYY-MM-DD. */
  start: string
  /** Last day of (current month + months), YYYY-MM-DD. */
  end: string
}

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

function pad(n: number): string {
  return String(n).padStart(2, '0')
}

function toIso(year: number, monthIndex: number, day: number): string {
  const d = new Date(Date.UTC(year, monthIndex, day))
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`
}

/**
 * Current month plus the coming `months` months.
 * e.g. 30 Dec 2026 with months=3 -> 2026-12-01 .. 2027-03-31.
 */
export function getDateWindow(today: Date, months: number): DateWindow {
  const year = today.getFullYear()
  const month = today.getMonth()
  return {
    start: toIso(year, month, 1),
    // Day 0 of the month after (current + months) is the last day of (current + months).
    end: toIso(year, month + months + 1, 0),
  }
}

/** "2026-12-01" -> "Dec 2026" */
export function formatMonthYear(iso: string): string {
  const [y, m] = iso.split('-').map(Number)
  return `${MONTH_NAMES[m - 1]} ${y}`
}

export function getActiveDateWindow(today: Date, filters: Pick<FilterState, 'months' | 'currentMonthOnly'>): DateWindow {
  return getDateWindow(today, filters.currentMonthOnly ? 0 : filters.months)
}

export function formatWindowLabel(window: DateWindow): string {
  const startLabel = formatMonthYear(window.start)
  const endLabel = formatMonthYear(window.end)
  return startLabel === endLabel ? startLabel : `${startLabel} – ${endLabel}`
}

export function isInWindow(show: Show, window: DateWindow): boolean {
  return show.startDate >= window.start && show.startDate <= window.end
}

export function compareShows(a: Show, b: Show): number {
  if (a.startDate !== b.startDate) return a.startDate < b.startDate ? -1 : 1
  if (a.endDate !== b.endDate) return a.endDate < b.endDate ? -1 : 1
  return a.name.localeCompare(b.name)
}

export function sortShows(shows: Show[], order: SortOrder): Show[] {
  const sorted = [...shows].sort(compareShows)
  return order === 'desc' ? sorted.reverse() : sorted
}

export function filterShows(shows: Show[], filters: FilterState, today: Date): Show[] {
  const window = getActiveDateWindow(today, filters)
  const matched = shows.filter(
    (show) =>
      isInWindow(show, window) &&
      (filters.country === 'all' || show.country === filters.country) &&
      (filters.availability === 'all' || show.exhibitorListStatus === filters.availability),
  )
  return sortShows(matched, filters.sort)
}

export function uniqueCountries(shows: Show[]): string[] {
  return [...new Set(shows.map((s) => s.country).filter(Boolean))].sort((a, b) => a.localeCompare(b))
}

export function isDefaultFilters(filters: FilterState): boolean {
  return (
    filters.sort === DEFAULT_FILTERS.sort &&
    filters.months === DEFAULT_FILTERS.months &&
    filters.currentMonthOnly === DEFAULT_FILTERS.currentMonthOnly &&
    filters.country === DEFAULT_FILTERS.country &&
    filters.availability === DEFAULT_FILTERS.availability
  )
}

export function exhibitorListLabel(show: Show): string {
  if (show.exhibitorListStatus === 'Available' && show.exhibitorListUpdatedAt) {
    return `Available (Updated: ${show.exhibitorListUpdatedAt})`
  }
  return show.exhibitorListStatus
}

import { describe, expect, it } from 'vitest'
import type { Show } from '../types'
import {
  DEFAULT_FILTERS,
  exhibitorListLabel,
  filterShows,
  formatWindowLabel,
  getActiveDateWindow,
  getDateWindow,
  sortShows,
  uniqueCountries,
} from './filters'
import { shows } from '../data/shows'

const DEC_30_2026 = new Date(2026, 11, 30)

function makeShow(partial: Partial<Show> & Pick<Show, 'id' | 'startDate'>): Show {
  return {
    sourceRow: 0,
    name: partial.id,
    month: 'Jan',
    dateDisplay: '',
    endDate: partial.startDate,
    country: 'USA',
    city: null,
    location: null,
    organizer: null,
    frequency: null,
    nextEdition: null,
    productGroups: null,
    applicationAreas: null,
    spaceSqm: null,
    numExhibitors: null,
    exhibitorCountries: null,
    numAttendees: null,
    attendeeCountries: null,
    website: null,
    websiteUrl: null,
    exhibitorListStatus: 'Not Available',
    exhibitorListUrl: null,
    pastExhibitorListUrl: null,
    remarks: null,
    flagship: false,
    ...partial,
  }
}

describe('date window', () => {
  it('Dec 30, 2026 + 3 months covers Dec 2026 through Mar 2027', () => {
    const w = getDateWindow(DEC_30_2026, 3)
    expect(w).toEqual({ start: '2026-12-01', end: '2027-03-31' })
    expect(formatWindowLabel(w)).toBe('Dec 2026 – Mar 2027')
  })

  it('Dec 30, 2026 + 1 month covers Dec 2026 through Jan 2027', () => {
    expect(getDateWindow(DEC_30_2026, 1)).toEqual({ start: '2026-12-01', end: '2027-01-31' })
  })

  it('Dec 30, 2026 + 6 months covers Dec 2026 through Jun 2027', () => {
    expect(getDateWindow(DEC_30_2026, 6)).toEqual({ start: '2026-12-01', end: '2027-06-30' })
  })

  it('currentMonthOnly covers only the current month and formats as a single month', () => {
    const jan2 = new Date(2027, 0, 2)
    const w = getActiveDateWindow(jan2, { months: 3, currentMonthOnly: true })
    expect(w).toEqual({ start: '2027-01-01', end: '2027-01-31' })
    expect(formatWindowLabel(w)).toBe('Jan 2027')
    const current = filterShows(shows, { ...DEFAULT_FILTERS, currentMonthOnly: true }, jan2)
    const expected = shows.filter((s) => s.startDate >= '2027-01-01' && s.startDate <= '2027-01-31')
    expect(current).toHaveLength(expected.length)
    expect(current.length).toBeGreaterThan(0)
  })

  it('handles February end-of-month in a non-leap and leap year', () => {
    expect(getDateWindow(new Date(2026, 11, 1), 2).end).toBe('2027-02-28')
    expect(getDateWindow(new Date(2027, 10, 15), 3).end).toBe('2028-02-29')
  })

  it('filters real data to the window by startDate', () => {
    const three = filterShows(shows, { ...DEFAULT_FILTERS, months: 3 }, DEC_30_2026)
    expect(three.length).toBeGreaterThan(0)
    for (const s of three) {
      expect(s.startDate >= '2026-12-01' && s.startDate <= '2027-03-31').toBe(true)
    }
    const expected3 = shows.filter((s) => s.startDate >= '2026-12-01' && s.startDate <= '2027-03-31').length
    expect(three).toHaveLength(expected3)

    const one = filterShows(shows, { ...DEFAULT_FILTERS, months: 1 }, DEC_30_2026)
    expect(one).toHaveLength(shows.filter((s) => s.startDate <= '2027-01-31').length)

    const six = filterShows(shows, { ...DEFAULT_FILTERS, months: 6 }, DEC_30_2026)
    expect(six).toHaveLength(shows.filter((s) => s.startDate <= '2027-06-30').length)
    expect(one.length).toBeLessThan(three.length)
    expect(three.length).toBeLessThan(six.length)
  })

  it('includes a show starting on the last day of the window and excludes the next day', () => {
    const data = [
      makeShow({ id: 'in', startDate: '2027-03-31' }),
      makeShow({ id: 'out', startDate: '2027-04-01' }),
      makeShow({ id: 'before', startDate: '2026-11-30' }),
      makeShow({ id: 'dec', startDate: '2026-12-01' }),
    ]
    const ids = filterShows(data, DEFAULT_FILTERS, DEC_30_2026).map((s) => s.id)
    expect(ids).toEqual(['dec', 'in'])
  })
})

describe('sorting', () => {
  const data = [
    makeShow({ id: 'b', startDate: '2027-02-10' }),
    makeShow({ id: 'a', startDate: '2027-01-05' }),
    makeShow({ id: 'c', startDate: '2027-03-01' }),
  ]

  it('sorts ascending by start date', () => {
    expect(sortShows(data, 'asc').map((s) => s.id)).toEqual(['a', 'b', 'c'])
    expect(filterShows(data, { ...DEFAULT_FILTERS, sort: 'asc' }, DEC_30_2026).map((s) => s.id)).toEqual(['a', 'b', 'c'])
  })

  it('sorts descending by start date', () => {
    expect(sortShows(data, 'desc').map((s) => s.id)).toEqual(['c', 'b', 'a'])
    expect(filterShows(data, { ...DEFAULT_FILTERS, sort: 'desc' }, DEC_30_2026).map((s) => s.id)).toEqual(['c', 'b', 'a'])
  })

  it('real data is ordered by startDate', () => {
    const asc = filterShows(shows, { ...DEFAULT_FILTERS, months: 6, sort: 'asc' }, DEC_30_2026)
    for (let i = 1; i < asc.length; i++) expect(asc[i - 1].startDate <= asc[i].startDate).toBe(true)
    const desc = filterShows(shows, { ...DEFAULT_FILTERS, months: 6, sort: 'desc' }, DEC_30_2026)
    for (let i = 1; i < desc.length; i++) expect(desc[i - 1].startDate >= desc[i].startDate).toBe(true)
  })
})

describe('country filter and USA normalization', () => {
  it('filters by country within the window', () => {
    const result = filterShows(shows, { ...DEFAULT_FILTERS, months: 6, country: 'Germany' }, DEC_30_2026)
    expect(result.length).toBeGreaterThan(0)
    expect(result.every((s) => s.country === 'Germany')).toBe(true)
  })

  it('has no "United States" and lists USA once', () => {
    expect(shows.some((s) => s.country === 'United States')).toBe(false)
    const countries = uniqueCountries(shows)
    expect(countries).toContain('USA')
    expect(countries.filter((c) => c === 'USA')).toHaveLength(1)
    const usa = filterShows(shows, { ...DEFAULT_FILTERS, months: 6, country: 'USA' }, new Date(2027, 0, 1))
    expect(usa.length).toBeGreaterThan(0)
    expect(usa.every((s) => s.country === 'USA')).toBe(true)
  })

  it('country list is trimmed and sorted', () => {
    const countries = uniqueCountries(shows)
    expect(countries.every((c) => c === c.trim())).toBe(true)
    expect(countries).toEqual([...countries].sort((a, b) => a.localeCompare(b)))
  })
})

describe('exhibitor list availability filter', () => {
  it('filters Available', () => {
    const result = filterShows(shows, { ...DEFAULT_FILTERS, months: 6, availability: 'Available' }, DEC_30_2026)
    expect(result.length).toBeGreaterThan(0)
    expect(result.every((s) => s.exhibitorListStatus === 'Available' && !!s.exhibitorListUrl)).toBe(true)
  })

  it('filters Not Available', () => {
    const result = filterShows(shows, { ...DEFAULT_FILTERS, months: 6, availability: 'Not Available' }, DEC_30_2026)
    expect(result.length).toBeGreaterThan(0)
    expect(result.every((s) => s.exhibitorListStatus === 'Not Available' && s.exhibitorListUrl === null)).toBe(true)
  })

  it('Available + Not Available equals All', () => {
    const base = { ...DEFAULT_FILTERS, months: 6 }
    const all = filterShows(shows, base, DEC_30_2026)
    const a = filterShows(shows, { ...base, availability: 'Available' }, DEC_30_2026)
    const n = filterShows(shows, { ...base, availability: 'Not Available' }, DEC_30_2026)
    expect(a.length + n.length).toBe(all.length)
  })

  it('renders the updated badge when exhibitorListUpdatedAt is set', () => {
    const s = makeShow({ id: 'u', startDate: '2027-01-01', exhibitorListStatus: 'Available', exhibitorListUpdatedAt: '05-Jan' })
    expect(exhibitorListLabel(s)).toBe('Available (Updated: 05-Jan)')
    expect(exhibitorListLabel(makeShow({ id: 'n', startDate: '2027-01-01' }))).toBe('Not Available')
  })
})

import { describe, expect, it } from 'vitest'
import raw from './shows.json'

const ISO = /^\d{4}-\d{2}-\d{2}$/
const INTERNAL_KEYS = [
  'oneshot', 'internal', 'internalNotes', 'folderPath', 'folderStatus', 'Z', 'AA', 'AB', 'AC', 'AD',
]
const ALLOWED_KEYS = new Set([
  'id', 'sourceRow', 'name', 'month', 'dateDisplay', 'startDate', 'endDate', 'country', 'city', 'location',
  'organizer', 'frequency', 'nextEdition', 'productGroups', 'applicationAreas', 'spaceSqm', 'numExhibitors',
  'exhibitorCountries', 'numAttendees', 'attendeeCountries', 'website', 'websiteUrl', 'exhibitorListStatus',
  'exhibitorListUrl', 'exhibitorListUpdatedAt', 'pastExhibitorListUrl', 'remarks', 'flagship',
])

type Row = Record<string, unknown>
const rows = raw as Row[]

describe('shows.json integrity', () => {
  it('contains the imported 2027 shows', () => {
    expect(rows.length).toBe(411)
  })

  it('has no "United States" country', () => {
    expect(rows.some((r) => String(r.country).toLowerCase().includes('united states'))).toBe(false)
    expect(rows.some((r) => r.country === 'USA')).toBe(true)
  })

  it('has trimmed country names', () => {
    for (const r of rows) {
      expect(typeof r.country).toBe('string')
      expect(r.country).toBe(String(r.country).trim())
      expect(String(r.country)).not.toMatch(/\u00a0/)
    }
  })

  it('has no tbc or cancelled rows', () => {
    for (const r of rows) {
      const text = `${r.month} ${r.dateDisplay}`.toLowerCase()
      expect(text).not.toMatch(/\btbc\b|cancel|pending|n\/a/)
    }
  })

  it('has a valid ISO startDate and endDate on every show, with end >= start', () => {
    for (const r of rows) {
      expect(String(r.startDate)).toMatch(ISO)
      expect(String(r.endDate)).toMatch(ISO)
      expect(Number.isNaN(Date.parse(String(r.startDate)))).toBe(false)
      expect(String(r.startDate).startsWith('2027-')).toBe(true)
      expect(String(r.endDate) >= String(r.startDate)).toBe(true)
      expect(String(r.name).length).toBeGreaterThan(0)
    }
  })

  it('has consistent exhibitor list status and URL', () => {
    for (const r of rows) {
      if (r.exhibitorListStatus === 'Available') {
        expect(String(r.exhibitorListUrl)).toMatch(/^https?:\/\//)
      } else {
        expect(r.exhibitorListStatus).toBe('Not Available')
        expect(r.exhibitorListUrl).toBeNull()
      }
    }
  })

  it('contains no internal Z-AD fields', () => {
    const serialized = JSON.stringify(raw).toLowerCase()
    expect(serialized).not.toContain('oneshot')
    expect(serialized).not.toContain('n:\\\\')
    expect(serialized).not.toContain('textile team')
    for (const r of rows) {
      for (const key of Object.keys(r)) {
        expect(INTERNAL_KEYS).not.toContain(key)
        expect(ALLOWED_KEYS.has(key)).toBe(true)
      }
    }
  })
})

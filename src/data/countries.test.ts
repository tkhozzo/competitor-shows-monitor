import { describe, expect, it } from 'vitest'
import { shows } from './shows'
import { uniqueCountries } from '../lib/filters'

function byName(name: string) {
  const matches = shows.filter((s) => s.name === name)
  if (matches.length === 0) throw new Error(`Missing show named ${name}`)
  return matches
}

describe('country and city normalization', () => {
  it('has no unnormalized country values', () => {
    const removed = ['United Kingdom', 'Turkey', 'Hochiminh City', 'Ho Chi Minh City', 'Utah', 'North Carolina']
    const countries = new Set(shows.map((s) => s.country.toLowerCase()))
    for (const value of removed) {
      expect(countries.has(value.toLowerCase())).toBe(false)
    }
    const options = uniqueCountries(shows)
    for (const value of removed) expect(options).not.toContain(value)
    expect(options).toEqual(expect.arrayContaining(['UK', 'Turkiye', 'Vietnam', 'USA']))
  })

  it.each([
    ['Complete Cotton', 'Liverpool', 'UK'],
    ['TEXPREMIUM', 'London', 'UK'],
    ['Springfair', 'NEC Birmingham', 'UK'],
  ])('%s (%s) is in %s', (name, city, country) => {
    for (const show of byName(name)) {
      expect(show).toMatchObject({ city, country })
    }
  })

  it.each([
    ['Istanbul Fashion Connection (IFCO)', 'Istanbul', 'Turkiye'],
    ['Texhibition Istanbul - Mar', 'Istanbul', 'Turkiye'],
    ['International İstanbul Yarn Fair', 'Istanbul', 'Turkiye'],
    ['ITM Istanbul', 'Istanbul', 'Turkiye'],
  ])('%s (%s) is in %s', (name, city, country) => {
    for (const show of byName(name)) {
      expect(show).toMatchObject({ city, country })
    }
  })

  it.each([
    'VIFA Expo',
    'Vietnam International Sourcing Expo',
    'VIFA ASEAN',
  ])('%s is in Ho Chi Minh City, Vietnam', (name) => {
    for (const show of byName(name)) {
      expect(show).toMatchObject({ country: 'Vietnam', city: 'Ho Chi Minh City' })
    }
  })

  it('places Techtextil North America in Raleigh, North Carolina, USA', () => {
    for (const show of byName('Techtextil North America')) {
      expect(show.country).toBe('USA')
      expect(show.city).toContain('North Carolina')
    }
  })

  it('places HomeDeco Kazakhstan in Almaty, Kazakhstan', () => {
    const matches = shows.filter((s) => s.name === 'HomeDeco Kazakhstan')
    expect(matches).toHaveLength(1)
    expect(matches[0]).toMatchObject({ country: 'Kazakhstan', city: 'Almaty' })
  })
})

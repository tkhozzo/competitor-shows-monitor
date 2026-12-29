import { describe, expect, it } from 'vitest'
import { shows } from './shows'
import { uniqueCountries } from '../lib/filters'

function byRow(row: number) {
  const show = shows.find((s) => s.sourceRow === row)
  if (!show) throw new Error(`Missing show from source row ${row}`)
  return show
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
    [63, 'NEC Birmingham', 'UK'],
    [158, 'Liverpool', 'UK'],
    [199, 'London', 'UK'],
    [337, 'London', 'UK'],
    [7, 'London', 'UK'],
    [71, 'London', 'UK'],
  ])('row %i (%s) is in %s', (row, city, country) => {
    expect(byRow(row)).toMatchObject({ city, country })
  })

  it.each([
    [55, 'Istanbul', 'Turkiye'],
    [90, 'Istanbul', 'Turkiye'],
    [107, 'Istanbul', 'Turkiye'],
    [210, 'Istanbul', 'Turkiye'],
    [306, 'Istanbul', 'Turkiye'],
    [316, 'Istanbul', 'Turkiye'],
    [360, 'İzmir', 'Turkiye'],
  ])('row %i (%s) is in %s', (row, city, country) => {
    expect(byRow(row)).toMatchObject({ city, country })
  })

  it.each([
    [83, 'Saigon Exhibition & Convention Centre (SECC)'],
    [211, 'Saigon Exhibition and Convention Center (SECC)'],
    [247, 'Saigon Exhibition & Convention Center'],
    [295, 'Saigon Exhibition & Convention Center'],
  ])('row %i moves the swapped city to Ho Chi Minh City, Vietnam', (row, location) => {
    expect(byRow(row)).toMatchObject({ country: 'Vietnam', city: 'Ho Chi Minh City', location })
  })

  it.each([
    [64, 'Salt Lake City, Utah', 'The Salt Palace'],
    [264, 'Raleigh, North Carolina', 'Raleigh Convention Center'],
  ])('row %i is in the USA and keeps its state in the city', (row, city, location) => {
    expect(byRow(row)).toMatchObject({ country: 'USA', city, location })
  })
  it('places HomeDeco Kazakhstan in Almaty, Kazakhstan', () => {
    const matches = shows.filter((s) => s.name === 'HomeDeco Kazakhstan')
    expect(matches).toHaveLength(1)
    expect(matches[0]).toMatchObject({ country: 'Kazakhstan', city: 'Almaty' })
  })
})

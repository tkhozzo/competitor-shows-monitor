import { afterEach, describe, expect, it, vi } from 'vitest'
import { isSuggestionFormConfigured, normalizeSuggestionUrl, submitSuggestion } from './suggestions'

describe('normalizeSuggestionUrl', () => {
  it('accepts http and https URLs', () => {
    expect(normalizeSuggestionUrl('https://example.com/show')).toBe('https://example.com/show')
    expect(normalizeSuggestionUrl('http://example.com')).toBe('http://example.com/')
  })

  it('adds https when the protocol is missing', () => {
    expect(normalizeSuggestionUrl('example.com/expo')).toBe('https://example.com/expo')
  })

  it('rejects empty or invalid values', () => {
    expect(normalizeSuggestionUrl('')).toBeNull()
    expect(normalizeSuggestionUrl('not a url')).toBeNull()
    expect(normalizeSuggestionUrl('javascript:alert(1)')).toBeNull()
  })
})

describe('submitSuggestion', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('reports that the suggestion form is configured', () => {
    expect(isSuggestionFormConfigured()).toBe(true)
  })

  it('posts the show name and URL to the Google Form', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 200 }))
    vi.stubGlobal('fetch', fetchMock)

    await submitSuggestion('Test Expo', 'https://example.com')

    expect(fetchMock).toHaveBeenCalledTimes(1)
    const [endpoint, options] = fetchMock.mock.calls[0]
    expect(endpoint).toBe('https://docs.google.com/forms/d/e/1FAIpQLSeo3E6q56KGh_6kgI1DbvM_kETDhrLGoesI33lcJBoezAMp1w/formResponse')
    expect(options.method).toBe('POST')
    expect(options.mode).toBe('no-cors')
    expect(options.body).toBeInstanceOf(URLSearchParams)
    const body = options.body as URLSearchParams
    expect(body.get('entry.1161418934')).toBe('Test Expo')
    expect(body.get('entry.382374297')).toBe('https://example.com')
    expect(body.toString()).toBe(new URLSearchParams({
      'entry.1161418934': 'Test Expo',
      'entry.382374297': 'https://example.com',
    }).toString())
  })
})

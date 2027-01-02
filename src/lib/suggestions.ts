/** Google Form that collects missing-show suggestions. */
export const SUGGESTION_FORM = {
  /** https://docs.google.com/forms/d/e/<id>/formResponse */
  actionUrl: 'https://docs.google.com/forms/d/e/1FAIpQLSeo3E6q56KGh_6kgI1DbvM_kETDhrLGoesI33lcJBoezAMp1w/formResponse',
  /** entry.<id> for the Show name question */
  showNameEntry: 'entry.1161418934',
  /** entry.<id> for the URL question */
  urlEntry: 'entry.382374297',
}

export function isSuggestionFormConfigured(): boolean {
  return Boolean(
    SUGGESTION_FORM.actionUrl &&
      SUGGESTION_FORM.showNameEntry &&
      SUGGESTION_FORM.urlEntry,
  )
}

export function normalizeSuggestionUrl(raw: string): string | null {
  const trimmed = raw.trim()
  if (!trimmed) return null
  const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`
  try {
    const url = new URL(withProtocol)
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null
    if (!url.hostname.includes('.')) return null
    return url.toString()
  } catch {
    return null
  }
}

export async function submitSuggestion(showName: string, url: string): Promise<void> {
  if (!isSuggestionFormConfigured()) {
    throw new Error('Suggestion form is not configured')
  }
  const body = new URLSearchParams()
  body.set(SUGGESTION_FORM.showNameEntry, showName.trim())
  body.set(SUGGESTION_FORM.urlEntry, url)
  // Google Forms does not send CORS headers, so the response is opaque.
  // A network failure still rejects; a completed POST is treated as submitted.
  await fetch(SUGGESTION_FORM.actionUrl, {
    method: 'POST',
    mode: 'no-cors',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  })
}

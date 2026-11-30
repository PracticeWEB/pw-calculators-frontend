import { expect, vi } from 'vitest'
import type { VueWrapper } from '@vue/test-utils'

export const SERVICE_ROOT = 'https://calculators.test'

/** Replaces fetch with a mock that resolves to `result` as the JSON body. */
export function mockFetch(result: unknown, { ok = true } = {}) {
  const fetchMock = vi.fn().mockResolvedValue({ ok, json: async () => result })
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

/** The URL and parsed JSON body of the only request made. */
export function sentRequest(fetchMock: ReturnType<typeof mockFetch>) {
  expect(fetchMock).toHaveBeenCalledOnce()
  const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit]
  expect(init.method).toBe('POST')
  return { url, body: JSON.parse(init.body as string) }
}

/** The form-item fieldset whose title starts with `title`. */
export function fieldset(wrapper: VueWrapper, title: string) {
  const match = wrapper
    .findAll('fieldset')
    .find(
      (f) =>
        f.find('.form-item__title').exists() && f.find('.form-item__title').text().startsWith(title)
    )
  if (!match) throw new Error(`No fieldset titled "${title}"`)
  return match
}

/** Labels of the date buttons, and which one is selected. */
export function dateButtons(wrapper: VueWrapper) {
  const labels = wrapper.findAll('.form-item__wrapper--year-selector label')
  return {
    labels: labels.map((label) => label.text()),
    selected: labels.find((label) => label.classes('active'))?.text()
  }
}

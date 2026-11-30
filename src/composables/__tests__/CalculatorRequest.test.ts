import { afterEach, describe, expect, it, vi } from 'vitest'
import { mockFetch, sentRequest } from '@/components/__tests__/helpers'
import { hasNumbers, useCalculatorRequest } from '../CalculatorRequest'

const URL = 'https://calculators.test/calculator/vat'
const isResult = (body: unknown): body is { net: number } => hasNumbers(body, ['net'])

/** Stubs fetch with one that waits until `respond` is called. */
function pendingFetch() {
  let respond!: (body: unknown) => void
  const response = new Promise((resolve) => {
    respond = (body) => resolve({ ok: true, json: async () => body })
  })
  const fetchMock = vi.fn().mockReturnValue(response)
  vi.stubGlobal('fetch', fetchMock)
  return { fetchMock, respond }
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('hasNumbers', () => {
  it.each([
    [{ net: 100, vat: 0 }, true],
    [{ net: 100 }, false],
    [{ net: '100', vat: 0 }, false],
    [null, false],
    ['net', false]
  ])('%j is %s', (body, expected) => {
    expect(hasNumbers(body, ['net', 'vat'])).toBe(expected)
  })
})

describe('useCalculatorRequest', () => {
  it('posts the input as JSON and resolves to the result', async () => {
    const fetchMock = mockFetch({ net: 100 })
    const { failed, send } = useCalculatorRequest(isResult)

    expect(await send(URL, { value: 100 })).toEqual({ net: 100 })
    expect(sentRequest(fetchMock)).toEqual({ url: URL, body: { value: 100 } })
    expect(failed.value).toBe(false)
  })

  it.each([
    ['an error status', () => mockFetch({ net: 100 }, { ok: false })],
    // Horizon's proxy answers 200 with whatever the backend sent.
    ['a backend error passed on as 200', () => mockFetch({ message: 'Server Error' })],
    ['null from a proxy that got no reply', () => mockFetch(null)],
    [
      'a body that is not JSON',
      () =>
        vi.stubGlobal(
          'fetch',
          vi.fn().mockResolvedValue({
            ok: true,
            json: async () => {
              throw new SyntaxError('Unexpected token <')
            }
          })
        )
    ],
    [
      'a network error',
      () => vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))
    ]
  ])('fails on %s', async (_, stubFetch) => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    stubFetch()
    const { busy, failed, send } = useCalculatorRequest(isResult)

    expect(await send(URL, {})).toBeUndefined()
    expect(failed.value).toBe(true)
    expect(busy.value).toBe(false)
    expect(warn).toHaveBeenCalledOnce()
  })

  it('ignores a send while one is running', async () => {
    const { fetchMock, respond } = pendingFetch()
    const { busy, failed, send } = useCalculatorRequest(isResult)

    const first = send(URL, { value: 1 })
    expect(busy.value).toBe(true)
    expect(await send(URL, { value: 2 })).toBeUndefined()
    expect(failed.value).toBe(false)
    expect(fetchMock).toHaveBeenCalledOnce()

    respond({ net: 1 })
    expect(await first).toEqual({ net: 1 })
    expect(busy.value).toBe(false)

    await send(URL, { value: 3 })
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('stays failed while retrying, until a request succeeds', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    mockFetch(null)
    const { failed, send } = useCalculatorRequest(isResult)
    await send(URL, {})
    expect(failed.value).toBe(true)

    const { respond } = pendingFetch()
    const retry = send(URL, {})
    expect(failed.value).toBe(true)
    respond({ net: 1 })
    await retry
    expect(failed.value).toBe(false)
  })
})

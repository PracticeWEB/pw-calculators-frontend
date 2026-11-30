import { ref } from 'vue'

/**
 * True if `body` is an object whose `keys` are all numbers. Other keys aren't
 * checked and can hold anything.
 */
export function hasNumbers(body: unknown, keys: readonly string[]): boolean {
  return (
    typeof body === 'object' &&
    body !== null &&
    keys.every((key) => typeof (body as Record<string, unknown>)[key] === 'number')
  )
}

/**
 * Posts a calculator's input as JSON, one request at a time.
 *
 * `send` resolves to the result, or to undefined if a request is already
 * running or this one failed. Horizon's WordPress proxy answers 200 whatever
 * the backend does: it passes on the backend's error body, or null if the
 * backend can't be reached. So a response is only a result if `isResult`
 * accepts it.
 *
 * `failed` stays true until a later request succeeds, so retrying doesn't
 * bring back the results from before the failure.
 */
export function useCalculatorRequest<T>(isResult: (body: unknown) => body is T) {
  const busy = ref(false)
  const failed = ref(false)

  async function send(url: string, input: unknown): Promise<T | undefined> {
    if (busy.value) return undefined
    busy.value = true
    let body: unknown
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input)
      })
      if (response.ok) body = await response.json()
    } catch {
      // A network error or a body that isn't JSON: handled below as no result.
    }
    busy.value = false
    if (isResult(body)) {
      failed.value = false
      return body
    }
    console.warn('pwcalculator: no result from', url, body)
    failed.value = true
    return undefined
  }

  return { busy, failed, send }
}

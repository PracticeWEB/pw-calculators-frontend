import { computed } from 'vue'

/**
 * Date or tax-year choices shown as buttons, passed in through the `option-data`
 * attribute. Each option is a `[key, label]` pair: the key is sent to the
 * service and the label is shown on the button.
 *
 * Two formats are accepted:
 * - region-keyed: `{"england": [[key, label], ...], "scotland": [...]}`
 * - legacy flat:  `[[key, label], ...]`, which applies to every region
 */
export type DateOption = [key: string, label: string]
export type DateOptionsByRegion = Record<string, DateOption[]>

/**
 * Keeps only well-formed `[key, label]` pairs. Keys may arrive as numbers (e.g.
 * a year) from WordPress, so keys and labels are converted to strings.
 */
function toDateOptions(value: unknown): DateOption[] {
  if (!Array.isArray(value)) return []
  return value
    .filter(
      (item): item is [string | number, string | number] =>
        Array.isArray(item) &&
        item.length >= 2 &&
        ['string', 'number'].includes(typeof item[0]) &&
        ['string', 'number'].includes(typeof item[1])
    )
    .map(([key, label]) => [String(key), String(label)])
}

/**
 * Parses `option-data`. Never throws: missing, invalid or unexpected data gives
 * no options rather than breaking the calculator.
 *
 * @param regions the regions a legacy flat list is copied to
 */
export function parseDateOptions(
  raw: string | undefined,
  regions: readonly string[]
): DateOptionsByRegion {
  if (!raw) return {}

  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    console.warn('pwcalculator: ignoring option-data that is not valid JSON')
    return {}
  }

  if (Array.isArray(parsed)) {
    const options = toDateOptions(parsed)
    return Object.fromEntries(regions.map((region) => [region, options]))
  }

  if (parsed !== null && typeof parsed === 'object') {
    return Object.fromEntries(
      Object.entries(parsed).map(([region, options]) => [region, toDateOptions(options)])
    )
  }

  return {}
}

/** The date to preselect: `default-option` if given, otherwise the first option. */
export function defaultDate(options: DateOption[], defaultOption?: string): string {
  return defaultOption || options[0]?.[0] || ''
}

/**
 * Date options for the currently selected region. Re-evaluates when the
 * option data or the region changes; a region with no options gives an empty list.
 */
export function useDateOptions(
  optionData: () => string | undefined,
  region: () => string,
  regions: readonly string[]
) {
  const allDateOptions = computed(() => parseDateOptions(optionData(), regions))
  const dateOptions = computed(() => allDateOptions.value[region()] ?? [])
  return { allDateOptions, dateOptions }
}

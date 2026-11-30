import { afterEach, describe, expect, it, vi } from 'vitest'
import { nextTick, ref } from 'vue'
import { chooseDate, parseDateOptions, useDateOptions } from '../DateOptions'

const REGIONS = ['england', 'wales', 'scotland']

afterEach(() => {
  vi.restoreAllMocks()
})

describe('parseDateOptions', () => {
  it('copies a legacy flat list to every region', () => {
    const raw = JSON.stringify([
      ['2022-07', 'From July'],
      ['2021', '2021/22']
    ])
    const expected = [
      ['2022-07', 'From July'],
      ['2021', '2021/22']
    ]
    expect(parseDateOptions(raw, REGIONS)).toEqual({
      england: expected,
      wales: expected,
      scotland: expected
    })
  })

  it('keeps region-keyed data as given, including regions not in the list', () => {
    const raw = JSON.stringify({
      england: [['2025-04', '2025/26']],
      scotland: [['2022-07', 'From July']],
      'northern-ireland': [['2024', '2024/25']]
    })
    expect(parseDateOptions(raw, REGIONS)).toEqual({
      england: [['2025-04', '2025/26']],
      scotland: [['2022-07', 'From July']],
      'northern-ireland': [['2024', '2024/25']]
    })
  })

  it.each([undefined, ''])('gives no options for missing option-data (%j)', (raw) => {
    expect(parseDateOptions(raw, REGIONS)).toEqual({})
  })

  it('gives no options and warns for invalid JSON', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    expect(parseDateOptions('{"england": [[', REGIONS)).toEqual({})
    expect(warn).toHaveBeenCalledOnce()
  })

  it.each(['null', '42', '"text"', 'true'])(
    'gives no options for JSON that is not a list or object (%s)',
    (raw) => {
      expect(parseDateOptions(raw, REGIONS)).toEqual({})
    }
  )

  it('drops entries that are not [key, label] pairs', () => {
    const raw = JSON.stringify({
      england: [['ok', 'Kept'], 'not-a-pair', ['only-key'], [null, 'label'], { key: 'x' }],
      wales: 'not-a-list'
    })
    expect(parseDateOptions(raw, REGIONS)).toEqual({
      england: [['ok', 'Kept']],
      wales: []
    })
  })

  it('converts numeric keys and labels to strings', () => {
    expect(parseDateOptions('[[2021, "2021/22"], ["2022", 2022]]', ['england'])).toEqual({
      england: [
        ['2021', '2021/22'],
        ['2022', '2022']
      ]
    })
  })
})

describe('chooseDate', () => {
  const options: [string, string][] = [
    ['2022-07', 'From July'],
    ['2021', '2021/22']
  ]

  it('keeps the current date when it is still offered', () => {
    expect(chooseDate(options, '2021', '2022-07')).toBe('2021')
  })

  it('uses default-option when the current date is not offered', () => {
    expect(chooseDate(options, '2025-04', '2021')).toBe('2021')
    expect(chooseDate(options, '', '2021')).toBe('2021')
  })

  it('falls back to the first option when default-option is missing or not offered', () => {
    expect(chooseDate(options)).toBe('2022-07')
    expect(chooseDate(options, '2025-04', '2019')).toBe('2022-07')
  })

  it('gives an empty string when there are no options', () => {
    expect(chooseDate([], '2021', '2021')).toBe('')
  })
})

describe('useDateOptions', () => {
  it('follows the selected region and gives an empty list for a region with no options', async () => {
    const optionData = ref(
      JSON.stringify({ england: [['e', 'England']], scotland: [['s', 'Scotland']] })
    )
    const region = ref('england')
    const { dateOptions } = useDateOptions(
      () => optionData.value,
      () => region.value,
      REGIONS
    )

    expect(dateOptions.value).toEqual([['e', 'England']])

    region.value = 'scotland'
    await nextTick()
    expect(dateOptions.value).toEqual([['s', 'Scotland']])

    region.value = 'wales'
    await nextTick()
    expect(dateOptions.value).toEqual([])
  })

  it('updates when the option data changes', async () => {
    const optionData = ref<string | undefined>(undefined)
    const { dateOptions } = useDateOptions(
      () => optionData.value,
      () => 'england',
      REGIONS
    )
    expect(dateOptions.value).toEqual([])

    optionData.value = JSON.stringify([['2021', '2021/22']])
    await nextTick()
    expect(dateOptions.value).toEqual([['2021', '2021/22']])
  })
})

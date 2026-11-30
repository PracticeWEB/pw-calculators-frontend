import { afterEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import PropertyTaxes from '../PropertyTaxes.ce.vue'
import { dateButtons, fieldset, mockFetch, sentRequest, SERVICE_ROOT } from './helpers'

const BY_REGION = JSON.stringify({
  england: [['2025-04', 'England from April 2025']],
  wales: [['2025-04-w', 'Wales from April 2025']],
  scotland: [['2025-04-s', 'Scotland from April 2025']]
})

const mountPropertyTaxes = (props: Record<string, string> = {}) =>
  mount(PropertyTaxes, { props: { serviceRoot: SERVICE_ROOT, ...props } })

const selectRegion = (wrapper: ReturnType<typeof mountPropertyTaxes>, region: string) =>
  wrapper.find(`input[value="${region}"]`).setValue()

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('PropertyTaxes', () => {
  it('without option-data, uses the defaults (the live WordPress option) in every region', async () => {
    const wrapper = mountPropertyTaxes()
    const expected = {
      labels: [
        'From April 2025: England only',
        'From late 2024: England - 2024-10-31 / Wales - 2024-10-31 / Scotland - 2024-12-05',
        'From late 2022: England - 2022-09/ Wales 2022-10/ Scotland 2022-12',
        'From 1st October 2021'
      ],
      selected: 'From April 2025: England only'
    }
    expect(dateButtons(wrapper)).toEqual(expected)
    await selectRegion(wrapper, 'scotland')
    expect(dateButtons(wrapper)).toEqual(expected)
  })

  it.each([
    ['england', 'Stamp Duty', 'England from April 2025'],
    ['wales', 'Land Transaction Tax', 'Wales from April 2025'],
    ['scotland', 'Land and Buildings Transaction Tax', 'Scotland from April 2025']
  ])('in %s shows %s and that region’s dates', async (region, dutyName, dateLabel) => {
    const wrapper = mountPropertyTaxes({ optionData: BY_REGION })
    await selectRegion(wrapper, region)
    expect(wrapper.find('.pw-calc-header__title').text()).toBe(dutyName)
    expect(dateButtons(wrapper).labels).toEqual([dateLabel])
  })

  it('applies a legacy flat list to every region', async () => {
    const wrapper = mountPropertyTaxes({
      optionData: JSON.stringify([['2021-10', 'From October 2021']])
    })
    await selectRegion(wrapper, 'wales')
    expect(dateButtons(wrapper)).toEqual({
      labels: ['From October 2021'],
      selected: 'From October 2021'
    })
  })
})

describe('PropertyTaxes date on region change', () => {
  // As in demo/index.html: Wales and Scotland have no 2025-04 change.
  const SHARED_KEYS = JSON.stringify({
    england: [
      ['2025-04', 'England from April 2025'],
      ['2024-11', 'England from October 2024']
    ],
    wales: [['2024-11', 'Wales from October 2024']],
    scotland: [['2024-11', 'Scotland from December 2024']]
  })

  const submittedDate = async (wrapper: ReturnType<typeof mountPropertyTaxes>) => {
    const fetchMock = mockFetch({ duty: 0, secondHomeDuty: 0 })
    await wrapper.find('form').trigger('submit')
    await flushPromises()
    return sentRequest(fetchMock).body.date
  }

  it('moves to the new region’s first date when the selected one is not offered', async () => {
    const wrapper = mountPropertyTaxes({ optionData: SHARED_KEYS })
    await selectRegion(wrapper, 'wales')
    expect(dateButtons(wrapper).selected).toBe('Wales from October 2024')
    expect(await submittedDate(wrapper)).toBe('2024-11')
  })

  it('keeps the selected date when the new region offers it', async () => {
    const wrapper = mountPropertyTaxes({ optionData: SHARED_KEYS })
    await wrapper.find('input[value="2024-11"]').setValue()
    await selectRegion(wrapper, 'scotland')
    expect(dateButtons(wrapper).selected).toBe('Scotland from December 2024')
    expect(await submittedDate(wrapper)).toBe('2024-11')
  })

  it('ignores a default-option that is not offered', async () => {
    const wrapper = mountPropertyTaxes({ optionData: SHARED_KEYS, defaultOption: '2019' })
    expect(dateButtons(wrapper).selected).toBe('England from April 2025')
    expect(await submittedDate(wrapper)).toBe('2025-04')
  })

  it('sends no date for a region with no options', async () => {
    const wrapper = mountPropertyTaxes({
      optionData: JSON.stringify({ england: [['2025-04', 'England from April 2025']] })
    })
    await selectRegion(wrapper, 'scotland')
    expect(dateButtons(wrapper).labels).toEqual([])
    expect(await submittedDate(wrapper)).toBe('')
  })
})

describe('PropertyTaxes submit', () => {
  it('posts the input and shows second home duty only when there is some', async () => {
    const fetchMock = mockFetch({ duty: 12500, secondHomeDuty: 0 })
    const wrapper = mountPropertyTaxes({ optionData: BY_REGION })

    await selectRegion(wrapper, 'wales')
    await fieldset(wrapper, 'Property Value').find('input').setValue(300000)
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    const { url, body } = sentRequest(fetchMock)
    expect(url).toBe(`${SERVICE_ROOT}/calculator/propertytaxes`)
    expect(body).toMatchObject({
      region: 'wales',
      date: '2025-04-w',
      propertyValue: 300000,
      type: 'residential'
    })

    const output = wrapper.find('.pw-calc-output')
    expect(output.text()).toContain('Land Transaction Tax:')
    expect(output.text()).toContain('£12,500')
    expect(output.text()).not.toContain('Second Home Duty')
  })

  it('shows second home duty when the service returns it', async () => {
    mockFetch({ duty: 12500, secondHomeDuty: 9000 })
    const wrapper = mountPropertyTaxes({ optionData: BY_REGION })
    await wrapper.find('form').trigger('submit')
    await flushPromises()
    expect(wrapper.find('.pw-calc-output').text()).toContain('Second Home Duty:')
    expect(wrapper.find('.pw-calc-output').text()).toContain('£9,000')
  })
})

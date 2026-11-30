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
    const wrapper = mountPropertyTaxes({ optionData: JSON.stringify([['2021-10', 'From October 2021']]) })
    await selectRegion(wrapper, 'wales')
    expect(dateButtons(wrapper)).toEqual({ labels: ['From October 2021'], selected: 'From October 2021' })
  })

  it('posts the input and shows second home duty only when there is some', async () => {
    const fetchMock = mockFetch({ duty: 12500, secondHomeDuty: 0 })
    const wrapper = mountPropertyTaxes({ optionData: BY_REGION })

    await selectRegion(wrapper, 'wales')
    await fieldset(wrapper, 'Property Value').find('input').setValue(300000)
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    const { url, body } = sentRequest(fetchMock)
    expect(url).toBe(`${SERVICE_ROOT}/calculator/propertytaxes`)
    expect(body).toMatchObject({ region: 'wales', propertyValue: 300000, type: 'residential' })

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

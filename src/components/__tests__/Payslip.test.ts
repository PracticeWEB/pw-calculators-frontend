import { afterEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import Payslip from '../Payslip.ce.vue'
import { dateButtons, fieldset, mockFetch, sentRequest, SERVICE_ROOT } from './helpers'

const LEGACY = JSON.stringify([
  ['2022-07', '2022/23 (from July)'],
  ['2021', '2021/22']
])
const BY_REGION = JSON.stringify({
  england: [['2025-04', 'England 2025/26']],
  scotland: [
    ['2025-04-sco', 'Scotland 2025/26'],
    ['2024-04-sco', 'Scotland 2024/25']
  ]
})

const mountPayslip = (props: Record<string, string> = {}) =>
  mount(Payslip, { props: { serviceRoot: SERVICE_ROOT, ...props } })

const selectRegion = (wrapper: ReturnType<typeof mountPayslip>, region: string) =>
  fieldset(wrapper, 'Where do you pay income Tax?').find(`input[value="${region}"]`).setValue()

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('Payslip date options', () => {
  it('without option-data, uses the defaults (the live WordPress option)', () => {
    expect(dateButtons(mountPayslip())).toEqual({
      labels: [
        '2026/27 Tax Year Calculation',
        '2025/26 Tax Year Calculation',
        '2024/25 Tax Year Calculation',
        '2023/24 Tax Year Calculation (from Jan NI change)',
        '2023/24 Tax Year Calculation'
      ],
      selected: '2026/27 Tax Year Calculation'
    })
  })

  it('shows a legacy flat list and preselects the first option', () => {
    expect(dateButtons(mountPayslip({ optionData: LEGACY }))).toEqual({
      labels: ['2022/23 (from July)', '2021/22'],
      selected: '2022/23 (from July)'
    })
  })

  it('preselects default-option when given', () => {
    expect(dateButtons(mountPayslip({ optionData: LEGACY, defaultOption: '2021' })).selected).toBe(
      '2021/22'
    )
  })

  it('switches the date buttons with the region', async () => {
    const wrapper = mountPayslip({ optionData: BY_REGION })
    expect(dateButtons(wrapper).labels).toEqual(['England 2025/26'])

    await selectRegion(wrapper, 'scotland')
    expect(dateButtons(wrapper).labels).toEqual(['Scotland 2025/26', 'Scotland 2024/25'])
  })

  it('renders without date buttons when the region has no options', () => {
    const wrapper = mountPayslip({ optionData: JSON.stringify({ scotland: [['s', 'Scotland']] }) })
    expect(wrapper.find('form').exists()).toBe(true)
    expect(dateButtons(wrapper).labels).toEqual([])
  })

  it('renders without date buttons when option-data is not valid JSON', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    const wrapper = mountPayslip({ optionData: '[["2021", ' })
    expect(wrapper.find('form').exists()).toBe(true)
    expect(dateButtons(wrapper).labels).toEqual([])
  })
})

describe('Payslip student loan plan', () => {
  it.each([
    ['england', 'plan2'],
    ['scotland', 'plan1']
  ])('a post-2012 loan applied for in %s is %s', async (location, plan) => {
    const wrapper = mountPayslip({ optionData: LEGACY })
    await fieldset(wrapper, 'Student Loan?').find('input[type="checkbox"]').setValue(true)
    await fieldset(wrapper, 'Where did you live').find(`input[value="${location}"]`).setValue()
    expect(wrapper.text()).toContain(`You will be covered under ${plan}`)
  })
})

describe('Payslip submit', () => {
  it('posts the input to the payslip endpoint and shows the formatted results', async () => {
    const period = {
      netPay: 21000,
      payeDeduction: 2500,
      niDeduction: 1500,
      studentLoanDeduction: 0,
      employerContribution: 1800,
      employerCost: 26800,
      pensionContribution: 0
    }
    const fetchMock = mockFetch({ annual: period, month: period, week: period })
    const wrapper = mountPayslip({ optionData: BY_REGION })

    await selectRegion(wrapper, 'scotland')
    await fieldset(wrapper, 'Gross Pay').find('input[name="grossPay"]').setValue(25000)
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    const { url, body } = sentRequest(fetchMock)
    expect(url).toBe(`${SERVICE_ROOT}/calculator/payslip`)
    expect(body).toMatchObject({
      grossPay: 25000,
      region: 'scotland',
      date: '2025-04-sco',
      period: 'annual',
      studentLoanPlan: 'none'
    })
    expect(wrapper.find('.pw-calc-output__description').text()).toContain('£25,000')
    expect(wrapper.find('.pw-calc-output').text()).toContain('£21,000')
  })
})

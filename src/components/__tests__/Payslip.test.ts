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

const PERIOD = {
  grossPay: 25000,
  netPay: 21000,
  payeDeduction: 2500,
  payeUncollected: 0,
  niDeduction: 1500,
  studentLoanDeduction: 0,
  postgraduateLoanDeduction: 0,
  studentLoanPlansApplied: [],
  employerContribution: 1800,
  employerCost: 26800,
  pensionContribution: 0,
  benefitsInKind: 0,
  class1ANI: 0
}

async function submit(wrapper: ReturnType<typeof mountPayslip>) {
  await fieldset(wrapper, 'Gross Pay').find('input[name="grossPay"]').setValue(25000)
  await wrapper.find('form').trigger('submit')
  await flushPromises()
}

const tickPlans = async (wrapper: ReturnType<typeof mountPayslip>, plans: string[]) => {
  for (const plan of plans) {
    await fieldset(wrapper, 'Student loans').find(`input[value="${plan}"]`).setValue(true)
  }
}

const breakdown = (wrapper: ReturnType<typeof mountPayslip>) =>
  wrapper.find('.tabs-component-panel .pw-calc-output__wrapper').text().replace(/:\s+/g, ':')

describe('Payslip submit', () => {
  it('posts the input to the payslip endpoint and shows the formatted results', async () => {
    const fetchMock = mockFetch({ annual: PERIOD, month: PERIOD, week: PERIOD })
    const wrapper = mountPayslip({ optionData: BY_REGION })

    await selectRegion(wrapper, 'scotland')
    await submit(wrapper)

    const { url, body } = sentRequest(fetchMock)
    expect(url).toBe(`${SERVICE_ROOT}/calculator/payslip`)
    expect(body).toMatchObject({
      grossPay: 25000,
      region: 'scotland',
      date: '2025-04-sco',
      period: 'annual',
      studentLoanPlans: [],
      benefitsInKind: 0
    })
    expect(body).not.toHaveProperty('studentLoanPlan')
    expect(wrapper.find('.pw-calc-output__description').text()).toContain('£25,000')
    expect(wrapper.find('.pw-calc-output').text()).toContain('£21,000')
  })

  it('hides the optional lines when they are 0', async () => {
    mockFetch({ annual: PERIOD, month: PERIOD, week: PERIOD })
    const wrapper = mountPayslip({ optionData: LEGACY })
    await submit(wrapper)

    const text = breakdown(wrapper)
    expect(text).toContain('Student Loan Deduction')
    for (const label of ['Postgraduate', 'Benefits in kind', 'Class 1A', 'not collected']) {
      expect(text).not.toContain(label)
    }
    expect(wrapper.find('.pw-calc-output__notes').text()).toBe('')
  })
})

describe('Payslip student loans', () => {
  it('sends the ticked plans in form order', async () => {
    const fetchMock = mockFetch({ annual: PERIOD, month: PERIOD, week: PERIOD })
    const wrapper = mountPayslip({ optionData: LEGACY })
    await tickPlans(wrapper, ['plan3', 'plan2', 'plan1'])
    await fieldset(wrapper, 'Student loans').find('input[value="plan1"]').setValue(false)
    await submit(wrapper)

    expect(sentRequest(fetchMock).body.studentLoanPlans).toEqual(['plan2', 'plan3'])
  })

  it('shows Plan 3 (postgraduate) as its own line', async () => {
    const period = {
      ...PERIOD,
      postgraduateLoanDeduction: 540,
      studentLoanPlansApplied: ['plan3']
    }
    mockFetch({ annual: period, month: period, week: period })
    const wrapper = mountPayslip({ optionData: LEGACY })
    await tickPlans(wrapper, ['plan3'])
    await submit(wrapper)

    expect(breakdown(wrapper)).toContain('Plan 3 (Postgraduate Loan) Deduction:')
    expect(breakdown(wrapper)).toContain('£540')
    expect(wrapper.find('.pw-calc-output__notes').text()).toBe('')
  })

  it('notes ticked plans that the tax year does not have', async () => {
    const period = { ...PERIOD, studentLoanPlansApplied: ['plan2'] }
    mockFetch({ annual: period, month: period, week: period })
    const wrapper = mountPayslip({ optionData: LEGACY })
    await tickPlans(wrapper, ['plan2', 'plan5', 'plan3'])
    await submit(wrapper)

    expect(wrapper.find('.pw-calc-output__notes').text()).toBe(
      "Plan 3 and Plan 5 don't apply to the selected tax year, so they aren't included."
    )
  })

  it('makes no note when the API does not list the plans it used', async () => {
    // An older API without studentLoanPlansApplied.
    const older: Partial<typeof PERIOD> = { ...PERIOD }
    delete older.studentLoanPlansApplied
    mockFetch({ annual: older, month: older, week: older })
    const wrapper = mountPayslip({ optionData: LEGACY })
    await tickPlans(wrapper, ['plan5'])
    await submit(wrapper)

    expect(wrapper.find('.pw-calc-output__notes').text()).toBe('')
  })
})

describe('Payslip benefits in kind', () => {
  it.each([
    [1200, 1200],
    ['', 0],
    [-50, 0]
  ])('sends %s as %s', async (entered, sent) => {
    const fetchMock = mockFetch({ annual: PERIOD, month: PERIOD, week: PERIOD })
    const wrapper = mountPayslip({ optionData: LEGACY })
    await fieldset(wrapper, 'Benefits in kind').find('input').setValue(entered)
    await submit(wrapper)

    expect(sentRequest(fetchMock).body.benefitsInKind).toBe(sent)
  })

  it('shows the benefits, Class 1A NI and uncollected tax when above 0', async () => {
    const period = { ...PERIOD, benefitsInKind: 5000, class1ANI: 750, payeUncollected: 872.63 }
    mockFetch({ annual: period, month: period, week: period })
    const wrapper = mountPayslip({ optionData: LEGACY })
    await submit(wrapper)

    const text = breakdown(wrapper)
    expect(text).toContain('Benefits in kind (taxable, not paid as cash):£5,000')
    expect(text).toContain('Employers Class 1A NI (on benefits):£750')
    expect(text).toContain('Tax not collected through payroll*:£872.63')
    expect(wrapper.find('.pw-calc-output__notes').text()).toContain('HMRC collects it')
  })
})

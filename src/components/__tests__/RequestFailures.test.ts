import { afterEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import FuelCost from '../FuelCost.ce.vue'
import Payslip from '../Payslip.ce.vue'
import PropertyTaxes from '../PropertyTaxes.ce.vue'
import Vat from '../Vat.ce.vue'
import { mockFetch, SERVICE_ROOT } from './helpers'

// The request handling itself is tested in CalculatorRequest.test.ts. These
// check that every calculator shows it.
const period = { netPay: 21000 }
const calculators = [
  ['FuelCost', FuelCost, { fuelCost: 1850 }],
  ['Payslip', Payslip, { annual: period, month: period, week: period }],
  ['PropertyTaxes', PropertyTaxes, { duty: 12500, secondHomeDuty: 0 }],
  ['Vat', Vat, { net: 100, vat: 20, gross: 120 }]
] as const

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe.each(calculators)('%s', (_, component, result) => {
  const mountCalculator = () => mount(component, { props: { serviceRoot: SERVICE_ROOT } })
  const submit = async (wrapper: ReturnType<typeof mountCalculator>) => {
    await wrapper.find('form').trigger('submit')
    await flushPromises()
  }
  const shown = (wrapper: ReturnType<typeof mountCalculator>) => ({
    error: wrapper.find('[part="pwcalculator-error"]').exists(),
    results: wrapper.find('.pw-calc-output').exists()
  })

  it('shows the error panel in place of the earlier results when a calculation fails', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    const wrapper = mountCalculator()

    mockFetch(result)
    await submit(wrapper)
    expect(shown(wrapper)).toEqual({ error: false, results: true })

    mockFetch({ message: 'Server Error' })
    await submit(wrapper)
    expect(shown(wrapper)).toEqual({ error: true, results: false })
    expect(wrapper.find('[part="pwcalculator-error"]').attributes('role')).toBe('alert')

    mockFetch(result)
    await submit(wrapper)
    expect(shown(wrapper)).toEqual({ error: false, results: true })
  })

  it('disables the button while a calculation runs', async () => {
    let respond!: (response: unknown) => void
    vi.stubGlobal('fetch', vi.fn().mockReturnValue(new Promise((resolve) => (respond = resolve))))
    const wrapper = mountCalculator()
    const button = wrapper.find('[part="pwcalculator-button"]')

    await wrapper.find('form').trigger('submit')
    expect(button.attributes('disabled')).toBeDefined()

    respond({ ok: true, json: async () => result })
    await flushPromises()
    expect(button.attributes('disabled')).toBeUndefined()
    expect(shown(wrapper)).toEqual({ error: false, results: true })
  })
})

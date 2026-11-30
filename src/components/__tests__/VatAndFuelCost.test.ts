import { afterEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import FuelCost from '../FuelCost.ce.vue'
import Vat from '../Vat.ce.vue'
import { mockFetch, sentRequest, SERVICE_ROOT } from './helpers'

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('Vat', () => {
  it('posts the value to the vat endpoint and shows net, VAT and gross', async () => {
    const fetchMock = mockFetch({ net: 100, vat: 20, gross: 120 })
    const wrapper = mount(Vat, { props: { serviceRoot: SERVICE_ROOT } })

    expect(wrapper.find('.pw-calc-output').exists()).toBe(false)
    await wrapper.find('input[type="number"]').setValue(100)
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    const { url, body } = sentRequest(fetchMock)
    expect(url).toBe(`${SERVICE_ROOT}/calculator/vat`)
    expect(body).toMatchObject({ value: 100 })
    expect(wrapper.findAll('dd').map((dd) => dd.text())).toEqual(['£100', '£20', '£120'])
  })
})

describe('FuelCost', () => {
  it('posts the inputs to the fuelcost endpoint and shows the cost', async () => {
    const fetchMock = mockFetch({ fuelCost: 1850 })
    const wrapper = mount(FuelCost, { props: { serviceRoot: SERVICE_ROOT } })

    const [mileage, price, mpg] = wrapper.findAll('input[type="number"]')
    await mileage.setValue(10000)
    await price.setValue(1.5)
    await mpg.setValue(40)
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    const { url, body } = sentRequest(fetchMock)
    expect(url).toBe(`${SERVICE_ROOT}/calculator/fuelcost`)
    expect(body).toEqual({ annualMileage: 10000, pricePerLitre: 1.5, milesPerGallon: 40 })
    expect(wrapper.find('.pw-calc-output').text()).toContain('£1,850')
  })
})

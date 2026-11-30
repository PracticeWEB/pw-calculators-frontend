<template>
  <div class="practiceweb-calculator" part="pwcalculator">
    <div class="content-container">
      <div class="pw-calc-header">
        <h3 class="pw-calc-header__title">Fuel Cost Calculator</h3>
      </div>
      <form @submit.prevent="submitCalculation">
        <fieldset class="form-item">
          <p class="form-item__title">Annual Mileage:</p>
          <div class="form-item__wrapper form-item__wrapper--gross flex-wrap">
            <input
              type="number"
              min="1"
              v-model.number="input.annualMileage"
              step="0.01"
              required
              class="form-item__input form-item__input--number"
            />
          </div>
        </fieldset>
        <fieldset class="form-item">
          <p class="form-item__title">Price per Litre:</p>
          <div class="form-item__wrapper form-item__wrapper--gross flex-wrap">
            <input
              type="number"
              min="1"
              v-model.number="input.pricePerLitre"
              step="0.01"
              required
              class="form-item__input form-item__input--number"
            />
          </div>
        </fieldset>
        <fieldset class="form-item">
          <p class="form-item__title">Miles per Gallon:</p>
          <div class="form-item__wrapper form-item__wrapper--gross flex-wrap">
            <input
              type="number"
              min="1"
              v-model.number="input.milesPerGallon"
              step="0.01"
              required
              class="form-item__input form-item__input--number"
            />
          </div>
        </fieldset>
        <button
          type="submit"
          class="pw-calc-button btn et_pb_button"
          part="pwcalculator-button"
          :disabled="busy"
        >
          Calculate
        </button>
      </form>
      <br />
      <calculator-error v-if="failed" />
      <div class="pw-calc-output" v-else-if="fuelCost">
        <div class="pw-calc-output__wrapper flex flex-wrap">
          <dt class="pw-calc-output__item pw-calc-output__item--label inline">Fuel Cost:</dt>
          <dd class="pw-calc-output__item pw-calc-output__item--value inline">
            {{ fuelCostFormatted }}
          </dd>
        </div>
        <div class="pw-calc-disclaimer">
          <p>
            This calculator is solely for estimative purposes and no warranty is given as to the
            accuracy or completeness of any information. You should not make decisions based on
            results from this calculator. Talk to us for expert advice.
          </p>
        </div>
      </div>
    </div>
  </div>
</template>
<script setup lang="ts">
import currencyFormatter from '@/composables/CurrencyFormatter'
import { computed, ref } from 'vue'
import { hasNumbers, useCalculatorRequest } from '@/composables/CalculatorRequest'
import CalculatorError from './CalculatorError.vue'

type fuelCostInput = {
  annualMileage: number
  pricePerLitre: number
  milesPerGallon: number
}

const props = defineProps(['serviceRoot'])

const fuelCost = ref()
const input = ref<fuelCostInput>({
  annualMileage: 1,
  pricePerLitre: 1,
  milesPerGallon: 1
})
const fuelCostFormatted = computed(() => currencyFormatter(fuelCost.value))
const { busy, failed, send } = useCalculatorRequest((body): body is { fuelCost: number } =>
  hasNumbers(body, ['fuelCost'])
)

async function submitCalculation() {
  const result = await send(`${props.serviceRoot}/calculator/fuelcost`, input.value)
  if (!result) return
  fuelCost.value = result.fuelCost
}
</script>

<style lang="scss">
@use '@/scss/globals.scss';
</style>

<script setup lang="ts">
import FuelCost from '@/components/FuelCost.ce.vue'
import Payslip from '@/components/Payslip.ce.vue'
import PropertyTaxes from '@/components/PropertyTaxes.ce.vue'
import Vat from '@/components/Vat.ce.vue'

const payslipOptions = {
  england: [
    ['2027-04', '2027/28 Tax Year Calculation'],
    ['2026-04', '2026/27 Tax Year Calculation'],
    ['2025-04', '2025/26 Tax Year Calculation'],
    ['2024-04', '2024/25 Tax Year Calculation'],
    ['2024-01', '2023/24 Tax Year Calculation (from Jan NI change)'],
    ['2023-04', '2023/24 Tax Year Calculation']
  ],
  scotland: [
    // Provisional until the Scottish Budget is voted on (December 2026).
    ['2027-04', '2027/28 Scottish Tax Year Calculation (provisional)'],
    ['2026-04', '2026/27 Scottish Tax Year Calculation'],
    ['2025-04', '2025/26 Scottish Tax Year Calculation'],
    ['2024-04', '2024/25 Scottish Tax Year Calculation']
  ]
}

const propertyTaxesOptions = {
  england: [
    ['2025-04', 'From 1 April 2025'],
    ['2024-11', 'From 31 October 2024'],
    ['2022-09', 'From 23 September 2022'],
    ['2021-10', 'From 1st October 2021']
  ],
  wales: [
    ['2024-11', 'From 31 October 2024'],
    ['2022-09', 'From October 2022'],
    ['2021-10', 'From 1st October 2021']
  ],
  scotland: [
    ['2024-11', 'From 5 December 2024'],
    ['2022-09', 'From December 2022'],
    ['2021-10', 'From 1st October 2021']
  ]
}
</script>

<template>
  <main>
    <FuelCost service-root="http://localhost:8080" />
    <!-- Region-keyed option-data, as in demo/index.html. Payslip only has
         england and scotland regions. Use the demo page to check the defaults. -->
    <Payslip service-root="http://localhost:8080" :option-data="JSON.stringify(payslipOptions)" />
    <PropertyTaxes
      service-root="http://localhost:8080"
      :option-data="JSON.stringify(propertyTaxesOptions)"
    />
    <Vat service-root="http://localhost:8080" />
  </main>
</template>

<style lang="scss">
@use '@/scss/globals.scss';
</style>

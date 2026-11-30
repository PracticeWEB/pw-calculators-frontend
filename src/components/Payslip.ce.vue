<template>
  <div class="practiceweb-calculator" part="pwcalculator">
    <div class="pw-calc-header">
      <h3 class="pw-calc-header__title">Payslip Calculator</h3>
    </div>
    <form class="input input--width" @submit.prevent="submitCalculation" ref="scrollTo">
      <fieldset class="form-item">
        <p class="form-item__title">Gross Pay *</p>
        <div class="form-item__wrapper form-item__wrapper--gross flex-wrap">
          <span class="form-item__character form-item__character--pound">&#163;</span>
          <input
            name="grossPay"
            type="number"
            required
            min="1"
            step="0.01"
            v-model.number="input.grossPay"
            class="form-item__input form-item__input--number border-left"
            placeholder="Enter gross pay"
          />
          <label
            class="form-item__label flex-grow border-left"
            :class="{ active: input.period === 'annual' }"
          >
            <input
              type="radio"
              v-model="input.period"
              value="annual"
              class="form-item__input form-item__input--radio form-item__input--radio--hidden"
            />Annual
          </label>
          <label
            class="form-item__label flex-grow border-left"
            :class="{ active: input.period === 'month' }"
          >
            <input
              type="radio"
              v-model="input.period"
              value="month"
              class="form-item__input form-item__input--radio form-item__input--radio--hidden"
            />Monthly
          </label>
          <label
            class="form-item__label flex-grow border-left"
            :class="{ active: input.period === 'week' }"
          >
            <input
              type="radio"
              v-model="input.period"
              value="week"
              class="form-item__input form-item__input--radio form-item__input--radio--hidden"
            />Weekly
          </label>
        </div>
      </fieldset>
      <fieldset class="form-item">
        <p class="form-item__title">Where do you pay income Tax? *</p>
        <div class="form-item__wrapper form-item__wrapper--mobile flex-wrap">
          <label
            class="form-item__label form-item__label--radio-spacing"
            :class="{ active: input.region === 'england' }"
          >
            <input
              type="radio"
              v-model="input.region"
              value="england"
              class="form-item__input form-item__input--radio"
            />England, Wales, Northern Ireland
          </label>
          <label
            class="form-item__label form-item__label--radio-spacing"
            :class="{ active: input.region === 'scotland' }"
          >
            <input
              type="radio"
              v-model="input.region"
              value="scotland"
              class="form-item__input form-item__input--radio"
            />Scotland
          </label>
        </div>
      </fieldset>
      <fieldset class="form-item">
        <p class="form-item__title">Percentage of salary paid into pension</p>
        <div class="form-item__wrapper">
          <div class="flex">
            <input
              type="number"
              min="0"
              v-model.number="input.pensionPercentage"
              class="form-item__input form-item__input--number"
            />
            <span class="form-item__character form-item__character--percent inline border-left"
              >&#37;</span
            >
          </div>
        </div>
      </fieldset>
      <fieldset class="form-item">
        <p class="form-item__title">Pension scheme</p>
        <div class="form-item__wrapper form-item__wrapper--two">
          <label
            class="form-item__label form-item__label--radio-spacing"
            :class="{ active: input.pensionType === 'auto' }"
          >
            <input
              type="radio"
              v-model="input.pensionType"
              value="auto"
              class="form-item__input form-item__input--radio"
            />Auto-enrolment
          </label>
          <label
            class="form-item__label form-item__label--radio-spacing"
            :class="{ active: input.pensionType === 'employer' }"
          >
            <input
              type="radio"
              v-model="input.pensionType"
              value="employer"
              class="form-item__input form-item__input--radio"
            />Employer
          </label>
          <label
            class="form-item__label form-item__label--radio-spacing"
            :class="{ active: input.pensionType === 'sacrifice' }"
          >
            <input
              type="radio"
              v-model="input.pensionType"
              value="sacrifice"
              class="form-item__input form-item__input--radio"
            />Salary sacrifice
          </label>
          <label
            class="form-item__label form-item__label--radio-spacing"
            :class="{ active: input.pensionType === 'personal' }"
          >
            <input
              type="radio"
              v-model="input.pensionType"
              value="personal"
              class="form-item__input form-item__input--radio"
            />Personal
          </label>
        </div>
        <div v-if="input.pensionType === 'sacrifice'">
          <p>
            Has the sacrifice been applied above?<input
              type="checkbox"
              v-model="input.salarySacrificeApplied"
            />
          </p>
        </div>
      </fieldset>
      <fieldset class="form-item">
        <p class="form-item__title">Student loans</p>
        <p class="form-item__help">
          Tick every plan you're repaying. Plans are based on where and when you took out each loan,
          not on where you pay income tax now. If you're not sure, check your student loan account.
        </p>
        <div class="form-item__wrapper form-item__wrapper--checkboxes">
          <label
            v-for="plan in studentLoanPlans"
            :key="plan.value"
            class="form-item__label form-item__label--radio-spacing"
            :class="{ active: input.studentLoanPlans.includes(plan.value) }"
          >
            <input
              type="checkbox"
              v-model="input.studentLoanPlans"
              :value="plan.value"
              class="form-item__input form-item__input--radio"
            />{{ plan.name }} ({{ plan.detail }})
          </label>
        </div>
      </fieldset>
      <fieldset class="form-item">
        <p class="form-item__title">Benefits in kind (annual value)</p>
        <div class="form-item__wrapper">
          <div class="flex">
            <span class="form-item__character form-item__character--pound">&#163;</span>
            <input
              name="benefitsInKind"
              type="number"
              min="0"
              step="0.01"
              v-model.number="input.benefitsInKind"
              class="form-item__input form-item__input--number border-left"
            />
          </div>
        </div>
        <p class="form-item__help">
          The total taxable value of your benefits for the tax year, such as private medical
          insurance or a company car. Include them whether they're shown on your payslip or reported
          on a P11D form. Enter the yearly total, even if you've chosen monthly or weekly pay, and
          leave out tax-free benefits. Rules and values change from year to year, so check with your
          employer. A P11D from an earlier year is only a guide.
        </p>
      </fieldset>
      <fieldset class="form-item">
        <p class="form-item__title">Tax year:</p>
        <div class="form-item__wrapper form-item__wrapper--year-selector flex-wrap">
          <label
            v-for="[date_key, date_value] in dateOptions"
            :key="date_key"
            class="form-item__label flex-grow"
            :class="{ active: input.date === date_key }"
          >
            <input
              type="radio"
              v-model="input.date"
              :value="date_key"
              class="form-item__input form-item__input--radio form-item__input--radio--hidden"
            />
            {{ date_value }}
          </label>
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
    <calculator-error class="pw-calc-output__width" v-if="failed" />
    <div class="pw-calc-output pw-calc-output__width pw-calc-output--tabs" v-else-if="submitted">
      <p class="pw-calc-output__description">
        Results based on <strong>{{ submitted.period }}</strong> Gross pay of
        <span>{{ currencyFormatter(submitted.grossPay) }}</span>
      </p>
      <tabs>
        <tab v-for="(tabname, tabkey) in tabNames" :name="tabname" :key="tabkey">
          <dl>
            <div class="pw-calc-output__main">
              <dt class="pw-calc-output__item pw-calc-output__item-title">Net Pay:</dt>
              <dd class="pw-calc-output__item pw-calc-output__item--value">
                {{ outputFormatted[tabkey]['netPay'] }}
              </dd>
            </div>
            <p class="pw-calc-output__values-header">Breakdown</p>
            <div class="pw-calc-output__wrapper">
              <template v-if="output[tabkey].benefitsInKind > 0">
                <dt class="pw-calc-output__item pw-calc-output__item--label">
                  Benefits in kind (taxable, not paid as cash):
                </dt>
                <dd class="pw-calc-output__item pw-calc-output__item--value">
                  {{ outputFormatted[tabkey]['benefitsInKind'] }}
                </dd>
              </template>
              <dt class="pw-calc-output__item pw-calc-output__item--label">PAYE Deduction:</dt>
              <dd class="pw-calc-output__item pw-calc-output__item--value">
                {{ outputFormatted[tabkey]['payeDeduction'] }}
              </dd>
              <template v-if="output[tabkey].payeUncollected > 0">
                <dt class="pw-calc-output__item pw-calc-output__item--label">
                  Tax not collected through payroll*:
                </dt>
                <dd class="pw-calc-output__item pw-calc-output__item--value">
                  {{ outputFormatted[tabkey]['payeUncollected'] }}
                </dd>
              </template>
              <dt class="pw-calc-output__item pw-calc-output__item--label">NI Deduction:</dt>
              <dd class="pw-calc-output__item pw-calc-output__item--value">
                {{ outputFormatted[tabkey]['niDeduction'] }}
              </dd>
              <dt class="pw-calc-output__item pw-calc-output__item--label">
                Student Loan Deduction:
              </dt>
              <dd class="pw-calc-output__item pw-calc-output__item--value">
                {{ outputFormatted[tabkey]['studentLoanDeduction'] }}
              </dd>
              <template v-if="output[tabkey].postgraduateLoanDeduction > 0">
                <dt class="pw-calc-output__item pw-calc-output__item--label">
                  Plan 3 (Postgraduate Loan) Deduction:
                </dt>
                <dd class="pw-calc-output__item pw-calc-output__item--value">
                  {{ outputFormatted[tabkey]['postgraduateLoanDeduction'] }}
                </dd>
              </template>
              <dt class="pw-calc-output__item pw-calc-output__item--label">Employers NI:</dt>
              <dd class="pw-calc-output__item pw-calc-output__item--value">
                {{ outputFormatted[tabkey]['employerContribution'] }}
              </dd>
              <template v-if="output[tabkey].class1ANI > 0">
                <dt class="pw-calc-output__item pw-calc-output__item--label">
                  Employers Class 1A NI (on benefits):
                </dt>
                <dd class="pw-calc-output__item pw-calc-output__item--value">
                  {{ outputFormatted[tabkey]['class1ANI'] }}
                </dd>
              </template>
              <dt class="pw-calc-output__item pw-calc-output__item--label">Employers Cost:</dt>
              <dd class="pw-calc-output__item pw-calc-output__item--value">
                {{ outputFormatted[tabkey]['employerCost'] }}
              </dd>
              <dt class="pw-calc-output__item pw-calc-output__item--label">
                Pension contributions:
              </dt>
              <dd class="pw-calc-output__item pw-calc-output__item--value">
                {{ outputFormatted[tabkey]['pensionContribution'] }}
              </dd>
            </div>
            <div class="pw-calc-output__notes">
              <p v-if="output[tabkey].payeUncollected > 0">
                * Tax over the limit that can be taken through payroll (half of the pay you
                receive). HMRC collects it after the end of the tax year.
              </p>
              <p v-if="plansNotApplied.length">
                {{ plansNotAppliedNote }}
              </p>
            </div>
          </dl>
        </tab>
      </tabs>
      <div class="pw-calc-disclaimer">
        <p>
          This calculator is solely for estimative purposes and no warranty is given as to the
          accuracy or completeness of any information. You should not make decisions based on
          results from this calculator. Talk to us for expert advice.
        </p>
      </div>
    </div>
  </div>
</template>
<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import currencyFormatter from '@/composables/CurrencyFormatter'
import { hasNumbers, useCalculatorRequest } from '@/composables/CalculatorRequest'
import { chooseDate, useDateOptions } from '@/composables/DateOptions'
import CalculatorError from './CalculatorError.vue'
// @ts-expect-error vue3-tabs-component ships typings but its package exports don't expose them.
import { Tab, Tabs } from 'vue3-tabs-component'

type payslipInput = {
  date: string
  grossPay: number
  period: string
  region: string
  pensionPercentage: number
  pensionType: string
  salarySacrificeApplied: boolean
  studentLoanPlans: string[]
  // Annual, whatever the period. v-model.number gives '' for an empty field.
  benefitsInKind: number | ''
}
type payslipOutputPeriod = {
  netPay: number
  payeDeduction: number
  payeUncollected: number
  niDeduction: number
  studentLoanDeduction: number
  postgraduateLoanDeduction: number
  studentLoanPlansApplied?: string[]
  benefitsInKind: number
  class1ANI: number
  employerContribution: number
  employerCost: number
  pensionContribution: number
}
type payslipPeriod = 'annual' | 'month' | 'week'
type payslipOutput = Record<payslipPeriod, payslipOutputPeriod>

const props = defineProps({
  serviceRoot: {
    type: String,
    required: true
  },
  optionData: {
    type: String,
    // Used when Horizon passes no option-data. Mirrors the live
    // pw_calculator_payslip_options WordPress option (2026-11).
    default: JSON.stringify([
      ['2026-04', '2026/27 Tax Year Calculation'],
      ['2025-04', '2025/26 Tax Year Calculation'],
      ['2024-04', '2024/25 Tax Year Calculation'],
      ['2024-01', '2023/24 Tax Year Calculation (from Jan NI change)'],
      ['2023-04', '2023/24 Tax Year Calculation']
    ])
  },
  defaultOption: {
    type: String
  }
})

// Every plan can be ticked for every tax year: the form doesn't change with
// the date. The API ignores plans that didn't exist yet and lists the ones it
// used in studentLoanPlansApplied. Details follow the House of Commons Library
// briefing on student loan plans.
const studentLoanPlans = [
  {
    value: 'plan1',
    name: 'Plan 1',
    detail: 'England or Wales before September 2012, or Northern Ireland'
  },
  {
    value: 'plan2',
    name: 'Plan 2',
    detail:
      'England from September 2012 to July 2023, or Wales from September 2012, including PGCEs'
  },
  {
    value: 'plan3',
    name: 'Plan 3',
    detail: "Postgraduate Loan for a master's or doctorate, England or Wales"
  },
  { value: 'plan4', name: 'Plan 4', detail: 'Scotland, including postgraduate loans' },
  {
    value: 'plan5',
    name: 'Plan 5',
    detail: 'England, undergraduate or PGCE courses from August 2023'
  }
]

const input = ref<payslipInput>({
  salarySacrificeApplied: false,
  date: '',
  grossPay: 0,
  pensionPercentage: 0,
  pensionType: 'auto',
  period: 'annual',
  region: 'england',
  studentLoanPlans: [],
  benefitsInKind: 0
})

// Date buttons for the selected region. Payslip only distinguishes Scotland:
// England, Wales and Northern Ireland all use the "england" options.
const { dateOptions } = useDateOptions(
  () => props.optionData,
  () => input.value.region,
  ['england', 'wales', 'scotland']
)
// Keep the selected date one of the region's buttons.
watch(
  dateOptions,
  (options) => {
    input.value.date = chooseDate(options, input.value.date, props.defaultOption)
  },
  { immediate: true }
)

const tabNames: Record<payslipPeriod, string> = {
  annual: 'Annually',
  month: 'Monthly',
  week: 'Weekly'
}
const emptyPeriod = (): payslipOutputPeriod => ({
  netPay: 0,
  payeDeduction: 0,
  payeUncollected: 0,
  niDeduction: 0,
  studentLoanDeduction: 0,
  postgraduateLoanDeduction: 0,
  benefitsInKind: 0,
  class1ANI: 0,
  employerContribution: 0,
  employerCost: 0,
  pensionContribution: 0
})
const output = ref<payslipOutput>({
  annual: emptyPeriod(),
  month: emptyPeriod(),
  week: emptyPeriod()
})
const { busy, failed, send } = useCalculatorRequest(
  (body): body is payslipOutput =>
    typeof body === 'object' &&
    body !== null &&
    Object.keys(tabNames).every((period) =>
      hasNumbers((body as Record<string, unknown>)[period], ['netPay'])
    )
)

// The input as last sent, so the results don't change while the form is edited.
const submitted = ref<payslipInput | null>(null)

// use a ref to allow us to handle the scroll to results. We actually target the form since the results may not be in the viewport yet.
const scrollTo = ref<null | HTMLDivElement>(null)

const moneyFields = [
  'netPay',
  'payeDeduction',
  'payeUncollected',
  'niDeduction',
  'studentLoanDeduction',
  'postgraduateLoanDeduction',
  'benefitsInKind',
  'class1ANI',
  'employerContribution',
  'employerCost',
  'pensionContribution'
] as const

const outputFormatted = computed(() => {
  const formatted = {} as Record<payslipPeriod, Record<string, string>>
  for (const period of Object.keys(tabNames) as payslipPeriod[]) {
    formatted[period] = Object.fromEntries(
      moneyFields.map((field) => [field, currencyFormatter(output.value[period][field] ?? 0)])
    )
  }
  return formatted
})

// Ticked plans that don't exist in the chosen tax year, e.g. Plan 5 before
// 2026-27. Nothing if the API doesn't say which plans it used.
const plansNotApplied = computed(() => {
  const applied = output.value.annual.studentLoanPlansApplied
  if (!submitted.value || !applied) return []
  const sent = submitted.value.studentLoanPlans
  return studentLoanPlans
    .filter((plan) => sent.includes(plan.value) && !applied.includes(plan.value))
    .map((plan) => plan.name)
})
const plansNotAppliedNote = computed(() => {
  const names = plansNotApplied.value
  return names.length === 1
    ? `${names[0]} doesn't apply to the selected tax year, so it isn't included.`
    : `${names.slice(0, -1).join(', ')} and ${names.at(-1)} don't apply to the selected tax year, so they aren't included.`
})

async function submitCalculation() {
  const request: payslipInput = {
    ...input.value,
    // In form order rather than the order they were ticked.
    studentLoanPlans: studentLoanPlans
      .map((plan) => plan.value)
      .filter((plan) => input.value.studentLoanPlans.includes(plan)),
    benefitsInKind: Math.max(0, input.value.benefitsInKind || 0)
  }
  const result = await send(`${props.serviceRoot}/calculator/payslip`, request)
  if (!result) return
  output.value = result
  submitted.value = request
  scrollToResults()
}

function scrollToResults() {
  scrollTo.value?.scrollIntoView()
}
</script>
<style lang="scss">
@use '@/scss/globals.scss';
</style>

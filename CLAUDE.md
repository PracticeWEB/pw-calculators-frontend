# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

Vue 3 + TypeScript + Vite project producing four UK finance calculators (fuel cost, payslip, property taxes, VAT) that are shipped as **web components** (custom elements) and embedded in the PracticeWEB "Horizon" WordPress site via shortcode. See `HorizonSupport.md` for the deployment/integration notes.

## Commands

Package manager is npm (`package-lock.json`); Node version is pinned in `.nvmrc` (run `nvm use`).

- `npm run dev` — Vite dev server for `index.html` → `src/main.ts` → `src/App.vue`, which renders all four calculators as plain Vue components (pointed at `http://localhost:8080`).
- `npm run build` — type-check (`vue-tsc`) + standard Vite build into `dist/`. This is the dev/demo app build, not the deliverable.
- `npm run type-check` — `vue-tsc` for the app and the tests, plus `tsc` for the vite configs and `scripts/`.
- `npm test` — Vitest, single run; `npm run test:watch` to watch. Run one file with `npx vitest run src/components/__tests__/Payslip.test.ts`, or filter by test name with `-t "region"`.
- `npm run lint` — ESLint with `--fix`. `npm run format` — Prettier on the repo, except markdown (`.prettierignore`); `npm run format:check` to check only.
- `npm run build:elements` — **the real deliverable**: builds every calculator into `elements/{name}/` as `{name}.umd.js` and `{name}.iife.js`. Build some with `npm run build:elements -- payslip vat`.

Tests (Vitest, happy-dom; config in `vitest.config.ts`, types in `tsconfig.vitest.json`):
- `src/**/__tests__/` holds unit tests (e.g. `DateOptions`) and component tests that mount the `.ce.vue` files with `@vue/test-utils`. These mock `fetch`; tests never need the backend running.
- `tests/elements.test.ts` runs `scripts/build-elements.ts`, so it rewrites `elements/`. It then loads each built bundle into a fresh happy-dom page and checks that the tag registers and renders. It also covers the UMD-vs-IIFE behaviour on a page with an AMD loader.

To check the built elements by hand, run `npm run build:elements` then `npm run dev` and open `/demo/`. It loads each bundle as a classic script, as Horizon does, and covers both `option-data` formats. Use `?api=<service root>` to point at another backend (don't commit staging or production hostnames), `?calc=payslip,vat` to load only some calculators, and `?format=iife` to load the IIFE files.

## Architecture

- **Components** live in `src/components/*.ce.vue`. The `.ce.vue` suffix makes `@vitejs/plugin-vue` inline the component's `<style>` into the shadow root when used via `defineCustomElement`. Each component imports `@/scss/globals.scss` (shared styles; `:host { all: inherit }` so the element inherits host-page styling).
- **Element builds** are driven by `scripts/build-elements.ts` (run directly by Node, no config file per calculator). It holds the list of calculators and runs one Vite library build per name, because UMD can't have several entry points. The entry is `src/elements/{name}.ts`, which registers `pwcalculator-{name}` via `defineCustomElement`. Each build writes `{name}.umd.js`, which Horizon's PHP currently loads, and `{name}.iife.js`, a plain script that always runs. UMD defers to an AMD loader if the page has one, so IIFE is where the plugin should move. Keep producing both until the plugin has switched. The script sets `NODE_ENV=production` *before* dynamically importing Vite and the Vue plugin, because Vue's template compiler picks its dev or production build at load time. Adding a calculator means adding a component, an entry file and a name in that list.
- **Backend**: components do no calculation themselves. They `POST` JSON input to `${serviceRoot}/calculator/{name}` and render the JSON response. `service-root` is a required attribute on every element.
- **Requests** go through `useCalculatorRequest` (`src/composables/CalculatorRequest.ts`). It allows one request at a time (`busy` disables the submit button) and only accepts a response that passes the component's own result check. Horizon's WordPress proxy (`CalculatorProxyRouteController` in the plugin) answers 200 whatever the backend does, passing on its error body or `null`, so `response.ok` alone can't detect failure. The check should cover only the fields the results panel needs; other fields can be anything. On failure `failed` is set and `CalculatorError.vue` shows in place of the results.
- **Attributes** (kebab-case on the tag, camelCase props): `service-root`; payslip and propertytaxes also take `option-data` (JSON date/tax-year options per region, first entry is default; see Gotchas) and `default-option`. Horizon populates `option-data` from the `pw_calculator_payslip_options` and `pw_calculator_propertytaxes_options` WordPress options. `HorizonSupport.md` covers their format and updating them with WP-CLI (`@{sitealias}` or `@all`).
- **Styling hooks** for host pages: shadow parts `pwcalculator` (top-level div), `pwcalculator-button` (submit button) and `pwcalculator-error` (error panel), targeted with `::part(...)`.
- Currency output goes through `src/composables/CurrencyFormatter.ts` (en-GB, GBP).
- `@` alias → `src/`.

## Adding a calculator

1. `src/components/{Name}.ce.vue`: keep the `.ce.vue` suffix (styles go into the shadow root) and copy an existing calculator's conventions:
   - `@use '@/scss/globals.scss'` in the `<style lang="scss">` block.
   - `part="pwcalculator"` on the root element and `part="pwcalculator-button"` on the submit button.
   - A required `serviceRoot` prop, with the form sending JSON to `${serviceRoot}/calculator/{name}` through `useCalculatorRequest`, with a check that the response has the fields the results show.
   - `:disabled="busy"` on the submit button, and `<calculator-error v-if="failed" />` before the results (`v-else-if`).
   - `currencyFormatter` for money values.
2. `src/elements/{name}.ts`: `customElements.define('pwcalculator-{name}', defineCustomElement(Component))`.
3. Add `{name}` to the `calculators` list in `scripts/build-elements.ts`.
4. Add it to `src/App.vue` (dev server) and to the scenarios in `demo/index.html`.
5. Add component tests in `src/components/__tests__/`. The build smoke test picks up the new entry file automatically.
6. Horizon needs no code change: its PHP loads `elements/{name}/{name}.umd.js` (or `.iife.js` once switched), renders `<pwcalculator-{name}>` and passes the `pw_calculator_{name}_options` WordPress option as `option-data` if it's set. The backend needs the `/calculator/{name}` endpoint.

## Gotchas

- `option-data` is parsed by `src/composables/DateOptions.ts`, shared by Payslip and PropertyTaxes. It never throws: invalid or missing data just gives no date buttons. It accepts two formats: the current region-keyed object (`{"england": [[key,label],...], ...}`) and the legacy flat array, which is copied to every region. Keep the legacy format working because live Horizon content still uses it.
- npm enforces peer dependencies, unlike the Yarn 1 setup this project used before. When bumping `vite`, bump `@vitejs/plugin-vue` to a version that supports it.
- `elements/` and `dist/` are build output and git-ignored; `elements/` is synced manually into the `practiceweb-calculators/elements/` folder of the Horizon project.
- Prettier style: no semicolons, single quotes, 2-space indent, width 100, no trailing commas.
- Date keys aren't validated by the backend, by design: it builds each calculation's config by merging JSON files by date and region, so any key resolves to a config. An unrecognised key is not an error condition, and component code shouldn't treat it as one.
- `package.json` `overrides` moves `js-beautify`'s `glob` and `editorconfig` to patched majors. `js-beautify` comes in through `@vue/test-utils`, and only its CLI uses those two packages. Remove the override once `js-beautify` updates them itself.

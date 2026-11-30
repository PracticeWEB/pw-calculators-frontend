# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

Vue 3 + TypeScript + Vite project producing four UK finance calculators (fuel cost, payslip, property taxes, VAT) that are shipped as **web components** (custom elements) and embedded in the PracticeWEB "Horizon" WordPress site via shortcode. See `HorizonSupport.md` for the deployment/integration notes.

## Commands

Package manager is npm (`package-lock.json`); Node version is pinned in `.nvmrc` (run `nvm use`).

- `npm run dev` — Vite dev server for `index.html` → `src/main.ts` → `src/App.vue`, which renders all four calculators as plain Vue components (pointed at `http://localhost:8080`).
- `npm run build` — type-check (`vue-tsc`) + standard Vite build into `dist/`. This is the dev/demo app build, not the deliverable.
- `npm run type-check` — `vue-tsc` only.
- `npm run lint` — ESLint with `--fix`. `npm run format` — Prettier on `src/`.
- `npm run build:elements` — **the real deliverable**: builds every calculator into `elements/{name}/{name}.umd.js`. Build some with `npm run build:elements -- payslip vat`.

There is no test suite. Manual testing of built elements uses `element-test*.html` at the repo root (open after `build:elements`, served from the repo root).

## Architecture

- **Components** live in `src/components/*.ce.vue`. The `.ce.vue` suffix makes `@vitejs/plugin-vue` inline the component's `<style>` into the shadow root when used via `defineCustomElement`. Each component imports `@/scss/globals.scss` (shared styles; `:host { all: inherit }` so the element inherits host-page styling).
- **Element builds** are driven by `scripts/build-elements.ts` (run directly by Node, no config file per calculator). It holds the list of calculators and runs one Vite library build per name, because UMD can't have several entry points. The entry is `src/elements/{name}.ts`, which registers `pwcalculator-{name}` via `defineCustomElement`. Output is UMD only, named `.umd.js` because WordPress rejects the `.cjs` Vite would otherwise use. The script sets `NODE_ENV=production` *before* dynamically importing Vite and the Vue plugin, because Vue's template compiler picks its dev or production build at load time. Adding a calculator means adding a component, an entry file and a name in that list.
- **Backend**: components do no calculation themselves. They `POST` JSON input to `${serviceRoot}/calculator/{name}` and render the JSON response. `service-root` is a required attribute on every element.
- **Attributes** (kebab-case on the tag, camelCase props): `service-root`; payslip and propertytaxes also take `option-data` (JSON date/tax-year options per region, first entry is default; see Gotchas) and `default-option`. Horizon populates `option-data` from WordPress options (e.g. `pw_calculator_payslip_options`).
- **Styling hooks** for host pages: shadow parts `pwcalculator` (top-level div) and `pwcalculator-button` (submit button), targeted with `::part(...)`.
- Currency output goes through `src/composables/CurrencyFormatter.ts` (en-GB, GBP).
- `@` alias → `src/`.

## Gotchas

- `option-data` accepts two formats: the current region-keyed object (`{"england": [[key,label],...], ...}`) and the legacy flat array, which `onMounted` copies to every region. Keep the legacy format working because live Horizon content still uses it.
- npm enforces peer dependencies, unlike the Yarn 1 setup this project used before. When bumping `vite`, bump `@vitejs/plugin-vue` to a version that supports it.
- `elements/` and `dist/` are build output and git-ignored; `elements/` is synced manually into the `practiceweb-calculators/elements/` folder of the Horizon project.
- Prettier style: no semicolons, single quotes, 2-space indent, width 100, no trailing commas (not consistently applied to existing components).

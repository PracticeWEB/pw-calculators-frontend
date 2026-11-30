# pw-calculators

UK finance calculators (fuel cost, payslip, property taxes and VAT), built with Vue 3 and shipped as web components for the PracticeWEB Horizon WordPress sites.

Each calculator is a custom element, such as `<pwcalculator-payslip>`. The calculations happen in a separate calculator service: the element sends the form input as JSON to `{service-root}/calculator/{name}` and displays the response.

See [HorizonSupport.md](HorizonSupport.md) for how the plugin loads the elements, the date options and how to update them with WP-CLI, and styling with `::part`.

## Setup

Requires Node (version in `.nvmrc`) and npm.

```sh
nvm use
npm ci
```

## Commands

| Command | What it does |
|---|---|
| `npm run build:elements` | Builds the web components into `elements/{name}/` (`{name}.umd.js` and `{name}.iife.js`). This is what gets deployed. Pass names to build only some, e.g. `npm run build:elements -- payslip vat`. |
| `npm run dev` | Dev server with hot reload. `/` renders all calculators as Vue components; `/demo/` loads the built elements as Horizon does. |
| `npm test` | Runs the tests (Vitest). `npm run test:watch` re-runs on change. |
| `npm run type-check` | Type-checks the app, the tests, and the build configs and scripts. |
| `npm run lint` | ESLint, applying fixes. |
| `npm run format` | Formats the code with Prettier. `npm run format:check` reports unformatted files without changing them. Markdown is excluded (`.prettierignore`). |
| `npm run build` | Type-checks and builds the dev app into `dist/`. Not deployed. |

The dev app and the demo page expect the calculator service at `http://localhost:8080`. On the demo page, `?api=<url>` points it elsewhere, `?calc=payslip` shows a single calculator and `?format=iife` loads the IIFE files.

## Editor setup

Code is formatted with Prettier (`.prettierrc.json`). ESLint only checks code quality, so the two don't conflict. Set your editor to use Prettier, so its own formatter doesn't undo it:

- **PhpStorm:** in *Settings → Languages & Frameworks → JavaScript → Prettier*, choose *Automatic Prettier configuration* and tick *Run on save* and *Run on 'Reformat Code' action*. Then right-click `.prettierrc.json` and choose *Apply Prettier Code Style Rules*, so auto-imports and other generated code use single quotes and no semicolons. Leave *Reformat code* off in *Settings → Tools → Actions on Save*.
- **VS Code:** install the Prettier extension (`esbenp.prettier-vscode`), turn on `editor.formatOnSave`, and make Prettier the default formatter, including for `.vue` files (`"[vue]": { "editor.defaultFormatter": "esbenp.prettier-vscode" }`). Otherwise the Vue extension formats them.

If something slips through, `npm run format` fixes it.

## Project layout

```
src/components/{Name}.ce.vue   the calculators (.ce.vue puts their styles in the shadow root)
src/elements/{name}.ts         registers each component as <pwcalculator-{name}>
src/composables/               shared helpers (currency formatting, date options)
scripts/build-elements.ts      builds every calculator listed in it
demo/index.html                manual check of the built elements
tests/                         build smoke test; unit and component tests are in src/**/__tests__/
```

## Deploying

Run `npm run build:elements` and sync the `elements/` folder into the plugin's `elements/` folder. See [HorizonSupport.md](HorizonSupport.md).

## Adding a calculator

1. Create the component in `src/components/{Name}.ce.vue`, following the existing calculators' conventions.
2. Add `src/elements/{name}.ts` to register `<pwcalculator-{name}>`.
3. Add `{name}` to the list in `scripts/build-elements.ts`.
4. Add it to `src/App.vue` and `demo/index.html`, and add component tests.

The plugin needs no code change. The calculator service needs a `/calculator/{name}` endpoint.

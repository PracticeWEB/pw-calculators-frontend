/**
 * Builds each calculator as a self-registering web component for Horizon.
 *
 *   npm run build:elements            # all calculators
 *   npm run build:elements -- vat     # just the named ones
 *
 * Each calculator needs src/elements/{name}.ts, which registers the
 * pwcalculator-{name} custom element. Each build writes two files to
 * elements/{name}/, both of which register the element when loaded:
 *
 *   {name}.umd.js   UMD. This is what Horizon currently loads. If the page has an
 *                   AMD loader (RequireJS etc.) it hands itself to that loader
 *                   instead of running, so the element might never register.
 *   {name}.iife.js  IIFE. A plain script that always runs. Horizon can switch to
 *                   this at its own pace.
 *
 * Vite builds both formats from one entry in one build, but can't combine several
 * entries in a UMD or IIFE build, so this runs one build per calculator.
 */
import { fileURLToPath } from 'node:url'
import type { InlineConfig } from 'vite'

// The Vite CLI sets this before anything loads, but build() doesn't. Vue's
// template compiler picks its dev or production build from it when first
// loaded, so it must be set before Vite and the Vue plugin are imported. That
// is why these are dynamic imports: static imports would run before this line.
process.env.NODE_ENV = 'production'
const { build } = await import('vite')
const { default: vue } = await import('@vitejs/plugin-vue')

const calculators = ['fuelcost', 'payslip', 'propertytaxes', 'vat']

const root = fileURLToPath(new URL('..', import.meta.url))

function elementConfig(name: string): InlineConfig {
  return {
    root,
    configFile: false,
    // Don't copy public/ (favicon) into the element output.
    publicDir: false,
    plugins: [vue()],
    define: {
      // Vue checks this to strip its dev-only code. There's no `process` in the browser.
      'process.env.NODE_ENV': JSON.stringify('production')
    },
    resolve: {
      alias: { '@': fileURLToPath(new URL('../src', import.meta.url)) }
    },
    build: {
      outDir: `elements/${name}`,
      lib: {
        entry: `src/elements/${name}.ts`,
        name: `pwcalculator_${name}`,
        formats: ['umd', 'iife'],
        // Both must end in .js: WordPress won't accept other extensions such as
        // the .cjs Vite would otherwise use for UMD here.
        fileName: (format) => `${name}.${format}.js`
      }
    }
  }
}

const requested = process.argv.slice(2)
const unknown = requested.filter((name) => !calculators.includes(name))
if (unknown.length) {
  console.error(`Unknown calculator(s): ${unknown.join(', ')}. Expected: ${calculators.join(', ')}`)
  process.exit(1)
}

for (const name of requested.length ? requested : calculators) {
  await build(elementConfig(name))
}

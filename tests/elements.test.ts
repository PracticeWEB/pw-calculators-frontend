// @vitest-environment node
/**
 * Builds the web components and loads each bundle into a fresh simulated page,
 * the way Horizon includes them: a plain script, then the custom element tag.
 * This catches problems that only show up in the built output, such as
 * references to `process` that Vite didn't replace.
 */
import { execFileSync } from 'node:child_process'
import { readdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { Window } from 'happy-dom'
import { afterEach, beforeAll, describe, expect, it } from 'vitest'

const root = fileURLToPath(new URL('..', import.meta.url))
// Every entry file, so this fails if a calculator is missing from the build
// script's list.
const calculators = readdirSync(`${root}/src/elements`).map((file) => file.replace(/\.ts$/, ''))
const formats = ['umd', 'iife']

const windows: Window[] = []

/** A blank page with `<pwcalculator-{calc}>` on it, plus optional setup. */
function pageWith(calc: string, setup?: (window: Window) => void) {
  const window = new Window({ url: 'http://localhost/' })
  windows.push(window)
  setup?.(window)
  const element = window.document.createElement(`pwcalculator-${calc}`)
  element.setAttribute('service-root', 'http://localhost:8080')
  window.document.body.append(element)
  return { window, element }
}

function loadBundle(window: Window, calc: string, format: string) {
  window.eval(readFileSync(`${root}/elements/${calc}/${calc}.${format}.js`, 'utf8'))
}

beforeAll(() => {
  execFileSync(process.execPath, ['scripts/build-elements.ts'], { cwd: root, stdio: 'pipe' })
}, 60_000)

afterEach(async () => {
  await Promise.all(windows.splice(0).map((window) => window.happyDOM.close()))
})

describe.each(calculators)('%s element', (calc) => {
  it.each(formats)(
    '%s bundle registers the tag and renders the form in a shadow root',
    async (format) => {
      const { window, element } = pageWith(calc)
      loadBundle(window, calc, format)
      await window.happyDOM.waitUntilComplete()

      expect(window.customElements.get(`pwcalculator-${calc}`)).toBeDefined()
      const shadow = element.shadowRoot
      expect(shadow?.querySelector('form')).toBeTruthy()
      expect(shadow?.querySelector('[part="pwcalculator-button"]')).toBeTruthy()
      // .ce.vue styles are inlined into the shadow root.
      expect(shadow?.querySelector('style')?.textContent).toContain(':host')
    }
  )
})

describe('on a page with an AMD loader', () => {
  // A minimal stand-in for RequireJS: records modules instead of running them.
  const withAmdLoader = (window: Window) => {
    const define = Object.assign(() => {}, { amd: {} })
    Object.assign(window, { define })
  }

  it('the UMD bundle hands itself to the loader and does not register the tag', () => {
    const { window } = pageWith('vat', withAmdLoader)
    loadBundle(window, 'vat', 'umd')
    expect(window.customElements.get('pwcalculator-vat')).toBeUndefined()
  })

  it('the IIFE bundle still registers the tag', () => {
    const { window } = pageWith('vat', withAmdLoader)
    loadBundle(window, 'vat', 'iife')
    expect(window.customElements.get('pwcalculator-vat')).toBeDefined()
  })
})

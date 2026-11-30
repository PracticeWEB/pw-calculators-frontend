**Adding calculators to Horizon.**

We support building the calculators as web components.
A command to generate the code for all of these is provided.

```
npm run build:elements
```

This will write a folder for each supported calculator to the elements folder. The format is
```
{calculator}
  - {calculator}.umd.js
  - {calculator}.iife.js
```
where {calculator} is the internal name for the calculator. Both files register the `pwcalculator-{calculator}` tag when loaded; load one or the other, not both.

- `{calculator}.umd.js` is what the plugin currently loads. If a page has an AMD loader (e.g. RequireJS), UMD hands itself to that loader instead of running, so the element may never register.
- `{calculator}.iife.js` is a plain script that always runs. It's the recommended file to switch the plugin to.
A developer should be able to sync the whole `elements/` folder with the `elements/` folder in the `practiceweb-calculators/elements/` folder.

Earlier builds also produced `favicon.ico`, `{calculator}.js` and `{calculator}.umd.cjs`. Horizon never used these, so they are no longer generated and can be removed from Horizon.

On the Horizon side we assume that the component name matches the name used in the Horizon shortcode. It will then load the javascript and render the component tag.

To build only some calculators, name them:
```
npm run build:elements -- payslip vat
```

To add a calculator, create its component in `src/components/`, add `src/elements/{calculator}.ts` to register the tag, and add the name to the list in `scripts/build-elements.ts`.

**Dynamic date options**

The payslip and propertytaxes calculators show a set of date (tax year) buttons. The plugin reads them from a WordPress option and passes them to the tag's `option-data` attribute:

| Calculator | WordPress option |
|---|---|
| payslip | `pw_calculator_payslip_options` |
| propertytaxes | `pw_calculator_propertytaxes_options` |

The option value is a JSON string. Each date option is a `[key, label]` pair: the key is sent to the calculator service and the label is shown on the button. The first pair is selected by default. Two formats are accepted:

- **Flat** (what the live sites currently use). One list that applies to every region:
  ```
  [["date-key1","Date Label 1"],["date-key2","Date Label 2"]]
  ```
- **Region-keyed**. A list per region, so each region shows only the changes that apply to it, with its own labels:
  ```
  {
  "england": [["date-key1","Date Label 1"],["date-key2","Date Label 2"]],
  "wales": [["date-key1","Date Label 1"],["date-key2","Date Label 2"]],
  "scotland": [["date-key3","Date Label 3"],["date-key2","Date Label 2"]]
  }
  ```

Region keys used by each calculator:
- payslip: `england` (England, Wales and Northern Ireland) and `scotland`
- propertytaxes: `england`, `wales` and `scotland`

A region missing from the region-keyed format shows no date buttons. If the option isn't set at all, the calculator uses its built-in default, which matches the live values below as of November 2026.

Date keys are `yyyy-mm` (or `yyyy` for older entries). They match the rate files in the calculator service (`resources/rates/` in the framework: `date-{key}.json`, `regiondate-{region}-{key}.json`). The service merges those files with the defaults, so a key with no matching file isn't an error; it just doesn't pick up that change. Only add keys whose rate files are final, and keep the list to the last few years.

**Updating the options with WP-CLI**

Commands use WP-CLI aliases: `@{sitealias}` for a single site, `@all` for every site in the cluster. Pass the value as the JSON string, in single quotes. A label containing a single quote needs shell escaping (`'\''`), or leave the apostrophe out of the label.

Check the current value first:
```
wp @{sitealias} option get pw_calculator_payslip_options
wp @{sitealias} option get pw_calculator_propertytaxes_options
```

Update a single site:
```
wp @{sitealias} option update pw_calculator_payslip_options '[["2026-04","2026/27 Tax Year Calculation"],["2025-04","2025/26 Tax Year Calculation"],["2024-04","2024/25 Tax Year Calculation"],["2024-01","2023/24 Tax Year Calculation (from Jan NI change)"],["2023-04","2023/24 Tax Year Calculation"]]'

wp @{sitealias} option update pw_calculator_propertytaxes_options '[["2025-04","From April 2025: England only"],["2024-11","From late 2024: England - 2024-10-31 / Wales - 2024-10-31 / Scotland - 2024-12-05"],["2022-09","From late 2022: England - 2022-09/ Wales 2022-10/ Scotland 2022-12"],["2021-10","From 1st October 2021"]]'
```

Update every site in the cluster by replacing `@{sitealias}` with `@all`, e.g.
```
wp @all option update pw_calculator_payslip_options '[["2026-04","2026/27 Tax Year Calculation"],["2025-04","2025/26 Tax Year Calculation"],["2024-04","2024/25 Tax Year Calculation"],["2024-01","2023/24 Tax Year Calculation (from Jan NI change)"],["2023-04","2023/24 Tax Year Calculation"]]'
```
It's worth updating one site and checking it before running `@all`.

The same command sets the region-keyed format. For example, property taxes with per-region dates:
```
wp @{sitealias} option update pw_calculator_propertytaxes_options '{"england":[["2025-04","From 1 April 2025"],["2024-11","From 31 October 2024"],["2022-09","From 23 September 2022"],["2021-10","From 1st October 2021"]],"wales":[["2024-11","From 31 October 2024"],["2022-09","From October 2022"],["2021-10","From 1st October 2021"]],"scotland":[["2024-11","From 5 December 2024"],["2022-09","From December 2022"],["2021-10","From 1st October 2021"]]}'
```

To check a value is valid JSON before setting it, `wp @{sitealias} option get pw_calculator_payslip_options | python3 -m json.tool` should print it without an error. Invalid JSON won't break the page; the calculator just shows no date buttons.

**Styling calculators**

The calculators are built as webcomponents this means that you need to target the shadow dom.

We currently define three parts to assist in styling 

- pwcalculator : targets the top level div for the calculator
- pwcalculator-button: targets the submit button (disabled while a calculation is running)
- pwcalculator-error: targets the panel shown in place of the results when a calculation fails

e.g the following will give a very ugly button colour combination.
```
        ::part(pwcalculator-button) {
            padding:0.5em;
            background-color: green;
            color: blue;
        }
```

For more info see
- https://developer.mozilla.org/en-US/docs/Web/API/Web_components/Using_shadow_DOM
- https://developer.mozilla.org/en-US/docs/Web/CSS/::part



**Checking the built elements**

`demo/index.html` loads the built bundles the same way Horizon does. Run `npm run build:elements` and `npm run dev`, then open `/demo/`. Add `?api=<service root>` to use a different backend, `?calc=payslip` to load a single calculator and `?format=iife` to load the IIFE files instead of UMD.

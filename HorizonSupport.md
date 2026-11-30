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

On the payslip and propertytaxes calculators we support specifying a list of date options as a data attribute on the tag.

This should be added as a JSON object keyed by region, where each value is an array of `[key, label]` pairs. The first pair for a region is the default selection.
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

To update this configuration it should be possible to use the wordpress cli (this example has england only)
```
 wp  @develop option  update   pw_calculator_payslip_options '{"england":[["2023-01","2023 Tax Year Calculation from Jan 23"],["2022-07", "2022/23 Tax Year Calculation (from July)"],["2022-04", "2022/23 Tax Year Calculation (April to July)"], ["2021", "2021/22 Tax Year Calculation"]]}'
```

We had an older format where region information wasn't taken into account.
```
[["date-key1"," Date Label 1"],["date-key2"," Date Label 2"]]
```
If this configuration is seen then we assume that the options should be applied to all nations and map it into the newer structure.


**Styling calculators**

The calculators are built as webcomponents this means that you need to target the shadow dom.

We currently define two parts to assist in styling 

- pwcalculator : targets the top level div for the calculator
- pwcalculator-button: targets the submit button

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

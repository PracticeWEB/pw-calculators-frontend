**Adding calculators to Horizon.**

We support building the calculators as web components.
A command to generate the code for all of these is provided.

```
yarn web_build_all
```

This will write a folder for each supported calculator to the elements folder. The format is 
```
{calculator}
  - favicon.ico
  - {calculator}.js
  - {calculator}.umd.cjs
  - {calculator}.umd.js
```
where {calculator} is the internal name for the calculator.
A developer should be able to sync the whole `elements/` folder with the `elements/ folder` in the `practiceweb-calculaters/elements/` folder


The important file  is the `umd.js` the other files come from the overall vite and rollup workflow. The umd format is a slightly smaller file size. The .js file is also usable but the umd.cjs isn't usable in the browser by default. 

On the Horizon side we assume that the component name and the name used in the Horizon shortcode. It will then load the javascript and render the component tag.

It is also possible to generate a single calculator but it's typically simplest to generate all together. Inspect the scripts in package.json if this is needed.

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



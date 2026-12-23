// The one place for our fueling numbers. Guides write {{name}} and loadGuides() fills it in; an unknown name stops the build.
// assets/planmaker.js and assets/firstweek.js run in the browser and in the shop, so they keep their own text: tests/fuel.test.mjs checks that it agrees.
// The first four rows are meant to equal the 100 Mile Coach app's Fuel tab from version 1.0.5 on (1.0.4 still shows older numbers).
// The app's code is not in this repo, so no test can compare them: change both together.
// Why these numbers: guides/where-our-fueling-numbers-come-from.md
export const FUEL = {
  carbs: "30 to 50 grams",              // an hour, for efforts past 6 hours: a starting range, not a limit
  sodium: "200 to 500 mg",              // an hour
  sodium_hot: "300 to 600 mg",          // an hour, hot days
  fluid_hot: "500 to 800 ml",           // an hour, hot days: a number for filling bottles, thirst decides
  fluid_hot_oz: "17 to 27 ounces",
  fluid: "450 to 750 ml",               // an hour, other days (ISSN 2019)
  fluid_oz: "15 to 25 ounces",
  carbs_trained: "90 grams",            // an hour: the usual top for a gut that has practised it
  calories: "150 to 400",               // an hour, all food together (ISSN 2019)
  calories_50mi: "200 to 400",          // an hour, races over 50 miles (ISSN 2019)
  calories_start: "200 to 300",         // an hour: the target in our plans
  protein: "5 to 10 grams",             // an hour (ISSN 2019)
};
export const fillFuel = (text, where = "text") => String(text).replace(/\{\{\s*([\w-]+)\s*\}\}/g, (all, k) => {
  if (!Object.hasOwn(FUEL, k)) throw new Error(`${where}: ${all} is not in fuel.mjs`);
  return FUEL[k];
});

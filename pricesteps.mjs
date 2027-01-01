// Race prices that go up on a day the race named itself (Dec 27 2026, job 1326). A guide wrote "$320 through December 31, 2026, then $330"; from that
// day on it says "$330", in the first build after midnight on the US west coast, without anybody editing the database.
// STEPS: from = the first day of the new price; races: slug -> lines [place, old, new]. Both prices were already in our text, from the race's own or
// its sign-up page. Where the next price is not known, the new line says that the old one ended and where to look. Never put a price here that the race did not name.
// Each line stands alone: it is used only while its old text is there exactly once, so the database wins as soon as somebody writes something newer.
// Blocks reach to Apr 30 (Dec 29 2026, job 1390), refund and deferral dates too; entry windows to Mar 31. Next round: run stepcheck.mjs, then add a block. A block can go once the database says the same (job 772 does that for January).
export const STEPS = [
  { from: "2027-01-01", races: {
    "bigfoot-200": [
      ["content.faq", "the fee is $1,795 ($1,895 after December 31)", "the fee is $1,895"],
      ["facts.entry", "fee $1,795, rising to $1,895 after December 31", "fee $1,895"],
    ],
    "bishop-high-sierra-100k": [
      ["content.faq", "The 100K is $250 through December 31, 2026, or $269.75 with taxes and fees. After that it is $280, or $301.70 in total.", "The 100K is $280, or $301.70 with taxes and fees."],
      ["content.intro", "The entry price goes up after December 31, 2026.", "The 100K entry is $280 plus fees."],
      ["content.meta_description", "$250 until December 31", "$280 entry"],
      ["content.pin_description", "crew spots and the December 31 price rise.", "crew spots and the entry price."],
      ["facts.entry", "The 100K is $250 ($269.75 with taxes and fees) through December 31, 2026, then $280 ($301.70).", "The 100K is $280 ($301.70 with taxes and fees)."],
      ["facts.registration.note", "The 100K is $250 plus fees through December 31, 2026, then $280.", "The 100K is $280 plus fees."],
    ],
    "burning-river-100": [
      ["content.faq", "The 100 Mile entry is $280 through Dec 31, 2026, then $300.", "The 100 Mile entry is $300."],
      ["facts.entry", "($280 listed for the 100 Mile), open now ($300 after Dec 31, 2026)", "($300 for the 100 Mile), open now"],
      ["facts.registration.note", "100 Mile $280 through Dec 31, 2026, then $300.", "100 Mile $300."],
    ],
    "collegiate-peaks-50": [
      ["content.faq", "$140 plus fees ($152.60 total) through December 31, 2026, then $155", "$155 plus fees"],
      ["content.faq", "The 25 miler is $110, then $125", "The 25 miler is $125"],
      ["facts.entry", "$140 plus fees through Dec 31, 2026, then $155", "$155 plus fees"],
      ["facts.entry", "the 25 miler $110, then $125", "the 25 miler $125"],
      ["facts.registration.note", "$140 plus fees until Dec 31, 2026, then $155", "$155 plus fees"],
      ["facts.registration.note", "(25 miler $110, then $125", "(25 miler $125"],
    ],
    "des-moines-marathon": [
      ["content.faq", "The 2027 Early Bird price for the marathon was $115 when checked on December 22, 2026, and it goes up after December 31, 2026.", "The 2027 Early Bird price of $115 for the marathon ended on December 31, 2026; the price now is on RunSignup."],
      ["facts.entry", "The 2027 'Early Bird' registration is open, with the marathon at $115 when checked on December 22, 2026. That price runs through December 31, 2026.", "The 2027 Early Bird price of $115 for the marathon ended on December 31, 2026; the price now is on RunSignup."],
      ["facts.registration.note", "2027 Early Bird registration open on RunSignup.", "2027 registration open on RunSignup. The Early Bird price ended on December 31, 2026."],
    ],
    "guthrie-wineglass-marathon": [
      ["content.faq", "It was $148.57, including a $10.57 signup fee, when checked on December 22, 2026. That price runs through December 31, 2026, then goes up.", "The first price, $148.57 with a $10.57 signup fee, ended on December 31, 2026. The price now is on RunSignup."],
      ["facts.entry", "The marathon was $148.57 with the signup fee when checked on December 22, 2026, and the price rises after December 31, 2026.", "The first price of the marathon, $148.57 with the signup fee, ended on December 31, 2026; the price now is on RunSignup."],
    ],
    "indiana-trail-100": [
      ["content.faq", "The 50 starts at $130 and the 150 at $350", "The 50 started at $130 and the 150 at $350"],
      ["facts.entry", "The 50 starts at $130 and the 150 at $350", "The 50 started at $130 and the 150 at $350"],
      ["content.faq", "The 100 is $225 until December 31, 2026, $250 from January 1, $275 from August 1", "The 100 is $250 through July 31, $275 from August 1"],
      ["facts.entry", "The 100 costs $225 until December 31, 2026, $250 from January 1, $275 from August 1", "The 100 costs $250 through July 31, $275 from August 1"],
      ["facts.registration.note", "The 100 Mile is $225 plus fees through December 31, 2026, then $250.", "The 100 Mile is $250 plus fees through July 31, 2027."],
    ],
    "kettle-moraine-100": [
      ["content.faq", "at $345 ($391.13 with taxes and fees) through December 31, then $375 ($424.84).", "at $375 ($424.84 with taxes and fees)."],
      ["facts.entry", "at $345 ($391.13 with taxes and fees) through December 31, then $375 ($424.84).", "at $375 ($424.84 with taxes and fees)."],
    ],
    "lake-martin-50": [
      ["content.faq", "The 50 Mile costs $150 and rises to $175 after December 31, 2026. The 50K costs $120 and rises to $140 after the same date.", "The 50 Mile costs $175 plus fees. The 50K costs $140 plus fees."],
      ["facts.entry", "50 Mile $150 ($179.22 with fees), rising to $175 ($208.51 with fees) after December 31, 2026; 50K $120 ($144.08 with fees), rising to $140 ($167.51 with fees).", "50 Mile $175 ($208.51 with fees); 50K $140 ($167.51 with fees)."],
      ["facts.registration.note", "prices rise after Dec 31, 2026;", "50 Mile $175 and 50K $140, plus fees;"],
    ],
    "lake-sonoma-50": [
      ["content.faq", "Cancel on or before December 31 for a 50% refund; you can move down in distance until April 1.", "The 50% refund for cancelling ended on December 31, 2026; you can still move down in distance until April 1."],
    ],
    "loopy-looper-100-mile": [
      ["content.faq", "The RunSignUp page lists a price rise after December 31, 2026.", "The RunSignUp page named December 31, 2026 for its first price rise, so check the price there before you pay."],
      ["facts.entry", "The sign-up page lists a price rise after December 31, 2026.", "The sign-up page named December 31, 2026 for its first price rise, so check the price there before you pay."],
      ["facts.registration.note", "The sign-up page itself says the price goes up after Dec 31, 2026.", "The sign-up page named Dec 31, 2026 for its first price rise, so check the price there."],
    ],
    "missoula-marathon": [
      ["content.faq", "The fee is $125 through December 31, 2026, then $135 from January 1, $145 from February 18", "The fee is $135 through February 17, 2027, $145 from February 18"],
      ["facts.entry", "The fee is $125 through Dec 31, 2026, then $135 (Jan 1 to Feb 17), $145", "The fee is $135 (through Feb 17), $145"],
      ["facts.registration.note", "$125 through Dec 31, 2026, $135 from Jan 1, $145 from Feb 18", "$135 through Feb 17, 2027, $145 from Feb 18"],
      ["facts.date_note", "Fees rise on Jan 1, Feb 18, Apr 1 and May 20, 2027.", "Fees rise on Feb 18, Apr 1 and May 20, 2027."],
    ],
    "never-summer-100k": [
      ["content.faq", "The 100K is $235 plus fee through December 31, 2026, $245 from January 1 to March 31, 2027,", "The 100K is $245 plus fee through March 31, 2027,"],
      ["facts.registration.note", "$235 + fee through Dec 31, $245 Jan 1 to Mar 31,", "$245 + fee through Mar 31,"],
      ["content.race_day", "The 100K price goes up on January 1 and April 1,", "The 100K price goes up on April 1,"],
    ],
    "ouray-100": [
      ["content.faq", "Entry is $500 ($536 with taxes and fees) through December 31, 2026, then $525 ($562.62 with taxes and fees).", "Entry is $525 ($562.62 with taxes and fees)."],
      ["facts.entry", "The fee is $500 plus fees through December 31, 2026, then $525.", "The fee is $525 plus fees."],
      ["facts.registration.note", "$500 plus fees through Dec 31, 2026, then $525.", "$525 plus fees."],
    ],
    "outlaw-100": [
      ["content.faq", "$320 through December 31, 2026, or $374.97 with taxes and fees. After that it is $330, or $386.58 with taxes and fees.", "$330, or $386.58 with taxes and fees."],
      ["facts.entry", "The 100 Mile is $320 ($374.97 with taxes and fees) through December 31, 2026, then $330 ($386.58).", "The 100 Mile is $330 ($386.58 with taxes and fees)."],
      ["facts.registration.note", "$320 plus fees through December 31, 2026, then $330.", "$330 plus fees."],
    ],
    "pistol-ultra-100": [
      ["content.faq", "$309.40 with fees through December 31, 2026. After that it is $325.30.", "$325.30 with fees."],
      ["facts.entry", "The 100 Mile is $309.40 with fees through December 31, 2026, then $325.30.", "The 100 Mile is $325.30 with fees."],
      ["facts.registration.note", "$309.40 with fees through December 31, 2026, then $325.30.", "$325.30 with fees."],
    ],
    "potawatomi-trail-100": [
      ["content.faq", "$300 through December 31, 2026, or $323.00 with taxes and fees. After that it is $325, or $349.62 with taxes and fees.", "$325, or $349.62 with taxes and fees."],
      ["facts.entry", "The 100 Mile is $300 ($323.00 with taxes and fees) through December 31, 2026, then $325 ($349.62).", "The 100 Mile is $325 ($349.62 with taxes and fees)."],
      ["facts.registration.note", "$300 plus fees through December 31, 2026, then $325.", "$325 plus fees."],
    ],
    "quad-cities-marathon": [
      ["content.faq", "the marathon is $92.93 through December 31, 2026, $98.28 from January 1 to April 14,", "the marathon is $98.28 through April 14, 2027,"],
      ["facts.entry", "The marathon costs $92.93 with fees through Dec 31, 2026, $98.28 from Jan 1, $103.63 from Apr 15", "The marathon costs $98.28 with fees through Apr 14, 2027, $103.63 from Apr 15"],
      ["facts.date_note", "Registration is open at $92.93 for Nov 1 – Dec 31, with fees rising in stages to Sep 25.", "Registration is open, with fees rising in stages to Sep 25."],
      ["facts.registration.note", "$92.93 through Dec 31, 2026, $98.28 from Jan 1, $103.63 from Apr 15", "$98.28 through Apr 14, 2027, $103.63 from Apr 15"],
    ],
    "quad-rock-50": [
      ["content.faq", "The 50 mile fee is $170 + $11.20 fee from Dec 15 to Dec 31, $180 + $11.80 fee from Jan 1 to Mar 31,", "The 50 mile fee is $180 + $11.80 fee through Mar 31,"],
      ["facts.date_note", "The 50 mile fee is $170 + $11.20 fee from Dec 15 to Dec 31, $180 + $11.80 fee from Jan 1 to Mar 31,", "The 50 mile fee is $180 + $11.80 fee through Mar 31,"],
      ["facts.registration.note", "$170 plus fee through December 31, 2026, then $180, and $190 from April 1.", "$180 plus fee through March 31, 2027, and $190 from April 1."],
    ],
    "run-rabbit-run-100": [
      ["content.faq", "Fees before registration costs are $425 for Tortoises and $575 for Hares before Jan 1, 2027, then $475 and $625 before July 1, then $525 and $675.", "Fees before registration costs are $475 for Tortoises and $625 for Hares before July 1, 2027, then $525 and $675."],
      ["facts.entry", "Fees before registration costs are $425 for Tortoises and $575 for Hares before Jan 1, 2027, then $475 and $625 before July 1, then $525 and $675.", "Fees before registration costs are $475 for Tortoises and $625 for Hares before July 1, 2027, then $525 and $675."],
    ],
    "running-with-the-devil": [
      ["content.faq", "The 50K is $130 (about $142 with fees) through December 31, 2026, then $140 through April 14,", "The 50K is $140 plus fees through April 14,"],
      ["facts.entry", "The 50K is $130 (about $142 with fees) through December 31, 2026, then $140 through April 14,", "The 50K is $140 plus fees through April 14,"],
      ["facts.registration.note", "50K $130 through Dec 31, 2026, then $140.", "50K $140 plus fees through April 14, 2027."],
    ],
    "smith-rock-classic-50": [
      ["content.faq", "$155 through December 31, 2026 ($168.57 with taxes and fees). It is $170 from January 1 through March 31 ($184.55 with fees), and $185 plus fees after that.", "$170 through March 31 ($184.55 with taxes and fees), and $185 plus fees after that."],
      ["content.intro", "the price rises after December 31 and again after March 31", "the price rises after March 31"],
      ["facts.entry", "The 50 Mile is $155 ($168.57 with taxes and fees) through December 31, 2026. It is $170 ($184.55) from January 1 through March 31, then $185 plus fees.", "The 50 Mile is $170 ($184.55 with taxes and fees) through March 31, then $185 plus fees."],
      ["facts.registration.note", "$155 plus fees through December 31, 2026, $170 through March 31, then $185.", "$170 plus fees through March 31, 2027, then $185."],
    ],
    "steamboat-marathon": [
      ["facts.registration.note", "$130 through Dec 31, 2026, $145 from Jan 1, $155 from Apr 1", "$145 through Mar 31, 2027, $155 from Apr 1"],
    ],
    "tillamook-burn-50": [
      ["content.faq", "$205 through December 31, 2026, or $221.82 with taxes and fees. After that it is $220, or $237.80 in full.", "$220, or $237.80 with taxes and fees."],
      ["content.intro", "Entry is open until May 10, and the price goes up after December 31.", "Entry is open until May 10, 2027."],
      ["facts.entry", "The 50 Miler is $205 ($221.82 with taxes and fees) through December 31, 2026, then $220 ($237.80).", "The 50 Miler is $220 ($237.80 with taxes and fees)."],
      ["facts.registration.note", "$205 plus fees through December 31, 2026, then $220.", "$220 plus fees."],
    ],
    "tunnel-hill-100": [
      ["content.faq", "The listed price for the 100 Miler is $325, rising to $335 after December 31.", "The listed price for the 100 Miler is $335."],
      ["facts.entry", "100 Miler $325 ($335 after December 31), 100 km $215 (then $230), 50 Miler $160 (then $170), Marathon $130 (then $140), USATF", "100 Miler $335, 100 km $230, 50 Miler $170, Marathon $140, USATF"],
      ["facts.registration.note", "100 Miler $325, $335 after Dec 31.", "100 Miler $335 plus fees."],
    ],
    "worlds-end-100k": [
      ["content.faq", "Entrants get 100% back, less fees, through December 31, then 50% through April 2 and 25% through May 21.", "Entrants get 50% back, less fees, through April 2 and 25% through May 21."],
    ],
  } },
  { from: "2027-01-02", races: {
    "hellbender-100": [
      ["content.faq", "You can get 75% back until January 1, 2027, then 50% until March 15, 2027.", "You can get 50% back until March 15, 2027."],
    ],
  } },
  { from: "2027-01-03", races: {
    "deadwood-mickelson-trail-marathon": [
      ["content.faq", "the marathon is $109.54 until January 2, 2027, $125.65 from then until March 15, and $136.39", "the marathon is $125.65 until March 15, 2027, and $136.39"],
      ["facts.entry", "the marathon is $109.54 until January 2, 2027, $125.65 until March 15 and $136.39", "the marathon is $125.65 until March 15, 2027, and $136.39"],
      ["facts.registration.note", "$109.54 until Jan 2, 2027, $125.65 until Mar 15, then $136.39.", "$125.65 until Mar 15, 2027, then $136.39."],
    ],
    "pinhoti-100": [
      ["content.faq", "The 2027 entry fee is $350 through January 2, 2027, and $380 after that, plus UltraSignup taxes and fees.", "The 2027 entry fee is $380 plus UltraSignup taxes and fees."],
      ["facts.entry", "2027 entry is $350 through Jan 2, 2027, then $380 (plus UltraSignup taxes and fees).", "2027 entry is $380 (plus UltraSignup taxes and fees)."],
      ["facts.registration.note", "$350 through Jan 2, 2027, then $380.", "$380 plus fees."],
    ],
    "salt-flats-100": [
      ["content.faq", "The 100 miler is $260 plus fees ($298.81 total) until January 2, 2027, then $300.", "The 100 miler is $300 plus fees."],
      ["content.intro", "The 100 miler is $260 plus fees until January 2, 2027, then $300, and registration", "The 100 miler is $300 plus fees, and registration"],
      ["facts.entry", "100 miler: $260 base through Jan 2, 2027, then $300 (plus fees).", "100 miler: $300 (plus fees)."],
      ["facts.registration.note", "The 100 miler is $260 plus fees until Jan 2, 2027, then $300.", "The 100 miler is $300 plus fees."],
    ],
  } },
  { from: "2027-01-04", races: {
    "american-river-50": [
      ["content.faq", "is $339.01 from Oct 1 to Jan 3 and $349.71 from Jan 4 to Mar 29.", "is $349.71 through Mar 29, 2027."],
      ["facts.entry", "is $339.01 from Oct 1 to Jan 3, then $349.71 from Jan 4 to Mar 29.", "is $349.71 through Mar 29, 2027."],
      ["facts.registration.note", "With fees, $339.01 through Jan 3, then $349.71 from Jan 4, 2027.", "With fees, $349.71 through Mar 29, 2027."],
    ],
    "hennepin-hundred": [
      ["content.faq", "The 2027 100-mile entry is $325 before Jan 4, 2027, then $355, plus UltraSignup taxes and fees.", "The 2027 100-mile entry is $355 plus UltraSignup taxes and fees."],
      ["facts.entry", "2027 100 mile entry is $325 before Jan 4, 2027, then $355 (plus UltraSignup taxes and fees).", "2027 100 mile entry is $355 (plus UltraSignup taxes and fees)."],
      ["facts.registration.note", "100M $325 plus fees before Jan 4, 2027, then $355.", "100M $355 plus fees."],
    ],
  } },
  { from: "2027-01-06", races: {
    "rocky-raccoon-100": [
      ["content.faq", "Entry is $309 plus processing fees until January 5, 2027 at 11:59 PM CST, after which the price rises.", "The $309 entry price ended on January 5, 2027; the price now is on RunSignup."],
      ["content.faq", "Entry is $309 plus processing fees on RunSignup until January 5, 2027 at 11:59 PM CST, after which the price rises.", "The $309 price ended on January 5, 2027. RunSignup shows the price now."],
      ["facts.entry", "The listed price is $309 plus processing fees until January 5, 2027 at 11:59 PM CST, after which it rises.", "The $309 price ended on January 5, 2027; the price now is on RunSignup."],
    ],
  } },
  // The race's own page ends the $260 before January 1, RunReg on January 6: from the 7th on both say $280. The note is the one of corrections.mjs.
  { from: "2027-01-07", races: {
    "mohican-100": [
      ["content.faq", "The 100-mile fee is $260 until early January 2027, then $280, then $310 after May 10. The race site gives the $260 price until January 1, while RunReg lists the rise on January 6, so check the price on RunReg before you pay.", "The 100-mile fee is $280, then $310 after May 10."],
      ["facts.entry", "$260 until early January 2027, then $280 (ombc.net says before Jan 1; RunReg lists the rise on Jan 6), then $310 after May 10.", "$280, then $310 after May 10."],
      ["facts.registration.note", "The race page has the 100-mile at $260 before January 1, 2027, then $280, and $310 after May 10.", "The race page has the 100-mile at $280, and $310 after May 10."],
    ],
  } },
  { from: "2027-01-10", races: {
    "keys-100": [
      ["content.faq", "The solo 100-mile entry is $355 plus an $18.75 sign-up fee through January 9, 2027, then $395 plus the fee.", "The solo 100-mile entry is $395 plus a sign-up fee."],
      ["content.meta_description", "$355 until January 9, required crew", "$395 entry, required crew"],
      ["facts.entry", "The 100-mile solo race is $355 plus an $18.75 sign-up fee until January 9, 2027 at 11:59 PM EST, then $395 plus the fee.", "The 100-mile solo race is $395 plus a sign-up fee."],
      ["facts.registration.note", "$355 plus an $18.75 fee through January 9, 2027, then $395.", "$395 plus a fee."],
    ],
    "lean-horse-100": [
      ["content.faq", "The 100 Mile is $375 until January 9, 2027, $400 from January 10 and $425 from July 1.", "The 100 Mile is $400 through June 30, 2027, and $425 from July 1."],
      ["facts.entry", "The 100 Mile is $375 until January 9, 2027, $400 from January 10 and $425 from July 1.", "The 100 Mile is $400 through June 30, 2027, and $425 from July 1."],
      ["facts.registration.note", "$375 through Jan 9, 2027, $400 from Jan 10 and $425 from July 1.", "$400 through June 30, 2027, and $425 from July 1."],
    ],
  } },
  { from: "2027-01-11", races: {
    "sean-obrien-100k": [
      ["content.intro", "Every distance is sold out on UltraSignup, with a free waitlist, and registration closes January 10, 2027.", "Every distance sold out on UltraSignup, and registration closed on January 10, 2027."],
      ["facts.entry", "Every distance is sold out with a free waitlist, and registration closes January 10, 2027 at 6:00 PM.", "Every distance sold out, and registration closed on January 10, 2027."],
      ["facts.date_note", "Registration is sold out with a free waitlist and is listed as closing January 10, 2027.", "Every distance sold out, and registration closed on January 10, 2027."],
      ["facts.registration.note", "Every distance is sold out with a free waitlist; registration closes Jan 10, 2027.", "Every distance sold out; registration closed on January 10, 2027."],
    ],
    "way-too-cool-50k": [
      ["content.faq", "The 50K entry is $215.97 through January 10, 2027, and $226.67 from January 11 to March 1, 2027.", "The 50K entry is $226.67 through March 1, 2027."],
      ["content.faq", "The 10 Miler is $98.28 through January 10 and $114.33 from January 11 to March 1.", "The 10 Miler is $114.33 through March 1."],
      ["facts.entry", "50K entry is $215.97 through Jan 10, 2027, then $226.67 from Jan 11 to Mar 1 (10 Miler $98.28, then $114.33).", "50K entry is $226.67 through Mar 1, 2027 (10 Miler $114.33)."],
      ["facts.registration.note", "50K $215.97 through Jan 10, 2027.", "50K $226.67."],
    ],
  } },
  { from: "2027-01-15", races: {
    "mogollon-monster-100": [
      ["content.faq", "RaceGoat lists the 2027 early price as $395, rising to $425 on Jan 15, 2027.", "RaceGoat lists the 2027 price as $425 since the early price ended."],
      ["facts.entry", "RaceGoat lists the 2027 early price as $395, rising to $425 on Jan 15, 2027.", "RaceGoat lists the 2027 price as $425 since the early price ended."],
      ["facts.registration.note", "RaceGoat lists $395 plus fees, and $425 from Jan 15, 2027.", "RaceGoat lists $425 plus fees."],
    ],
  } },
  { from: "2027-01-18", races: {
    "loopy-looper-100-mile": [
      ["content.faq", "at $225 through January 17, 2027, $250 through March 31,", "at $250 through March 31, 2027,"],
      ["facts.entry", "at $225 through January 17, 2027, $250 through March 31,", "at $250 through March 31, 2027,"],
      ["facts.registration.note", "at $225 through January 17, 2027, $250 through March 31,", "at $250 through March 31, 2027,"],
    ],
  } },
  { from: "2027-01-23", races: {
    "mount-hood-50": [
      ["content.faq", "Fees are $165 (Jan 9 to 22), $180 (Jan 23 to Mar 19) and $190 (Mar 20 to Jul 3).", "Fees are $180 (through Mar 19) and $190 (Mar 20 to Jul 3)."],
      ["facts.entry", "Fees for 2027 are $165 (Jan 9–22), $180 (Jan 23–Mar 19) and $190 (Mar 20–Jul 3).", "Fees for 2027 are $180 (through Mar 19) and $190 (Mar 20–Jul 3)."],
      ["facts.registration.note", "$165 Jan 9-22, $180 to Mar 19, then $190.", "$180 to Mar 19, then $190."],
    ],
  } },
  { from: "2027-02-01", races: {
    "cruel-jewel-100": [
      ["content.faq", "Registration is $405 on UltraSignup, or $434.82 with fees. The price rises to $425 after January 31, 2027.", "Registration is $425 plus fees on UltraSignup."],
      ["facts.entry", "$405 ($434.82 with fees), rising to $425 after January 31, 2027, with", "$425 plus fees, with"],
      ["facts.registration.note", "price rises after Jan 31, 2027.", "$425 plus fees."],
    ],
    "lake-sonoma-50": [
      ["content.faq", "The 100K fee is $280 through January 31, 2027, and $300 from February 1 through April 9, 2027.", "The 100K fee is $300 through April 9, 2027."],
      ["facts.entry", "100K fee is $280 through January 31, 2027 and $300 from February 1 through April 9, 2027,", "100K fee is $300 through April 9, 2027,"],
      ["facts.registration.note", "100K price rises Feb 1, 2027.", "100K $300 plus fees through April 9, 2027."],
    ],
    "midstate-massive-ultra-trail-100-mile": [
      ["content.faq", "The 100M costs $350 through January 31, 2027, then $385.", "The 100M costs $385."],
      ["content.meta_description", "$350 until January 31", "$385 entry"],
      ["facts.entry", "The 100M is $350 (about $376 with fees) through January 31, 2027, then $385;", "The 100M is $385 plus fees;"],
      ["facts.registration.note", "100M $350 through Jan 31, 2027, then $385.", "100M $385 plus fees."],
    ],
    "miwok-100k-trail-race": [
      ["content.faq", "Runners who drop before February 1, 2027 get a $124 (40%) refund.", "The 40% refund for dropping out ended on January 31, 2027."],
    ],
    "quad-rock-50": [
      ["content.faq", "Withdraw by January 31 for 100% transfer credit, by March 31 for 75%, or by May 4 for 50%.", "Withdraw by March 31 for 75% transfer credit, or by May 4 for 50%."],
    ],
    "ute-100": [
      ["content.faq", "$425 through January 31, 2027, or $484.86 with taxes and fees. From February 1 it is $450, or $513.18 in full.", "$450, or $513.18 with taxes and fees."],
      ["content.intro", "Entry is open, and the price goes up after January 31.", "Entry is open."],
      ["content.meta_description", "crew access and the January 31 price rise.", "crew access and the entry price."],
      ["facts.entry", "The 100 Miler is $425 ($484.86 with taxes and fees) through January 31, 2027, then $450 ($513.18).", "The 100 Miler is $450 ($513.18 with taxes and fees)."],
      ["facts.registration.note", "$425 plus fees through January 31, 2027, then $450.", "$450 plus fees."],
    ],
    "zion-100": [
      ["content.faq", "Registration is $425 until January 31, 2027, $455 until April 5, and $485 race week,", "Registration is $455 until April 5, 2027, and $485 race week,"],
      ["facts.entry", "100 Mile $425 until Jan 31, 2027, then $455 until Apr 5, and $485 race week", "100 Mile $455 until Apr 5, 2027, and $485 race week"],
      ["facts.registration.note", "100 Mile $425 until Jan 31, 2027.", "100 Mile $455 until Apr 5, 2027."],
    ],
  } },
  { from: "2027-02-08", races: {
    "quicksilver-100k": [
      ["content.faq", "Cancel before February 8, 2027 and 50% of your fee rolls over to the next race. After that there are no refunds or credits.", "There are no refunds or credits any more: rolling over 50% of the fee ended on February 7, 2027."],
    ],
  } },
  { from: "2027-02-15", races: {
    "highball-to-thurmond-ultra-and-relay": [
      ["content.faq", "The price increases after February 14, 2027 at 11:59 pm EST, and registration closes", "The price was due to go up after February 14, 2027, so check it there before you pay. Registration closes"],
      ["facts.date_note", "Registration price increases after February 14, 2027 at 11:59 pm EST, and registration closes", "The price was due to go up after February 14, 2027. Registration closes"],
      ["facts.entry", "Open registration on RunSignUp, with price increases after February 14, 2027 and registration closing", "Open registration on RunSignUp. The price was due to go up after February 14, 2027, so check it there. Registration closes"],
      ["facts.registration.note", "price rises after Feb 14, 2027;", "the price was due to go up after Feb 14, 2027;"],
    ],
    "tillamook-burn-50": [
      ["content.faq", "If you withdraw at least 90 days ahead (February 14), you get 75% credit for a future race by the same organizer. It is 50% at 45 days (March 31) and 25% at 21 days (April 24).", "If you withdraw at least 45 days ahead (March 31), you get 50% credit for a future race by the same organizer. It is 25% at 21 days (April 24)."],
    ],
  } },
  { from: "2027-02-18", races: {
    "missoula-marathon": [
      ["content.faq", "The fee is $135 through February 17, 2027, $145 from February 18, $150", "The fee is $145 through March 31, 2027, $150"],
      ["facts.date_note", "Fees rise on Feb 18, Apr 1 and May 20, 2027.", "Fees rise on Apr 1 and May 20, 2027."],
      ["facts.entry", "The fee is $135 (through Feb 17), $145 (Feb 18 to Mar 31),", "The fee is $145 (through Mar 31),"],
      ["facts.registration.note", "$135 through Feb 17, 2027, $145 from Feb 18, $150", "$145 through Mar 31, 2027, $150"],
    ],
  } },
  { from: "2027-02-21", races: {
    "chuckanut-50k": [
      ["content.faq", "A $140 refund is available if you notify the race director by February 20, 2027.", "The $140 refund for telling the race director ended on February 20, 2027."],
      ["facts.entry", "Refund of $140 if you notify the race director by Feb 20, 2027; no transfers", "The $140 refund ended on Feb 20, 2027; no transfers"],
    ],
  } },
  { from: "2027-02-23", races: {
    "ice-age-trail-50": [
      ["content.faq", "Deferrals are possible until February 22, 2027.", "Deferrals ended on February 22, 2027."],
      ["facts.entry", "with a deferral option until February 22, 2027.", "and the deferral option ended on February 22, 2027."],
    ],
  } },
  { from: "2027-03-01", races: {
    "bishop-high-sierra-100k": [
      ["content.faq", "Before March 1, 2027 you get your fee back less $10. From March 1 to April 1 it is 75%, less UltraSignup's fees, if there is a waitlist and 50% if there is not.", "Until April 1, 2027 you get 75% back, less UltraSignup's fees, if there is a waitlist and 50% if there is not."],
      ["facts.entry", "Before March 1, 2027 you can get a refund less $10. During March you get", "During March 2027 you get"],
    ],
  } },
  { from: "2027-03-02", races: {
    "massanutten-mountain-trails-100-mile-run-mmt-100": [
      ["content.faq", "Withdraw by March 1, 2027 for a refund minus $25, or by April 16, 2027 for a refund minus $100 if there is a waitlist.", "Withdraw by April 16, 2027 for a refund minus $100 if there is a waitlist."],
      ["facts.entry", "Refunds are minus $25 through Mar 1, 2027 and minus $100 through Apr 16, 2027 if a waitlist exists.", "Refunds are minus $100 through Apr 16, 2027 if a waitlist exists."],
    ],
  } },
  { from: "2027-03-15", races: {
    "cruel-jewel-100": [
      ["content.faq", "Full refund (minus UltraSignup fees) 91 or more days out, 75% from February 13 to March 14, 2027, 50% until April 13, and nothing from April 14 on.", "50% until April 13, 2027, and nothing from April 14 on."],
    ],
    "san-diego-100": [
      ["content.faq", "If you withdraw before March 15, 2027 you get 50% back.", "The 50% refund for withdrawing ended on March 14, 2027."],
    ],
  } },
  { from: "2027-03-16", races: {
    "deadwood-mickelson-trail-marathon": [
      ["content.faq", "the marathon is $125.65 until March 15, 2027, and $136.39 until registration closes", "the marathon is $136.39 until registration closes"],
      ["facts.entry", "the marathon is $125.65 until March 15, 2027, and $136.39 until it closes June 2.", "the marathon is $136.39 until it closes June 2."],
      ["facts.registration.note", "$125.65 until Mar 15, 2027, then $136.39.", "the marathon is $136.39."],
    ],
    "hellbender-100": [
      ["content.faq", "You can get 50% back until March 15, 2027.", "The last refund, 50%, ended on March 15, 2027."],
    ],
  } },
  { from: "2027-03-20", races: {
    "mount-hood-50": [
      ["content.faq", "Fees are $180 (through Mar 19) and $190 (Mar 20 to Jul 3).", "The fee is $190 through Jul 3, 2027."],
      ["facts.entry", "Fees for 2027 are $180 (through Mar 19) and $190 (Mar 20–Jul 3).", "The 2027 fee is $190 through Jul 3."],
      ["facts.registration.note", "$180 to Mar 19, then $190.", "$190 through Jul 3."],
    ],
  } },
  { from: "2027-03-21", races: {
    "bull-run-run-50": [
      ["content.faq", "Yes, if you withdraw by March 20, 2027. You get the entry fee less $15. You cannot", "Not any more. Refunds of the entry fee, less $15, ended on March 20, 2027. You cannot"],
      ["facts.entry", "Withdraw by March 20, 2027 and you get it back less $15.", "Refunds ended on March 20, 2027."],
    ],
  } },
  { from: "2027-03-25", races: {
    "canyons-100": [
      ["content.faq", "with no waitlist, and you can defer once to the next year until Mar 24, 2027.", "with no waitlist. Deferring to the next year ended on Mar 24, 2027."],
      ["facts.entry", "non-transferable, with one deferral to the next year allowed until Mar 24, 2027.", "non-transferable, and deferring to the next year ended on Mar 24, 2027."],
    ],
  } },
  { from: "2027-03-31", races: {
    "brink-100": [
      ["content.faq", "On UltraSignup, the Brink 100 entry is $420 plus fees, for a total of $450.80, through March 30, 2027, then $500.", "UltraSignup listed the Brink 100 at $420 plus fees up to March 30, 2027, and $500 from then on. The race's own page kept $420 up to June 1, so check the price before you pay."],
      ["facts.date_note", "Price deadline differs: the official page says $420 before June 1, 2027, UltraSignup says through Mar 30, 2027; then $500.", "The two pages differ on the price: UltraSignup listed $500 from Mar 31, 2027, the official page $420 before June 1."],
      ["facts.entry", "UltraSignup: $420 plus fees ($450.80 total) through Mar 30, 2027, then $500.", "UltraSignup listed $500 plus fees from Mar 31, 2027; the official page says $420 before June 1, so check the price before you pay."],
      ["facts.registration.note", "$420 then $500 (deadline differs: official page June 1, UltraSignup Mar 30, 2027).", "$500 on UltraSignup from Mar 31, 2027 (the official page says $420 before June 1)."],
    ],
    "siskiyou-out-back-100k": [
      ["content.faq", "$200 through March 30, 2027, or $216.50 with taxes and fees. After that it is $250, or $269.75 in full.", "$250, or $269.75 with taxes and fees."],
      ["content.intro", "Entry is open for 200 runners, and the price goes up after March 30.", "Entry is open for 200 runners."],
      ["content.meta_description", "drop bags and the March 30 price rise.", "drop bags and the entry price."],
      ["facts.entry", "The 100K is $200 ($216.50 with taxes and fees) through March 30, 2027, then $250 ($269.75).", "The 100K is $250 ($269.75 with taxes and fees)."],
      ["facts.registration.note", "$200 plus fees through March 30, 2027, then $250.", "$250 plus fees."],
    ],
  } },
  { from: "2027-04-01", races: {
    "angeles-crest-100-mile-endurance-run-ac100": [
      ["content.faq", "The new 100K has open registration at $275 until March 31, then $325.", "The new 100K has open registration at $325."],
      ["facts.entry", "The new 100K has open registration ($275 until Mar 31, then $325).", "The new 100K has open registration ($325)."],
    ],
    "loopy-looper-100-mile": [
      ["content.faq", "at $250 through March 31, 2027, $275 through May 31 and", "at $275 through May 31, 2027, and"],
      ["facts.entry", "at $250 through March 31, 2027, $275 through May 31 and", "at $275 through May 31, 2027, and"],
      ["facts.registration.note", "at $250 through March 31, 2027, $275 through May 31 and", "at $275 through May 31, 2027, and"],
    ],
    "missoula-marathon": [
      ["content.faq", "The fee is $145 through March 31, 2027, $150 from April 1 and $155", "The fee is $150 through May 19, 2027, and $155"],
      ["facts.date_note", "Fees rise on Apr 1 and May 20, 2027.", "Fees rise on May 20, 2027."],
      ["facts.entry", "The fee is $145 (through Mar 31), $150 (Apr 1 to May 19) and", "The fee is $150 (through May 19) and"],
      ["facts.registration.note", "$145 through Mar 31, 2027, $150 from Apr 1 and $155", "$150 through May 19, 2027, and $155"],
    ],
    "never-summer-100k": [
      ["content.faq", "The 100K is $245 plus fee through March 31, 2027, and $255 from April 1 to July 26, 2027.", "The 100K is $255 plus fee through July 26, 2027."],
      ["content.race_day", "The 100K price goes up on April 1, and the 100K is capped", "The 100K is capped"],
      ["facts.registration.note", "$245 + fee through Mar 31, $255 Apr 1 to Jul 26.", "$255 + fee through Jul 26."],
    ],
    "pikes-peak-ascent": [
      ["content.faq", "The fee is $175 from March 1, $195 from April 1 and $225 from July 1.", "The fee is $195 through June 30, 2027, and $225 from July 1."],
      ["facts.entry", "The fee is $175 from March 1, then $195 from April 1 and $225 from July 1.", "The fee is $195 through June 30, 2027, and $225 from July 1."],
    ],
    "pikes-peak-marathon": [
      ["content.faq", "The 2027 marathon fee is $200 from March 1, $225 from April 1 and $250 from July 1.", "The 2027 marathon fee is $225 through June 30 and $250 from July 1."],
      ["facts.entry", "the 2027 marathon fee is $200 from March 1, $225 from April 1 and $250 from July 1.", "the 2027 marathon fee is $225 through June 30 and $250 from July 1."],
    ],
    "quad-rock-50": [
      ["content.faq", "The 50 mile fee is $180 + $11.80 fee through Mar 31, and $190 + $12.40 fee from Apr 1 to May 4.", "The 50 mile fee is $190 + $12.40 fee through May 4."],
      ["content.faq", "Withdraw by March 31 for 75% transfer credit, or by May 4 for 50%.", "Withdraw by May 4 for 50% transfer credit."],
      ["facts.date_note", "The 50 mile fee is $180 + $11.80 fee through Mar 31, and $190 + $12.40 fee from Apr 1 to May 4.", "The 50 mile fee is $190 + $12.40 fee through May 4."],
      ["facts.registration.note", "$180 plus fee through March 31, 2027, and $190 from April 1.", "$190 plus fee."],
    ],
    "quicksilver-100k": [
      ["content.faq", "The 100K is $250 plus fees ($269.75 total) through March 31, 2027, then $275 ($296.37 total). The 50K is $150, then $160.", "The 100K is $275 plus fees ($296.37 total). The 50K is $160."],
      ["facts.entry", "100K: $250 plus fees through Mar 31, 2027, then $275.", "100K: $275 plus fees."],
      ["facts.registration.note", "100K is $250 plus fees through Mar 31, 2027, then $275 (50K $150, then $160).", "100K is $275 plus fees (50K $160)."],
    ],
    "silverheels-100-mile": [
      ["content.faq", "The 2027 100-mile entry is $390 plus a $20.50 signup fee until March 31, 2027, after which the price goes up.", "The $390 price ended on March 31, 2027; RunSignUp shows the price now."],
      ["content.faq", "The 2027 100-mile entry is $390 plus a $20.50 signup fee on RunSignUp until March 31, 2027, when the price goes up.", "The $390 price ended on March 31, 2027. RunSignUp shows the price now."],
      ["facts.entry", "The 2027 100-mile entry is $390 plus a $20.50 signup fee until March 31, 2027, when the price goes up.", "The $390 price ended on March 31, 2027; RunSignUp shows the price now."],
      ["facts.registration.note", "$390 plus fee until Mar 31, 2027.", "The $390 price ended on Mar 31, 2027."],
    ],
    "smith-rock-classic-50": [
      ["content.faq", "$170 through March 31 ($184.55 with taxes and fees), and $185 plus fees after that.", "$185 plus fees."],
      ["content.intro", "Entry is open now, and the price rises after March 31.", "Entry is open now."],
      ["facts.entry", "The 50 Mile is $170 ($184.55 with taxes and fees) through March 31, then $185 plus fees.", "The 50 Mile is $185 plus fees."],
      ["facts.registration.note", "$170 plus fees through March 31, 2027, then $185.", "$185 plus fees."],
    ],
    "steamboat-marathon": [
      ["facts.registration.note", "$145 through Mar 31, 2027, $155 from Apr 1, and $175 in race week", "$155, and $175 in race week"],
    ],
    "tillamook-burn-50": [
      ["content.faq", "If you withdraw at least 45 days ahead (March 31), you get 50% credit for a future race by the same organizer. It is 25% at 21 days (April 24).", "If you withdraw at least 21 days ahead (April 24), you get 25% credit for a future race by the same organizer."],
    ],
  } },
  { from: "2027-04-02", races: {
    "angeles-crest-100-mile-endurance-run-ac100": [
      ["content.faq", "Refunds are 50% through April 1, 2027, 25% through August 1, 2027, and none after that.", "Refunds are 25% through August 1, 2027, and none after that."],
      ["facts.entry", "Refunds: 50% through Apr 1, 2027, 25% through Aug 1, 2027,", "Refunds: 25% through Aug 1, 2027,"],
    ],
    "bishop-high-sierra-100k": [
      ["content.faq", "Until April 1, 2027 you get 75% back, less UltraSignup's fees, if there is a waitlist and 50% if there is not. After April 1 there is no refund, and you may not", "No. Refunds ended on April 1, 2027, and you may not"],
      ["facts.entry", "During March 2027 you get 75% back if there is a waitlist and 50% if not. After April 1 there are no refunds, and entries", "Refunds ended on April 1, 2027, and entries"],
    ],
  } },
  { from: "2027-04-03", races: {
    "worlds-end-100k": [
      ["content.faq", "Entrants get 50% back, less fees, through April 2 and 25% through May 21. Places can't be sold or deferred, so runners who drop out have a reason to do it before those dates.", "Entrants get 25% back, less fees, through May 21, 2027. Places can't be sold or deferred, so runners who drop out have a reason to do it before that date."],
    ],
  } },
  { from: "2027-04-06", races: {
    "zion-100": [
      ["content.faq", "Registration is $455 until April 5, 2027, and $485 race week, plus UltraSignup fees.", "Registration on UltraSignup closed on April 5, 2027. Race week entry is $485 plus fees."],
      ["facts.entry", "Open registration on UltraSignup: 100 Mile $455 until Apr 5, 2027, and $485 race week (plus UltraSignup fees); registration closes Apr 5, 2027.", "Registration on UltraSignup closed Apr 5, 2027; 100 Mile $485 race week (plus fees)."],
      ["facts.registration.note", "100 Mile $455 until Apr 5, 2027.", "Closed Apr 5, 2027; 100 Mile $485 race week."],
    ],
  } },
  { from: "2027-04-14", races: {
    "cruel-jewel-100": [
      ["content.faq", "50% until April 13, 2027, and nothing from April 14 on.", "There are no refunds any more: the last one, 50%, ended on April 13, 2027."],
    ],
  } },
  { from: "2027-04-15", races: {
    "quad-cities-marathon": [
      ["content.faq", "the marathon is $98.28 through April 14, 2027, $103.63 to July 6,", "the marathon is $103.63 through July 6, 2027,"],
      ["facts.entry", "The marathon costs $98.28 with fees through Apr 14, 2027, $103.63 from Apr 15, $108.98", "The marathon costs $103.63 with fees through Jul 6, 2027, $108.98"],
      ["facts.registration.note", "Marathon $98.28 through Apr 14, 2027, $103.63 from Apr 15, $108.98", "Marathon $103.63 through Jul 6, 2027, $108.98"],
    ],
    "running-with-the-devil": [
      ["content.faq", "The 50K is $140 plus fees through April 14, $150 through June 21 and", "The 50K is $150 plus fees through June 21, 2027, and"],
      ["facts.entry", "The 50K is $140 plus fees through April 14, $150 through June 21 and", "The 50K is $150 plus fees through June 21, 2027, and"],
      ["facts.registration.note", "50K $140 plus fees through April 14, 2027.", "50K $150 plus fees through June 21, 2027."],
    ],
  } },
  { from: "2027-04-17", races: {
    "massanutten-mountain-trails-100-mile-run-mmt-100": [
      ["content.faq", "Withdraw by April 16, 2027 for a refund minus $100 if there is a waitlist.", "Refunds ended on April 16, 2027."],
      ["facts.entry", "Refunds are minus $100 through Apr 16, 2027 if a waitlist exists.", "Refunds ended on Apr 16, 2027."],
    ],
  } },
  { from: "2027-04-25", races: {
    "tillamook-burn-50": [
      ["content.faq", "There are no refunds or transfers. If you withdraw at least 21 days ahead (April 24), you get 25% credit for a future race by the same organizer.", "There are no refunds or transfers, and credit for a future race ended on April 24, 2027."],
    ],
  } },
  { from: "2027-04-26", races: {
    "berryman-50": [
      ["content.faq", "The 50 Mile costs $95, or $114 with fees, before April 25, and $125 after April 25. The Marathon costs $80 before April 25 and $105 after April 25.", "The 50 Mile costs $125 plus fees. The Marathon costs $105 plus fees."],
      ["facts.entry", "50 Mile $95 ($114 with fees), $125 after April 25; Marathon $80, $105 after April 25;", "50 Mile $125 plus fees; Marathon $105 plus fees;"],
      ["facts.registration.note", "hard cap 200; price rises after Apr 25, 2027.", "hard cap 200; 50 Mile $125 plus fees."],
    ],
  } },
  { from: "2027-04-29", races: {
    "smith-rock-classic-50": [
      ["content.faq", "If you cancel more than 30 days ahead, by April 28, 2027, you get a 50% credit for the next year's race.", "The 50% credit for the next year's race ended on April 28, 2027."],
    ],
  } },
  // Not prices: the written lines about a lottery or an opening day that go stale when the day passes (Dec 31 2026, job 1528). The labels change by themselves (entrystatus.mjs).
  // A new line only says what the race itself announced, never that a page was looked at after the day. Morning openings switch the day after: the first build of the day comes before them.
  { from: "2027-01-01", races: {
    "crazy-mountain-100": [
      ["content.faq", "The race says results go out by email on Thursday, December 31, 2026 at 8:00 AM Mountain Time. You can also check", "The race set Thursday, December 31, 2026 at 8:00 AM Mountain Time for the results, by email. You can also check"],
      ["content.intro", "The 2027 Crazy Mountain 100 lottery results go out by email on Thursday, December 31, 2026 at 8:00 AM Mountain Time.", "The 2027 Crazy Mountain 100 lottery results were due by email on Thursday, December 31, 2026."],
      ["content.meta_description", "Crazy Mountain 100 lottery results go out by email December 31, 2026 at 8 AM Mountain Time.", "Crazy Mountain 100 lottery results were due by email on December 31, 2026."],
      ["facts.entry", "Results go out by email on Thursday, December 31, 2026 at 8:00 AM Mountain Time.", "Results were due by email on Thursday, December 31, 2026."],
      ["facts.registration.note", "Results go out by email on Thursday, December 31, 2026 at 8:00 AM Mountain Time.", "Results were due by email on Thursday, December 31, 2026."],
    ],
    "javelina-jundred": [
      ["content.faq", "The 100 Mile and 100K open January 1, 2027 at 12:00 AM Arizona time (MST), the 31K on January 3 at 12:00 PM. The race says to make your RaceGoat account, save your details and add a card before midnight on December 31.", "The race set January 1, 2027 at 12:00 AM Arizona time (MST) as the opening for the 100 Mile and 100K, and January 3 at 12:00 PM for the 31K. You need a RaceGoat account."],
      ["content.faq", "The 100 Mile and 100K open January 1, 2027 at 12:00 AM Arizona time. Source", "The race set January 1, 2027 as the opening day for the 100 Mile and 100K. Source"],
      ["content.meta_description", "Javelina Jundred 2027 entry opens January 1 at midnight Arizona time, on RaceGoat this year.", "Javelina Jundred 2027 entry is on RaceGoat this year, with January 1 as the opening day."],
      ["facts.entry", "The 100 Mile and 100K open January 1, 2027 at 12:00 AM Arizona time (MST), the 31K on January 3 at 12:00 PM. The race says to make your RaceGoat account, save your details and add a card before midnight on December 31.", "The race set January 1, 2027 at 12:00 AM Arizona time (MST) as the opening for the 100 Mile and 100K, and January 3 at 12:00 PM for the 31K. You need a RaceGoat account."],
      ["facts.registration.note", "The 100 Mile and 100K open Friday, January 1, 2027 at 12:00 AM Arizona time (MST), on RaceGoat this year, not UltraSignup. The race says to make your RaceGoat account and add a card before midnight on December 31. The 31K opens January 3 at 12:00 PM MST.", "The race set Friday, January 1, 2027 at 12:00 AM Arizona time (MST) as the opening for the 100 Mile and 100K, on RaceGoat this year, not UltraSignup, and January 3 at 12:00 PM for the 31K."],
    ],
    "midstate-massive-ultra-trail-100-mile": [
      ["facts.registration.note", "Opened Dec 1, 2026 on UltraSignup (past participants get 10% off through Dec 31).", "Opened Dec 1, 2026 on UltraSignup."],
    ],
  } },
  { from: "2027-01-02", races: {
    "crazy-mountain-100": [
      ["content.faq", "You can decline until Friday, January 1, 2027 at 8:00 AM Mountain Time. After that the card you saved is charged $472.70.", "The time to decline ended on Friday, January 1, 2027 at 8:00 AM Mountain Time. After that the race charges the card you saved $472.70."],
      ["content.faq", "January 1, 2027 at 8:00 AM Mountain Time is the last moment to decline a place; after that, the race charges the runners it picked.", "January 1, 2027 at 8:00 AM Mountain Time was the last moment to decline a place; after that, the race charges the runners it picked."],
      ["content.intro", "Drawn runners can decline until January 1 at 8:00 AM, then the saved card is charged.", "Drawn runners could decline until January 1 at 8:00 AM; after that the saved card is charged."],
      ["facts.entry", "If you are drawn, you have until Friday, January 1, 2027 at 8:00 AM Mountain Time to decline; after that your saved card is charged $472.70.", "Drawn runners had until Friday, January 1, 2027 at 8:00 AM Mountain Time to decline; after that the saved card is charged $472.70."],
    ],
    "superior-100": [
      ["content.faq", "It opens Friday, January 1, 2027 at 9:00 AM Central and closes Friday, January 15 at 11:59 PM Central.", "It runs until Friday, January 15, 2027 at 11:59 PM Central. The race set January 1 at 9:00 AM as the opening."],
      ["content.intro", "The 2027 Superior 100 lottery opens January 1 at 9:00 AM Central and closes January 15, with the start list due by January 25.", "The 2027 Superior 100 lottery runs until January 15 at 11:59 PM Central, with the start list due by January 25."],
      ["content.meta_description", "The Superior 100 lottery is open January 1 at 9 AM Central to January 15, 2027.", "The Superior 100 lottery runs until January 15, 2027."],
    ],
  } },
  { from: "2027-01-05", races: {
    "cascade-crest-100": [
      ["content.faq", "The lottery closes January 4.", "The lottery closed January 4."],
      ["content.faq", "Entry is a lottery on UltraSignup, open Dec 6, 2026 to Jan 4, 2027, with results posted Jan 15.", "Entry is a lottery on UltraSignup. For 2027 it closed on Jan 4, and results are due Jan 15."],
      ["content.intro", "The 2027 Cascade Crest 100 lottery closes on January 4, and results are posted on January 15.", "The 2027 Cascade Crest 100 lottery closed on January 4, and results are due on January 15."],
      ["content.meta_description", "The Cascade Crest 100 lottery closes January 4, 2027, with results on January 15.", "The 2027 Cascade Crest 100 lottery is closed, with results due on January 15."],
      ["facts.date_note", "The 2027 lottery registration is open Dec 6, 2026 to Jan 4, 2027, and results post Jan 15.", "The 2027 lottery closed on Jan 4, 2027, and results are due Jan 15."],
      ["facts.entry", "Lottery on UltraSignup, open Dec 6, 2026 to Jan 4, 2027, with results posted Jan 15.", "Lottery on UltraSignup. For 2027 it closed on Jan 4, and results are due Jan 15."],
    ],
    "wasatch-100": [
      ["content.faq", "Applications run on UltraSignup from December 1 to January 4, with a $325 entry fee that is charged only if you are drawn.", "Applications for 2027 closed on January 4. The $325 entry fee is charged only if you are drawn."],
      ["content.faq", "You apply in the UltraSignup lottery (Dec 1, 2026 to Jan 4, 2027), and the fee is charged only if you are drawn.", "The 2027 lottery on UltraSignup closed on January 4, and the fee is charged only if you are drawn."],
      ["content.intro", "applications run from December 1 to January 4, and the fee", "applications for 2027 closed on January 4, and the fee"],
      ["facts.date_note", "Applications run Dec 1 to Jan 4 on UltraSignup.", "Applications on UltraSignup closed on Jan 4, 2027."],
      ["facts.entry", "Apply on UltraSignup from Dec 1 to Jan 4 with a $325 entry fee, which is charged only if you are drawn.", "Applications for 2027 closed on Jan 4. The $325 entry fee is charged only if you are drawn."],
    ],
  } },
  { from: "2027-01-11", races: {
    "moab-240": [
      ["content.faq", "The lottery takes entries until January 10 at 11:59 PM.", "The lottery closed on January 10 at 11:59 PM."],
      ["content.intro", "The 2027 Moab 240 lottery is open from December 27 to January 10, 2027 at 11:59 PM Mountain Time, and the draw is", "The 2027 Moab 240 lottery closed on January 10, 2027, and the draw is"],
      ["content.meta_description", "The Moab 240 lottery is open until January 10, 2027.", "The Moab 240 lottery closed on January 10, 2027."],
    ],
  } },
  { from: "2027-01-16", races: {
    "crazy-mountain-100": [
      ["content.faq", "The charity Reach also raffles one free place: tickets are $25 each or five for $100, on sale from January 1 at 12:00 AM until noon on January 15, 2027, when the winner is drawn. You still need a valid qualifying race.", "The charity raffle for one free place ended on January 15, 2027."],
      ["facts.entry", "Raffle tickets for one free entry ($25, or five for $100) are sold by the charity Reach from January 1 until noon on January 15, 2027.", "The charity raffle for one free entry ended on January 15, 2027."],
      ["facts.registration.note", "A charity raffle for one free entry runs January 1 to 15, 2027.", "The charity raffle for one free entry ended on January 15, 2027."],
      ["facts.notable", "Raffle for one free entry from January 1, 2027", "Raffle for one free entry, ended January 15, 2027"],
    ],
    "superior-100": [
      ["content.faq", "It runs until Friday, January 15, 2027 at 11:59 PM Central. The race set January 1 at 9:00 AM as the opening.", "It closed on Friday, January 15, 2027 at 11:59 PM Central."],
      ["content.intro", "The 2027 Superior 100 lottery runs until January 15 at 11:59 PM Central, with the start list due by January 25.", "The 2027 Superior 100 lottery closed on January 15, with the start list due by January 25."],
      ["content.meta_description", "The Superior 100 lottery runs until January 15, 2027.", "The 2027 Superior 100 lottery closed on January 15."],
    ],
  } },
  { from: "2027-01-22", races: {
    "waldo-100k": [
      ["content.faq", "Registration is open January 1 to 21, 2027 on UltraSignup, with the drawing on January 22.", "Registration closed on January 21, 2027, with the drawing on January 22."],
      ["content.faq", "Entry runs January 1 to 21, 2027 on UltraSignup, and the draw is January 22. It costs nothing to enter.", "Entry closed on January 21, 2027, and the draw is January 22."],
      ["content.intro", "The 2027 Waldo 100K lottery is free to enter from January 1 to 21 on UltraSignup, with the draw on January 22.", "The 2027 Waldo 100K lottery closed on January 21, with the draw on January 22."],
      ["content.meta_description", "The Waldo 100K lottery is free to enter January 1 to 21, 2027, with the draw on January 22.", "The Waldo 100K lottery closed on January 21, 2027, with the draw on January 22."],
      ["facts.date_note", "Lottery registration is open January 1-21, 2027, with the drawing on January 22, 2027.", "Lottery registration closed on January 21, 2027, with the drawing on January 22."],
      ["facts.entry", "Registration is open Jan 1–21, 2027 on UltraSignup, with the drawing on Jan 22.", "Registration closed on Jan 21, 2027, with the drawing on Jan 22."],
    ],
  } },
  // Entry windows that open or close, and lines like "is open and closes February 9", Jan 20 to Mar 31 (Dec 31 2026). An opening nobody has looked at since reads "was set to open".
  { from: "2027-01-20", races: {
    "mammoth-trailfest-50k": [
      ["content.faq", "Registration for the 2027 edition opens at 7am PST on January 19, 2027, through UltraSignup.", "Registration for the 2027 edition was set to open at 7am PST on January 19, 2027, through UltraSignup."],
      ["content.pin_description", "Read the course, cutoffs, aid stations and training focus before 2027 registration opens.", "Read the course, cutoffs, aid stations and training focus before you enter."],
      ["facts.entry", "The 2027 registration opens 7am PST on January 19, 2027.", "The 2027 registration was set to open at 7am PST on January 19, 2027."],
      ["facts.date_note", "so treat the day as likely until registration opens at 7am PST on January 19, 2027.", "so check the day on UltraSignup, where registration was set to open on January 19, 2027."],
    ],
  } },
  { from: "2027-01-21", races: {
    "badwater-135": [
      ["content.faq", "Applications are submitted online between January 2 and January 20, 2027, by 5:00 PM Pacific.", "Applications for 2027 closed on January 20, 2027 at 5:00 PM Pacific."],
      ["content.pin_description", "The application window is January 2-20, 2027, closing at 5:00 PM Pacific.", "Applications for 2027 closed on January 20."],
      ["facts.entry", "submit the online application between January 2 and January 20, 2027 (5:00 PM Pacific).", "submit the online application. The 2027 window closed on January 20, 2027 at 5:00 PM Pacific."],
      ["facts.date_note", "Application window is January 2-20, 2027.", "The application window ran from January 2 to 20, 2027."],
    ],
  } },
  { from: "2027-01-26", races: {
    "superior-100": [
      ["content.faq", "The drawing follows, with the start list due by January 25.", "The start list was due by January 25."],
      ["content.faq", "The 15-day registration window is Jan 1 to Jan 15, 2027, opening at 9:00 AM CST, with the drawing and start list due by Jan 25.", "The 15-day registration window was Jan 1 to 15, 2027, and the start list was due by Jan 25."],
      ["content.intro", "with the start list due by January 25.", "and the start list was due by January 25."],
      ["facts.entry", "The 15-day registration window is Jan 1–Jan 15, 2027, with the drawing and start list by Jan 25.", "The 15-day registration window was Jan 1 to 15, 2027, and the start list was due by Jan 25."],
      ["facts.date_note", "The 15-day lottery registration runs from Jan 1, 2027 at 9:00 AM CST to Jan 15, 2027.", "The 15-day lottery registration was open Jan 1 to 15, 2027."],
      ["facts.date_note", "The start list is due by Jan 25.", "The start list was due by Jan 25."],
    ],
  } },
  { from: "2027-02-01", races: {
    "lovit-100": [
      ["content.faq", "Enter by January 31 if you want the jacket and a personalized bib.", "The jacket and a personalized bib were only sure for runners who entered by January 31."],
      ["facts.entry", "Sign up by January 31 to be sure of the 100 Mile jacket.", "The 100 Mile jacket was only sure for sign-ups by January 31."],
      ["facts.registration.note", "The 100 Mile jacket is guaranteed only through January 31.", "The guarantee for the 100 Mile jacket ended on January 31."],
    ],
    "san-juan-solstice-50": [
      ["content.faq", "Registration is open January 15-31 on Ultrasignup, and the race info page says it closes at 7 AM Mountain Time on the 31st, so do not leave it to the last day.", "Registration for 2027 closed on January 31 at 7 AM Mountain Time."],
      ["content.intro", "Entry is by lottery, so planning starts with the January registration window.", "Entry is by lottery, and the 2027 window closed on January 31."],
      ["content.key_challenges", "Entry is by lottery, with registration open January 15-31 on Ultrasignup.", "Entry is by lottery, and registration for 2027 closed on January 31."],
      ["facts.entry", "Registration is open January 15–31 on Ultrasignup, and the race info page says it closes at 7 AM Mountain Time on the 31st.", "Registration for 2027 closed on January 31 at 7 AM Mountain Time."],
      ["facts.date_note", "Lottery registration is open January 15–31 on Ultrasignup.", "Lottery registration ran from January 15 to 31 on Ultrasignup."],
    ],
  } },
  { from: "2027-02-02", races: {
    "umstead-100": [
      ["content.faq", "Cancel before Feb 1 for a refund minus $50. There are no refunds after Feb 1, and no transfers or deferrals.", "Refunds, minus $50, ended on February 1, 2027. There are no transfers or deferrals."],
      ["facts.entry", "Cancel before Feb 1 for a refund minus $50; no refunds after Feb 1, no transfers or deferrals.", "Refunds, minus $50, ended on February 1, 2027; no transfers or deferrals."],
    ],
  } },
  { from: "2027-02-07", races: {
    "black-canyon-100k": [
      ["content.faq", "and registration closing Saturday, February 6 at 11:59 PM MT. UltraSignup shows Monday, February 1 instead, so go by the earlier date.", "and registration that closed on Saturday, February 6 at 11:59 PM MT (UltraSignup named Monday, February 1)."],
      ["content.intro", "UltraSignup closes registration February 1; the race page says February 6.", "Registration is closed."],
      ["content.pin_description", "The 100K is sold out, with a free waitlist open on UltraSignup.", "The 2027 100K sold out."],
      ["facts.entry", "UltraSignup closes registration on Monday, February 1, 2027 at 11:59 PM; the race page says Saturday, February 6. Go by the earlier date.", "Registration is closed: UltraSignup named Monday, February 1, 2027 as the last day, the race page Saturday, February 6."],
    ],
  } },
  { from: "2027-02-10", races: {
    "outlaw-100": [
      ["content.intro", "and entry closes February 9.", "and entry closed on February 9."],
      ["facts.entry", "Open entry on UltraSignup.", "Entry was on UltraSignup, first come, first served."],
      ["facts.entry", "Entry closes Tuesday, February 9, 2027 at 11:59 PM.", "Entry closed on Tuesday, February 9, 2027 at 11:59 PM."],
    ],
  } },
  { from: "2027-02-15", races: {
    "lake-martin-50": [
      ["content.faq", "Race shirts are guaranteed only for sign-ups by February 14.", "Race shirts were guaranteed only for sign-ups by February 14."],
      ["facts.entry", "Race shirts are guaranteed only for sign-ups by February 14.", "Race shirts were guaranteed only for sign-ups by February 14."],
    ],
    "lake-macbride-50k": [
      ["content.faq", "Entry opens on Sunday, February 14, 2027 at 5:00 PM on UltraSignup, first come, first served.", "Entry was set to open on Sunday, February 14, 2027 at 5:00 PM on UltraSignup, first come, first served."],
      ["content.intro", "Entry opens on Sunday, February 14 at 5:00 PM.", "Entry was set to open on Sunday, February 14 at 5:00 PM."],
      ["content.meta_description", "and entry that opens February 14 at 5:00 PM.", "and how to enter."],
      ["facts.entry", "Entry opens Sunday, February 14, 2027 at 5:00 PM.", "Entry was set to open on Sunday, February 14, 2027 at 5:00 PM."],
      ["facts.date_note", "so check the price again when entry opens.", "so check the price on UltraSignup before you enter."],
    ],
  } },
  { from: "2027-02-18", races: {
    "hyner-trail-challenge-50k": [
      ["content.faq", "A free waitlist is open, and volunteers and past Trail Dog participants may be invited first.", "The free waitlist closed with registration; volunteers and past Trail Dog participants may be invited from it first."],
      ["content.faq", "Registration closes Wednesday, February 17, 2027.", "Registration closed on Wednesday, February 17, 2027."],
      ["content.intro", "so the current option is the free waitlist, which closes with registration on February 17, 2027.", "and the free waitlist closed with registration on February 17, 2027."],
      ["content.pin_description", "Waitlist only as both distances are sold out.", "Both distances sold out for 2027."],
      ["facts.entry", "Registration closes Wednesday, February 17, 2027.", "Registration closed on Wednesday, February 17, 2027."],
      ["facts.date_note", "registration closed to new entrants and a waitlist is open, with registration closing Feb 17, 2027.", "the waitlist closed with registration on Feb 17, 2027."],
    ],
  } },
  { from: "2027-02-21", races: {
    "old-pueblo-50": [
      ["content.intro", "Entry is open and closes February 20.", "Entry closed on February 20."],
      ["content.meta_description", "and the February 20 entry deadline.", "and entry rules."],
      ["facts.entry", "Open entry on UltraSignup for runners 18 and older.", "Entry was on UltraSignup, for runners 18 and older."],
      ["facts.entry", "Entry closes Saturday, February 20, 2027 at 11:59 PM.", "Entry closed on Saturday, February 20, 2027 at 11:59 PM."],
    ],
  } },
  { from: "2027-02-23", races: {
    "manitous-revenge": [
      ["content.faq", "Past Manitou finishers can register from Feb 1 to Feb 21, 2027, and general registration opens Feb 22, 2027.", "Past Manitou finishers could register from Feb 1 to Feb 21, 2027, and general registration was set to open on Feb 22, 2027."],
      ["facts.entry", "Feb 1-21, 2027 is for past Manitou finishers only; general registration opens Feb 22, 2027.", "Feb 1-21, 2027 was for past Manitou finishers only; general registration was set to open on Feb 22, 2027."],
    ],
  } },
  { from: "2027-02-25", races: {
    "lovit-100": [
      ["content.intro", "Entry is open and closes February 24.", "Entry closed on February 24."],
      ["facts.entry", "Open entry on UltraSignup.", "Entry was on UltraSignup, first come, first served."],
      ["facts.entry", "Entry closes Wednesday, February 24, 2027 at 11:59 PM.", "Entry closed on Wednesday, February 24, 2027 at 11:59 PM."],
    ],
  } },
  { from: "2027-03-02", races: {
    "pikes-peak-ascent": [
      ["content.faq", "It opens March 1, 2027 at 5:00 AM MST and closes when the race sells out", "It was set to open on March 1, 2027 at 5:00 AM MST and closes when the race sells out"],
      ["facts.entry", "It opens March 1, 2027 at 5:00 AM MST and closes when the race sells out", "It was set to open on March 1, 2027 at 5:00 AM MST and closes when the race sells out"],
      ["facts.date_note", "General registration opens Monday, March 1, 2027 at 5:00 AM MST.", "General registration was set to open on Monday, March 1, 2027 at 5:00 AM MST."],
    ],
    "pikes-peak-marathon": [
      ["content.faq", "Registration opens March 1, 2027 at 5:00am MST through RunSignup.", "Registration was set to open on March 1, 2027 at 5:00am MST through RunSignup."],
      ["content.faq", "and deferred 2026 entrants can claim entries by February 28.", "and deferred 2026 entrants had until February 28 to claim entries."],
      ["facts.entry", "Registration opens March 1, 2027 at 5:00am MST via RunSignup", "Registration was set to open on March 1, 2027 at 5:00am MST via RunSignup"],
      ["facts.date_note", "General registration opens March 1, 2027 at 5:00am MST, and deferred 2026 entrants can claim entries by Feb 28.", "General registration was set to open on March 1, 2027 at 5:00am MST, and deferred 2026 entrants had until Feb 28 to claim entries."],
    ],
    "way-too-cool-50k": [
      ["content.faq", "The 50K entry is $226.67 through March 1, 2027.", "The last 50K entry price was $226.67, through March 1, 2027."],
      ["content.faq", "The 10 Miler is $114.33 through March 1.", "The 10 Miler was $114.33."],
      ["content.faq", "Registration on Race Roster closes Monday, March 1, 2027 at 11 PM, or earlier if the field fills.", "Registration on Race Roster closed on Monday, March 1, 2027 at 11 PM, or earlier if the field filled."],
      ["facts.entry", "Open registration on Race Roster until Monday, March 1, 2027 at 11 PM or until the field fills.", "Registration on Race Roster closed on Monday, March 1, 2027 at 11 PM."],
      ["facts.entry", " Race Roster showed 353 spots left in the 50K on Dec 21, 2026. 50K entry is $226.67 through Mar 1, 2027 (10 Miler $114.33).", " The last 50K price was $226.67 (10 Miler $114.33)."],
      ["facts.date_note", "Registration closes March 1, 2027 at 11 PM.", "Registration closed on March 1, 2027 at 11 PM."],
    ],
  } },
  { from: "2027-03-05", races: {
    "lake-martin-50": [
      ["content.faq", "Entry is open on UltraSignup with no lottery listed and no race-day registration.", "Entry was on UltraSignup, with no lottery and no race-day registration."],
      ["content.faq", "UltraSignup shows a March 3 close in its header and March 4, 2027 at 11:59 PM in the race text, so sign up by March 3 to be safe.", "UltraSignup named March 4, 2027 at 11:59 PM as the last moment to enter."],
      ["content.intro", "Entry is open on UltraSignup with no lottery listed and no race-day registration.", "Entry closed on March 4, and there is no race-day registration."],
      ["content.pin_description", "Registration on UltraSignup closes March 3 to be safe.", "Registration closed on March 4."],
      ["facts.entry", "UltraSignup shows a March 3 close in its header and March 4, 2027 at 11:59 PM in the race text, so sign up by March 3 to be safe.", "UltraSignup named March 4, 2027 at 11:59 PM as the last moment to enter."],
      ["facts.entry", "Open registration on UltraSignup (no lottery listed), no race-day registration.", "Registration was on UltraSignup, with no race-day registration."],
      ["facts.date_note", "UltraSignup gives March 3 and March 4, 2027 as the closing day, so sign up by March 3.", "Registration closed on March 4, 2027 at 11:59 PM per UltraSignup."],
    ],
  } },
  { from: "2027-03-09", races: {
    "antelope-island-buffalo-run-50": [
      ["content.faq", "Entry was open when checked in December 2026. It closes March 8, 2027 at 11:59 PM.", "Entry closed on March 8, 2027 at 11:59 PM."],
      ["content.intro", "Entry is open at $240 plus fees and closes March 8.", "Entry closed on March 8."],
      ["facts.entry", "Open on RunSignup until March 8, 2027 at 11:59 PM,", "Entry on RunSignup closed on March 8, 2027 at 11:59 PM,"],
    ],
  } },
  { from: "2027-03-16", races: {
    "potawatomi-trail-100": [
      ["facts.entry", "Open entry on UltraSignup.", "Entry was on UltraSignup, first come, first served."],
      ["facts.entry", "Entry closes Monday, March 15, 2027.", "Entry closed on Monday, March 15, 2027."],
    ],
  } },
  { from: "2027-03-30", races: {
    "american-river-50": [
      ["content.faq", "The AR50 fee with mandatory charges is $349.71 through Mar 29, 2027. Registration is on Race Roster until Mon Mar 29, 2027 at 11 PM.", "Registration on Race Roster closed on Mon Mar 29, 2027 at 11 PM. The last AR50 fee with mandatory charges was $349.71."],
      ["content.intro", "Registration is open on Race Roster until March 29, 2027.", "Registration on Race Roster closed on March 29, 2027."],
      ["facts.entry", "Registration is open on Race Roster until Mon Mar 29, 2027 at 11 PM. The AR50 fee with mandatory charges is $349.71 through Mar 29, 2027.", "Registration on Race Roster closed on Mon Mar 29, 2027 at 11 PM. The last AR50 fee with mandatory charges was $349.71."],
    ],
  } },
  { from: "2027-03-31", races: {
    "bull-run-run-50": [
      ["content.faq", "Entry closes March 30, 2027, and a waitlist starts if it fills first.", "Entry closed on March 30, 2027."],
      ["content.intro", "Entry is open at $125 with no lottery or qualifying race, up to 300 runners.", "Entry closed on March 30; it cost $125, with no lottery or qualifying race, up to 300 runners."],
      ["content.meta_description", "$125 entry open now, 13-hour limit", "13-hour limit"],
      ["facts.entry", "Open on UltraSignup, first come, first served, until March 30, 2027 or until 300 runners have entered.", "Entry on UltraSignup closed on March 30, 2027, or earlier if 300 runners had entered."],
    ],
  } },
];

/** One text put right anywhere inside a value, or null when the old text is not there exactly once. */
function put(v, was, now) {
  let n = 0;
  const go = (x) => typeof x === "string" ? x.split(was).map((p, i) => (i && n++, p)).join(now) : Array.isArray(x) ? x.map(go) : x && typeof x === "object" ? Object.fromEntries(Object.entries(x).map(([k, y]) => [k, go(y)])) : x;
  const out = go(v);
  return n === 1 ? out : null;
}

/** The race with the prices of a day. Before the day, and for a race without a step, it is the race itself. */
export function priceStep(r, day, steps = STEPS) {
  const lines = steps.filter((s) => s.from <= day).flatMap((s) => s.races[r.slug] || []);
  let out = r;
  for (const [place, was, now] of lines) {
    const [side, key, sub] = place.split("."), v = put(sub ? out[side]?.[key]?.[sub] : out[side]?.[key], was, now);
    if (v != null) out = { ...out, [side]: { ...out[side], [key]: sub ? { ...out[side][key], [sub]: v } : v } };
  }
  return out;
}

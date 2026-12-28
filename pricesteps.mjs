// Race prices that go up on a day the race named itself (Dec 27 2026, job 1326). A guide wrote "$320 through December 31, 2026, then $330"; from that
// day on it says "$330", in the first build after midnight on the US west coast, without anybody editing the database.
// STEPS: from = the first day of the new price; races: slug -> lines [place, old, new]. Both prices were already in our text, from the race's own or
// its sign-up page. Where the next price is not known, the new line says that the old one ended and where to look. Never put a price here that the race did not name.
// Each line stands alone: it is used only while its old text is there exactly once, so the database wins as soon as somebody writes something newer.
// Blocks reach to Feb 1 (Dec 28 2026, job 1388); the next round is mid February to April: add a block. A block can go once the database says the same (job 772 does that for January).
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
      ["facts.registration.note", "The 100 is $225 until December 31, then $250.", "The 100 is $250 through July 31, 2027."],
    ],
    "kettle-moraine-100": [
      ["content.faq", "The 100-mile fee is $345, or $375 after December 31, plus signup fees.", "The 100-mile fee is $375 plus signup fees."],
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
      ["facts.entry", "The 100M is $350 (about $376 with fees) through January 31, 2027, then $385;", "The 100M is $385 plus fees;"],
      ["facts.registration.note", "100M $350 through Jan 31, 2027, then $385.", "100M $385 plus fees."],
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

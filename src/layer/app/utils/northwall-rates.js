// The plain parts of the Card look of North Wall's grouped price list
// (northwall_price_groups): a group with Counter on turns its rows into the
// steps of a stepper. Each row says how many people its price covers
// (`people`); the stepper looks that row's price up and never adds one to
// another, so a typed price list and the total can't disagree. Rows that
// cover nobody (People 0) still list under the total.

// "$1,089.50" → 1089.5; anything without a number is NaN.
export function nwAmount(text) {
 const match = String(text ?? '').replace(/,/g, '').match(/-?\d+(?:\.\d+)?/);
 return match ? Number(match[0]) : Number.NaN;
}

// The currency sign a price is written with ("$59" → "$"), or ''.
export function nwCurrency(text) {
 const match = String(text ?? '').trim().match(/^[^\d\s.,-]+/);
 return match ? match[0] : '';
}

// A whole amount draws without cents; anything else with two places.
export function nwMoney(amount, sign = '$') {
 if (!Number.isFinite(amount)) return '';
 const whole = Math.round(amount * 100) % 100 === 0;
 return `${sign}${amount.toLocaleString('en-US', { minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: 2 })}`;
}

// A group's stepper: its steps in order of how many people, one per count
// (the first row typed for a count wins), each with the row's index so the
// canvas can type into it; and the rows that list under the total.
export function nwCounterSteps(rows = []) {
 const steps = [];
 const listed = [];
 const seen = new Set();
 rows.forEach((row, index) => {
  const people = Math.floor(Number(row?.people) || 0);
  const amount = nwAmount(row?.price);
  if (people >= 1 && Number.isFinite(amount) && !seen.has(people)) {
   seen.add(people);
   steps.push({ people, amount, sign: nwCurrency(row.price), index });
  } else if (people < 1) {
   listed.push({ row, index });
  }
 });
 steps.sort((a, b) => a.people - b.people);
 return { steps, listed };
}

// What `people` climbers pay with the add-on or without: the step's own price
// plus the add-on for each of them. Nothing when there's no such step.
export function nwCounterTotal(steps, people, addon = 0, withAddon = false) {
 const step = steps.find((entry) => entry.people === people);
 if (!step) return null;
 const extra = withAddon ? (Number(addon) || 0) * people : 0;
 return { amount: step.amount + extra, base: step.amount, extra, sign: step.sign || '$' };
}

// "1 climber" / "2 climbers"; a unit typed with an s keeps it either way
// unless it is one person ("climbers" → "1 climber").
export function nwCount(people, unit = 'person') {
 const word = String(unit || 'person').trim();
 const one = word.replace(/s$/i, '');
 if (people === 1) return `1 ${one}`;
 if (/s$/i.test(word)) return `${people} ${word}`;
 if (/^person$/i.test(word)) return `${people} people`;
 return `${people} ${word}s`;
}

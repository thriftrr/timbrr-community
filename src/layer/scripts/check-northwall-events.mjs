// Checks the plain parts of North Wall's events (northwall_events;
// app/utils/northwall-events.js), with no build and no network:
//   node layer/scripts/check-northwall-events.mjs
// Reading Rock Gym Pro's iCal (folded lines, double-encoded entities, UTC and
// local times, date-only days), folding a class's sessions into one row with
// its skipped weeks, the closed-days strip, the description's ages and own
// words, which calendar ids are read, and what has ended dropping off.
import assert from 'node:assert/strict';
import { nwIsClosure, nwMonthRange, nwPickMonth, nwMonthGrid, nwLongDay, nwFold, nwGoogleAdd, nwIcalAddress, nwParseIcal, nwRgpCalendar, nwRowMeta, nwSeriesName, nwEventAges, nwEventStory, nwTimeRange, nwWebcal } from '../app/utils/northwall-events.js';
import block from '../blocks/northwall_events.js';

const CAL = '6f290f42e9fb4e12926bdb594e672d2a';
const url = (n) => `https://app.rockgympro.com/b/widget/?a=offering&amp;offering_guid=${n}&amp;widget_guid=${CAL}&amp;mode=e`;
const TEEN = 'Teen Climbing Club is a&amp;nbsp;8-week class that provides a safe and exciting way to expierence indoor rock climbing. Teens will challenge themselves physically and mentally while having fun with their peers. For Ages 13-17Monday&amp;#39;s from 4:30pm-6pmSession dates: 1/11, 1/25&amp;nbsp; **No class MLK Jr. Day';
const vevent = (summary, start, end, extra = '') => `BEGIN:VEVENT\r\nDTSTART:${start}\r\nDTEND:${end}\r\nSUMMARY:${summary}\r\n${extra}END:VEVENT\r\n`;
// Mondays Jan 11, 25, Feb 1 (no Jan 18), 4:30–6 pm Chicago (22:30Z), as Rock Gym Pro sends them, out of order.
const ICS =
 'BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Rock Gym Pro//EN\r\n' +
 vevent('Winter Teen Club 2/8', '20270125T223000Z', '20270126T000000Z', `DESCRIPTION:${TEEN.slice(0, 70)}\r\n ${TEEN.slice(70)}\r\nURL:${url('a1')}\r\n`) +
 vevent('Winter Teen Club 1/8', '20270111T223000Z', '20270112T000000Z', `DESCRIPTION:${TEEN}\r\nURL:${url('a1')}\r\n`) +
 vevent('Winter Teen Club 3/8', '20270201T223000Z', '20270202T000000Z', `DESCRIPTION:${TEEN}\r\nURL:${url('a1')}\r\n`) +
 vevent('Winter Friday Climbing Club 1/8', '20270115T223000Z', '20270116T000000Z', 'DESCRIPTION:Kids club. For Ages 7-12\r\n') +
 vevent('GYM CLOSED!', '20261225T180000Z', '20261226T040000Z') +
 vevent('GYM CLOSED!', '20261224T180000Z', '20261225T040000Z') +
 // Local time with a TZID, and an all-day day.
 'BEGIN:VEVENT\r\nDTSTART;TZID=America/Chicago:20270120T190000\r\nDTEND;TZID=America/Chicago:20270120T203000\r\nSUMMARY:Bouldering League Night\r\nEND:VEVENT\r\n' +
 'BEGIN:VEVENT\r\nDTSTART;VALUE=DATE:20270101\r\nDTEND;VALUE=DATE:20270102\r\nSUMMARY:Gym closed\\, New Year\r\nEND:VEVENT\r\n' +
 // Already over by "now".
 vevent('Fall Teen Club 8/8', '20261102T223000Z', '20261103T000000Z') +
 'END:VCALENDAR\r\n';

const events = nwParseIcal(ICS);
assert.equal(events.length, 9);
const first = events.find((e) => e.summary === 'Winter Teen Club 2/8');
assert.equal(first.start, Date.UTC(2027, 0, 25, 22, 30), 'UTC times read as instants');
assert.ok(first.description.includes('Teens will challenge'), 'folded lines joined');
assert.equal(first.url, `https://app.rockgympro.com/b/widget/?a=offering&offering_guid=a1&widget_guid=${CAL}&mode=e`, 'the link’s &amp; read');
assert.equal(events.find((e) => e.summary.startsWith('Bouldering')).start, Date.UTC(2027, 0, 21, 1, 0), 'a TZID time is that zone’s (7 pm Chicago = 01:00Z)');
const allDay = events.find((e) => e.summary.startsWith('Gym closed'));
assert.equal(allDay.start, '2027-01-01');
assert.equal(allDay.summary, 'Gym closed, New Year', 'escaped commas read');

// Words out of the description.
assert.equal(nwEventAges(TEEN), 'Ages 13–17');
assert.equal(nwEventAges('Ages 14+ welcome'), 'Ages 14+');
assert.equal(nwEventAges('All welcome'), '');
assert.equal(nwEventStory(TEEN), 'Teen Climbing Club is an 8-week class that provides a safe and exciting way to expierence indoor rock climbing. Teens will challenge themselves physically and mentally while having fun with their peers.');
assert.equal(nwEventStory('<p>Come <b>climb</b>.</p><p>For Ages 5-9</p>'), 'Come climb.');
assert.equal(nwSeriesName('Winter Teen Club 3/8'), 'Winter Teen Club');
assert.equal(nwSeriesName('Open House'), 'Open House');
assert.equal(nwTimeRange({ h: 16, mi: 30 }, { h: 18, mi: 0 }), '4:30–6 pm');
assert.equal(nwTimeRange({ h: 11, mi: 0 }, { h: 13, mi: 0 }), '11 am–1 pm');
assert.equal(nwTimeRange({ h: 12, mi: 0 }, { h: 15, mi: 0 }), 'noon–3 pm');

// Folded, on Dec 6.
const now = Date.UTC(2026, 11, 6, 19);
const f = nwFold(events, { now });
assert.deepEqual(
 f.closures.map((c) => c.label),
 ['Thu Dec 24', 'Fri Dec 25', 'Fri Jan 1'],
 'closed days in order, a timed and an all-day one alike',
);
assert.deepEqual(
 f.months.map((m) => m.name),
 ['January 2027'],
);
const rows = f.months[0].rows;
assert.deepEqual(
 rows.map((r) => r.name),
 ['Winter Teen Club', 'Winter Friday Climbing Club', 'Bouldering League Night'],
 'one row a class, by its next session',
);
const teen = rows[0];
assert.deepEqual(teen.next, { day: '2027-01-11', dow: 'Mon', date: 11, month: 'Jan' });
assert.equal(nwRowMeta(teen), 'Ages 13–17 · 4:30–6 pm · 3 Mondays · no class Jan 18');
assert.deepEqual(teen.dates, ['Jan 11', 'Jan 25', 'Feb 1']);
assert.equal(teen.url, `https://app.rockgympro.com/b/widget/?a=offering&offering_guid=a1&widget_guid=${CAL}&mode=e`);
assert.equal(nwRowMeta(rows[1]), 'Ages 7–12 · 4:30–6 pm · One Friday');
assert.equal(nwRowMeta(rows[2]), '7–8:30 pm · One Wednesday');

// Later on: what's over drops off, and a class part-way through says "more".
const later = nwFold(events, { now: Date.UTC(2027, 0, 20, 12) });
assert.deepEqual(later.closures, []);
assert.equal(nwRowMeta(later.months[0].rows.find((r) => r.name === 'Winter Teen Club')), 'Ages 13–17 · 4:30–6 pm · 2 more Mondays');
// The closures switch, and how far ahead: a class whose next session is past it waits.
assert.deepEqual(nwFold(events, { now, closures: false }).closures, []);
assert.deepEqual(
 nwFold(events, { now, days: 31 }).months.flatMap((m) => m.rows.map((r) => r.name)),
 [],
 'nothing starts within 31 days of Dec 6',
);
assert.equal(nwFold(events, { now, days: 31 }).closures.length, 3, 'closures within 31 days (to Jan 6) still show');
assert.deepEqual(nwFold('nope', { now }), { closures: [], months: [], count: 0, today: '2026-12-06' });

// The month view: from this month to the last with anything in it, opening on
// the next class's month when this one has none; a closed day wins its cell.
const range = nwMonthRange(f);
assert.deepEqual(range, { first: '2026-12', last: '2027-02', opens: '2027-01' });
assert.equal(nwPickMonth('2027-02', range), '2027-02');
assert.equal(nwPickMonth('2026-11', range), '2027-01', 'before this month: where it opens');
assert.equal(nwPickMonth('2099-01', range), '2027-01');
assert.equal(nwPickMonth('<x>', range), '2027-01');
const jan = nwMonthGrid(f, '2027-01');
assert.equal(jan.name, 'January 2027');
assert.equal(jan.weeks.length, 6);
assert.equal(jan.weeks[0][0].day, '2026-12-27', 'Sunday first, from the month before');
const cell = (day) => jan.weeks.flat().find((c) => c.day === day);
assert.equal(cell('2027-01-01').closed, true);
assert.deepEqual(cell('2027-01-11').items.map((i) => [i.row.name, i.n, i.of]), [['Winter Teen Club', 1, 8]]);
assert.deepEqual(cell('2027-01-18').items, [], 'no class the week it skips');
assert.equal(cell('2026-12-31').inMonth, false);
assert.equal(cell('2026-12-31').closed, false, 'Dec 31 is not a closure in this test feed');
assert.equal(jan.prev, '2026-12');
assert.equal(jan.next, '2027-02');
assert.equal(nwLongDay('2027-01-11'), 'Monday, January 11');
assert.equal(nwMonthGrid(f, '2026-12').weeks.flat().find((c) => c.day === '2026-12-06').today, true);

// What counts as the gym shut, and a short closure says from when.
assert.equal(nwIsClosure('GYM CLOSED!'), true);
assert.equal(nwIsClosure('Closed for Christmas'), true);
assert.equal(nwIsClosure('Gym is closed'), true);
assert.equal(nwIsClosure('Closed-door comp'), false);
assert.equal(nwIsClosure('Doors closed at 9 for the comp'), false);
const early = nwParseIcal(vevent('Gym closed early', '20270120T210000Z', '20270121T030000Z'));
assert.deepEqual(nwFold(early, { now }).closures.map((c) => c.label), ['Wed Jan 20 from 3 pm']);

// The same class again in spring is its own row, and so is another time slot.
const twice = nwParseIcal(
 vevent('Youth Club 1/2', '20270111T223000Z', '20270112T000000Z') +
  vevent('Youth Club 2/2', '20270118T223000Z', '20270119T000000Z') +
  vevent('Youth Club 1/2', '20270405T213000Z', '20270405T230000Z') +
  vevent('Youth Club 2/2', '20270412T213000Z', '20270412T230000Z') +
  vevent('Open Climb', '20270111T160000Z', '20270111T180000Z') +
  vevent('Open Climb', '20270111T230000Z', '20270112T010000Z'),
);
const split = nwFold(twice, { now, days: 183 }).months.flatMap((m) => m.rows.map((r) => `${r.next.day} ${r.name} ${nwRowMeta(r)}`));
assert.deepEqual(split, [
 '2027-01-11 Open Climb 10 am–noon · One Monday',
 '2027-01-11 Open Climb 5–7 pm · One Monday',
 '2027-01-11 Youth Club 4:30–6 pm · 2 Mondays',
 '2027-04-05 Youth Club 4:30–6 pm · 2 Mondays',
]);
assert.equal(nwFold(twice, { now }).months.flatMap((m) => m.rows).filter((r) => r.name === 'Youth Club').length, 1, 'spring waits past the 3 months');

// Only a Rock Gym Pro link leaves from a sheet.
const evil = nwParseIcal('BEGIN:VEVENT\nDTSTART:20270111T223000Z\nSUMMARY:Club 1/2\nURL:javascript:alert(1)\nEND:VEVENT\nBEGIN:VEVENT\nDTSTART:20270118T223000Z\nSUMMARY:Club 2/2\nURL:https://evil.example/x\nEND:VEVENT');
assert.equal(nwFold(evil, { now }).months[0].rows[0].url, '');

// Which calendar is read.
for (const good of [
 `https://app.rockgympro.com/b/widget/?a=calendar&widget_guid=${CAL}&mode=e&lang=english`,
 `<iframe src="https://app.rockgympro.com/b/widget/?a=calendar&amp;widget_guid=${CAL}"></iframe>`,
 `https://app.rockgympro.com/ical/public/${CAL}`,
 CAL.toUpperCase(),
])
 assert.equal(nwRgpCalendar(good), CAL, good);
for (const bad of ['', null, `https://evil.example/?widget_guid=${CAL}`, `https://app.rockgympro.com.evil.example/ical/public/${CAL}`, `https://app.rockgympro.com/ical/public/${CAL}ff`, 'abc'])
 assert.equal(nwRgpCalendar(bad), '', String(bad));
assert.equal(nwIcalAddress(CAL), `https://app.rockgympro.com/ical/public/${CAL}`);
assert.equal(nwIcalAddress('../../x'), '');
assert.equal(nwWebcal(CAL), `webcal://app.rockgympro.com/ical/public/${CAL}`);
assert.ok(nwGoogleAdd(CAL).startsWith('https://calendar.google.com/calendar/render?cid=webcal%3A%2F%2F'));

// The block's defaults pass its schema, and an empty save gets sane settings.
assert.equal(block.schema.parse(block.defaults).tagline, 'From our booking calendar');
assert.equal(block.schema.parse({}).ahead, '3');

console.log('northwall events: ok');

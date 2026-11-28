// Checks the hours logic Visit draws from, without a build:
//   node layer/scripts/check-hours.mjs
// Prints one line per case, or the first problem and exits 1. Every time is a
// fixed moment in America/Chicago, which is UTC-5 on the dates below.
import assert from 'node:assert/strict';
import { closedOn, closureNotice, formatTime, groupHours, openNow, specialOn, upcomingClosures, upcomingSpecialDays } from '../app/utils/hours.js';

const ZONE = 'America/Chicago';
const at = (date, time) => new Date(`${date}T${time}:00-05:00`);
// October 2026: the 26th is a Monday.
const MON = '2026-10-26';
const TUE = '2026-10-27';
const SAT = '2026-10-31';
const SUN = '2026-11-01'; // Still UTC-5 until 2am, and the case below is earlier.

const open = (from, to) => ({ closed: false, open: from, close: to });
const closed = { closed: true, open: '', close: '' };
const week = [open('09:00', '17:00'), open('09:00', '17:00'), open('09:00', '17:00'), open('09:00', '17:00'), open('09:00', '17:00'), open('10:00', '14:00'), closed];
const lateMonday = [open('18:00', '02:00'), closed, closed, closed, closed, closed, closed];
const roundTheClock = Array.from({ length: 7 }, () => open('00:00', '00:00'));

const cases = {
 'a closed day': () => {
  const status = openNow(week, ZONE, at(SUN, '01:00'));
  assert.equal(status.open, false);
  assert.deepEqual(status.opens, { day: 'Mon', time: '09:00' });
  assert.equal(status.label, 'Closed · opens Mon 9:00 am');
 },
 'before opening': () => {
  const status = openNow(week, ZONE, at(MON, '08:59'));
  assert.equal(status.open, false);
  assert.equal(status.label, 'Closed · opens 9:00 am');
 },
 'during opening hours': () => {
  const status = openNow(week, ZONE, at(MON, '09:00'));
  assert.equal(status.open, true);
  assert.equal(status.until, '17:00');
  assert.equal(status.label, 'Open until 5:00 pm');
 },
 'after closing': () => {
  const status = openNow(week, ZONE, at(MON, '17:00'));
  assert.equal(status.open, false);
  assert.equal(status.label, 'Closed · opens Tue 9:00 am');
 },
 'overnight, before midnight': () => {
  const status = openNow(lateMonday, ZONE, at(MON, '23:00'));
  assert.equal(status.open, true);
  assert.equal(status.label, 'Open until 2:00 am');
 },
 'overnight, the morning after': () => {
  assert.equal(openNow(lateMonday, ZONE, at(TUE, '01:59')).open, true);
  assert.equal(openNow(lateMonday, ZONE, at(TUE, '02:00')).open, false);
 },
 'overnight, Sunday into Monday': () => {
  const late = [closed, closed, closed, closed, closed, closed, open('20:00', '01:00')];
  assert.equal(openNow(late, ZONE, at(MON, '00:30')).open, true);
 },
 'open around the clock': () => {
  assert.deepEqual(openNow(roundTheClock, ZONE, at(SAT, '03:00')), { open: true, until: null, label: 'Open now' });
 },
 'the same moment reads differently elsewhere': () => {
  assert.equal(openNow(week, 'Asia/Tokyo', at(MON, '12:00')).open, false);
 },
 'a week with no opening': () => {
  assert.deepEqual(openNow(Array(7).fill(closed), ZONE, at(MON, '12:00')), { open: false, opens: null, label: 'Closed' });
 },
 'an unknown time zone says nothing': () => {
  assert.equal(openNow(week, 'Mars/Olympus_Mons', at(MON, '12:00')), null);
 },
 'no time zone says nothing': () => {
  assert.equal(openNow(week, '', at(MON, '12:00')), null);
 },
 'hours that aren\'t set say nothing': () => {
  assert.equal(openNow([], ZONE, at(MON, '12:00')), null);
  assert.equal(openNow(undefined, ZONE, at(MON, '12:00')), null);
 },
 'a bad row says nothing': () => {
  assert.equal(openNow([open('nine', '17:00'), ...week.slice(1)], ZONE, at(MON, '12:00')), null);
 },
 'times read as they should': () => {
  assert.equal(formatTime('00:00'), '12:00 am');
  assert.equal(formatTime('12:30'), '12:30 pm');
  assert.equal(formatTime('17:05'), '5:05 pm');
  assert.equal(formatTime('25:00'), '');
 },
 'days in a row with the same hours share a line': () => {
  assert.deepEqual(groupHours(week), [
   { title: 'Mon – Fri', body: '9:00 am – 5:00 pm' },
   { title: 'Sat', body: '10:00 am – 2:00 pm' },
   { title: 'Sun', body: 'Closed' },
  ]);
 },
 'the same hours apart stay apart': () => {
  const split = [open('09:00', '17:00'), closed, open('09:00', '17:00'), closed, closed, closed, closed];
  assert.deepEqual(groupHours(split).map((row) => row.title), ['Mon', 'Tue', 'Wed', 'Thu – Sun']);
 },
 'a closed day beats the week': () => {
  const days = [{ from: '2026-10-27', to: '2026-10-27', note: 'Staff day' }];
  const status = openNow(week, ZONE, at(TUE, '10:00'), days);
  assert.equal(status.open, false);
  assert.equal(status.label, 'Closed today · Staff day');
  assert.deepEqual(status.opens, { day: 'Wed', time: '09:00' });
  assert.equal(openNow(week, ZONE, at(TUE, '10:00'), [{ from: '2026-10-27', to: '2026-10-27', note: '' }]).label, 'Closed today');
  // The day before and the day after are the week's.
  assert.equal(openNow(week, ZONE, at(MON, '10:00'), days).open, true);
  assert.equal(openNow(week, ZONE, at(MON, '18:00'), days).label, 'Closed · opens Wed 9:00 am');
  assert.equal(openNow(week, ZONE, at('2026-10-28', '10:00'), days).open, true);
  assert.equal(openNow(week, ZONE, at(TUE, '10:00')).open, true);
 },
 'a closed span across a weekend': () => {
  const days = [{ from: '2026-10-30', to: '2026-11-02', note: '' }]; // Fri to Mon
  assert.equal(openNow(week, ZONE, at(SAT, '11:00'), days).label, 'Closed today');
  assert.deepEqual(openNow(week, ZONE, at(SAT, '11:00'), days).opens, { day: 'Tue', time: '09:00' });
  assert.equal(openNow(week, ZONE, at('2026-10-29', '16:00'), days).open, true);
  assert.equal(openNow(week, ZONE, at('2026-10-29', '18:00'), days).label, 'Closed · opens Tue 9:00 am');
  assert.equal(openNow(week, ZONE, at('2026-11-03', '10:00'), days).open, true);
 },
 'the site day, not the browser day': () => {
  // 23:30 Monday in Chicago is already Tuesday in UTC.
  const days = [{ from: '2026-10-27', to: '2026-10-27', note: '' }];
  assert.equal(openNow(lateMonday, ZONE, at(MON, '23:30'), days).open, true);
 },
 'the notice lists closures in the next 45 days': () => {
  const days = [
   { from: '2026-10-20', to: '2026-10-25', note: 'past' },
   { from: '2026-10-25', to: '2026-10-26', note: 'Open house' },
   { from: '2026-12-10', to: '2026-12-11', note: 'Merry Christmas' },
   { from: '2026-12-11', to: '2026-12-11', note: 'too far' },
   { from: '2026-11-30', to: '2026-12-02', note: '' },
   { from: '2026-11-09', to: '2026-11-09', note: '' },
  ];
  const said = upcomingClosures(days, ZONE, at(MON, '10:00'));
  assert.deepEqual(said.map((row) => row.words), ['Oct 25 and 26', 'Dec 10 and 11', 'Nov 30 – Dec 2', 'Nov 9']);
  assert.deepEqual(upcomingClosures([{ from: '2026-12-25', to: '2026-12-25', note: 'x' }], ZONE, at(MON, '10:00')), []);
  assert.deepEqual(upcomingClosures(days, '', at(MON, '10:00')), []);
 },
 'special hours replace the week that day': () => {
  const days = [{ from: '2026-10-27', to: '2026-10-27', note: 'Short day', open: '09:00', close: '14:00' }];
  assert.equal(closedOn(days, '2026-10-27'), null, 'special hours are not closed');
  assert.equal(specialOn(days, '2026-10-27').note, 'Short day');
  assert.equal(openNow(week, ZONE, at(TUE, '13:00'), days).label, 'Open until 2:00 pm');
  assert.equal(openNow(week, ZONE, at(TUE, '15:00'), days).label, 'Closed · opens Wed 9:00 am');
  // Monday evening: the next opening is Tuesday's, at Tuesday's own time.
  const later = [{ from: '2026-10-27', to: '2026-10-27', note: '', open: '11:00', close: '14:00' }];
  assert.equal(openNow(week, ZONE, at(MON, '18:00'), later).label, 'Closed · opens Tue 11:00 am');
  assert.deepEqual(upcomingClosures(days, ZONE, at(MON, '10:00')), [], 'not a closure');
 },
 'special days read as lines, soonest first': () => {
  const days = [
   { from: '2026-12-25', to: '2026-12-25', note: 'Christmas' },
   { from: '2026-12-24', to: '2026-12-24', note: 'Christmas Eve', open: '09:00', close: '14:00' },
   { from: '2026-12-30', to: '2027-01-01', note: '' },
   { from: '2026-12-01', to: '2026-12-02', note: 'past' },
  ];
  const now = new Date('2026-12-20T16:00:00Z');
  assert.deepEqual(upcomingSpecialDays(days, ZONE, now).map((day) => day.line), ['Thu Dec 24: 9:00 am – 2:00 pm (Christmas Eve)', 'Closed Fri Dec 25 (Christmas)', 'Closed Wed Dec 30 – Fri Jan 1']);
  const christmas = new Date('2026-12-25T16:00:00Z');
  assert.equal(upcomingSpecialDays(days, ZONE, christmas)[0].line, 'Closed today (Christmas)');
  assert.equal(upcomingSpecialDays(days, ZONE, new Date('2026-12-30T16:00:00Z'))[0].line, 'Closed through Fri Jan 1');
  assert.equal(upcomingSpecialDays(days, ZONE, new Date('2026-12-24T16:00:00Z'))[0].line, 'Today: 9:00 am – 2:00 pm (Christmas Eve)');
  assert.deepEqual(upcomingSpecialDays(days, '', now), []);
 },
 'the header notice: a closure within 7 days': () => {
  const days = [
   { from: '2026-12-24', to: '2026-12-24', note: 'Christmas Eve', open: '09:00', close: '14:00' },
   { from: '2026-12-25', to: '2026-12-25', note: 'Christmas' },
  ];
  assert.equal(closureNotice(days, ZONE, new Date('2026-12-17T16:00:00Z')), '', 'eight days out says nothing');
  assert.equal(closureNotice(days, ZONE, new Date('2026-12-18T16:00:00Z')), 'Closed Fri Dec 25 (Christmas)');
  assert.equal(closureNotice(days, ZONE, new Date('2026-12-25T16:00:00Z')), 'Closed today (Christmas)');
  assert.equal(closureNotice(days, ZONE, new Date('2026-12-26T16:00:00Z')), '');
  assert.equal(closureNotice([days[0]], ZONE, new Date('2026-12-23T16:00:00Z')), '', 'special hours are no closure');
 },
 'the header on a closure day says when it opens again (Jon, 2026-11-28)': () => {
  // Harbour Bakery: Mon–Fri 6:30 am – 5:00 pm, Sat 7:00 am – 5:00 pm, Sun 7:00 am – 4:00 pm.
  const bakery = [...Array(5).fill({ closed: false, open: '06:30', close: '17:00' }), { closed: false, open: '07:00', close: '17:00' }, { closed: false, open: '07:00', close: '16:00' }];
  const days = [{ from: '2026-12-25', to: '2026-12-26', note: 'Christmas' }];
  const christmas = new Date('2026-12-25T16:00:00Z');
  assert.equal(closureNotice(days, ZONE, christmas, 7, bakery), 'Closed today · Open again Sun Dec 27 at 7 am');
  assert.equal(closureNotice(days, ZONE, new Date('2026-12-26T16:00:00Z'), 7, bakery), 'Closed today · Open again Sun Dec 27 at 7 am', 'the second day too');
  assert.equal(closureNotice([{ from: '2026-12-31', to: '2026-12-31', note: '' }], ZONE, new Date('2026-12-31T16:00:00Z'), 7, bakery), 'Closed today · Open again Fri Jan 1 at 6:30 am');
  assert.equal(closureNotice(days, ZONE, new Date('2026-12-19T16:00:00Z'), 7, bakery), 'Closed Fri Dec 25 – Sat Dec 26 (Christmas)', 'before it, the closure itself');
  assert.equal(closureNotice(days, ZONE, christmas), 'Closed through Sat Dec 26 (Christmas)', 'without the week, the closure line');
 },
 'no hours, no lines': () => {
  assert.deepEqual(groupHours([]), []);
 },
};

try {
 for (const [name, check] of Object.entries(cases)) {
  check();
  console.log(`ok  ${name}`);
 }
} catch (error) {
 console.error(`FAIL ${error.message}`);
 process.exit(1);
}

import { z } from 'zod';
import { defineBlock } from '../schema/define.js';
import { WITHOUT, row, timeRowShape, timeRowsField } from '../schema/orchard.js';

// The sage strip of service facts (Doop "Plan your visit", under the hero):
// two to four service-time rows side by side, stacked on a phone.
export default defineBlock({
 type: 'orchard_info_bar',
 label: 'Orchard info strip',
 description: 'A sage strip of two to four facts: when, where, kids, watch online',
 category: 'content',
 icon: 'hours',
 owner: 'The Orchard Church',
 keywords: ['service times', 'info', 'facts', 'when', 'where'],
 without: WITHOUT,
 has_items: true,
 schema: z.object({ rows: z.array(timeRowShape).min(1).max(4).default([]) }),
 fields: [timeRowsField('rows', 'Facts', 4)],
 defaults: {
  rows: [
   row('clock', 'When', 'Sundays at 10 am', 'About 75 to 80 minutes'),
   row('pin', 'Where', '768 Ridgeview Drive', 'McHenry, IL 60050'),
   row('kids', 'Kids', 'Treehouse, birth–8th grade', 'Check in at the Treehouse Desk'),
   row('play', 'Can’t make it?', 'Watch online', 'Live on Facebook at 10 am'),
  ],
 },
 wys: {},
});

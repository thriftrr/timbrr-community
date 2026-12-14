import { z } from 'zod';
import { defineBlock } from '../schema/define.js';

// A location's own page (docs/locations.md § The location page, TIM-99): the
// built-in page design the studio serves at /locations/<slug> on a site with
// two or more locations (its location-pages.js), so every location has a
// page search engines can read without the picker. All of it is drawn on
// the server, on the location's own clock: its name (the page's h1), place,
// address, phone and email, what's there, photo, the week with each day's
// note, special days ahead, and a map. In the browser: open now, today's
// line, and "Make {name} my {word}". Never offered in the tray.
export default defineBlock({
 type: 'location_page',
 label: 'Location page',
 description: 'One location’s page: hours, special days, address, map',
 category: 'dynamic',
 icon: 'location_page',
 needs: 'locations',
 builtin: true,
 loads: ['google_maps'],
 schema: z.object({
  location: z.string().max(48).default(''),
 }),
 fields: [],
 defaults: {},
});

// A page's background art (the studio's page settings, pages.meta.backdrop):
// { on, image }. Whether the page shows background art, and which picture;
// an empty image leaves the choice to the site's blocks (their own drawing,
// or a site-wide picture of theirs). Core blocks draw nothing with it: only a
// site's own blocks whose design has a place for background art read it, from
// the site that useTimbrrSite() gives (`backdrop`). MILK's gutter wall does.
// Anything else, from an older studio too, reads as off.
import { safeSrc } from './timbrr.js';

export function pageBackdrop(value) {
 if (!value || typeof value !== 'object' || value.on !== true) return { on: false, image: '' };
 return { on: true, image: safeSrc(value.image) ?? '' };
}

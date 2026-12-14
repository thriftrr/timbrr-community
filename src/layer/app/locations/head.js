// The tiny script a multi-location site's page head runs before anything is
// drawn (docs/locations.md § Before the first paint): a remembered choice
// (the tb_loc cookie) that is still one of the site's locations goes on
// <html data-loc="…"> at once, so CSS can show the chosen state from the
// first frame (CLS 0). Kept apart from utils/locations.js so the page
// carries only this, not the hours code, on every site.
const SLUG = /^[a-z0-9](?:[a-z0-9-]{0,46}[a-z0-9])?$/;

// The slugs of the site's locations, when it has two or more; else [].
export function locationSlugs(locations) {
 if (!Array.isArray(locations) || locations.length < 2) return [];
 const slugs = locations.map((location) => location?.slug).filter((slug) => typeof slug === 'string' && SLUG.test(slug));
 return slugs.length >= 2 ? slugs : [];
}

// The script itself. Only slugs (plain words and dashes) are written into it.
export function locationHeadScript(slugs) {
 const list = JSON.stringify(slugs.filter((slug) => SLUG.test(slug)));
 return `(function(){try{var m=/(?:^|;\\s*)tb_loc=([a-z0-9-]+)/.exec(document.cookie);if(m&&${list}.indexOf(m[1])>-1)document.documentElement.setAttribute('data-loc',m[1])}catch(e){}})()`;
}

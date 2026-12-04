// Whether a link opens in a new tab. Every link field a block flags
// `link: true` carries a companion `<key>_new_tab` (schema/define.js adds it,
// and the inspector's "Open in a new tab" box beside the link): true or false
// when someone chose, left out when nobody did. Left out, a link to another
// site opens in a new tab, so the page it was on stays where it was; a page
// on this site, an email or a phone number opens in place.
//
//   <a :href="href" v-bind="tabAttrs(href, item.to_new_tab)">
//
// The same helpers are in the studio (shared/utils/new-tab.js), so the box
// shows what the site will do.

export const newTabKey = (key) => `${key}_new_tab`;

export function isOffsite(href) {
 return /^https?:\/\//i.test(String(href ?? '').trim());
}

export function opensNewTab(href, choice) {
 if (choice === true || choice === false) return choice;
 return isOffsite(href);
}

// target and rel for an <a> (or a NuxtLink, which passes them on).
export function tabAttrs(href, choice) {
 return opensNewTab(href, choice) ? { target: '_blank', rel: 'noopener' } : {};
}

// On a dev or staging address, a small note over every page saying it's a
// draft, so nobody takes it for the live site. Written straight into the
// HTML, so a site's own pages get it too. On a page the studio serves, the
// page follows the draft as it's saved (useTimbrrPage) and writes when it
// last changed into #timbrr-preview-when, and " · new branding" into
// #timbrr-preview-brand while the branding there isn't the live one (the
// studio's docs/sites.md, "Branding by stage").
// Someone who came in on a preview link reads when it stops working instead.
// A `quiet` visit (server/utils/preview.js: a guest on a try or outreach
// preview, or the pass that takes its screenshots) gets no note at all, so
// the comment overlay and Edit, which only start from a marked note
// (plugins/review.client.js), never load either: the site is drawn alone.
const STYLE = 'position:fixed;left:50%;bottom:14px;z-index:2147483647;translate:-50% 0;padding:6px 12px;border-radius:999px;background:#1f2a24;color:#fff;font:600 12px/1.3 system-ui,sans-serif;pointer-events:none;white-space:nowrap';
// `data-kind` and `data-review` are for the comment overlay (app/review): on
// a page of the site (not the layer's own /__timbrr pages) it takes this note
// into its toolbar.
const banner = (words, kind = '', review = false) => `<div style="${STYLE}" id="timbrr-preview" role="status"${kind ? ` data-kind="${kind}"` : ''}${review ? ' data-review="1"' : ''}>${words}<span id="timbrr-preview-brand"></span><span id="timbrr-preview-when"></span></div>`;

function linkBanner(link, kind, review) {
 const until = new Date(link?.expiresAt);
 if (Number.isNaN(until.getTime())) return banner('Preview, not live', kind, review);
 const day = until.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
 return banner(`Preview of a draft · link works until ${day}`, kind, review);
}

export default defineNitroPlugin((nitroApp) => {
 nitroApp.hooks.hook('render:html', (html, { event }) => {
  const preview = event.context.timbrrPreview;
  if (!preview) return;
  if (event.context.timbrrPreviewQuiet) return;
  // Comments go on the site's own pages, not on the layer's (/__timbrr/…).
  const review = !String(event.path ?? '').startsWith('/__timbrr');
  const kind = preview.kind === 'staging' ? 'staging' : 'dev';
  html.bodyAppend.push(event.context.timbrrPreviewLink ? linkBanner(event.context.timbrrPreviewLink, kind, review) : banner('Preview, not live', kind, review));
 });
});

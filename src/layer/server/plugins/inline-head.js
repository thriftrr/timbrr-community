import { googleFontsCss, inlineHead, lowerScriptPreloads, preconnectImages } from '../utils/inline-head.js';

// Each drawn page's stylesheets and Google Fonts inline (server/utils/inline-head.js).
// The site's own files are read from its static assets (the ASSETS binding),
// which only change with a deploy, so each is read once per isolate. Without
// the binding (plain Node in development) the links stay as they are.
const assets = new Map(); // href -> css or null
export default defineNitroPlugin((nitroApp) => {
 nitroApp.hooks.hook('render:html', async (html, { event }) => {
  const binding = event.context.cloudflare?.env?.ASSETS;
  if (!binding?.fetch) return;
  const readAsset = (href) => {
   if (!assets.has(href)) {
    assets.set(
     href,
     binding
      .fetch(new Request(`https://assets.local${href}`))
      .then((res) => (res.ok ? res.text() : null))
      .catch(() => null),
    );
   }
   return assets.get(href);
  };
  html.head = await inlineHead(html.head ?? [], { readAsset, readGoogle: (href) => googleFontsCss(href) });
  html.head = lowerScriptPreloads(preconnectImages(html.head, (html.body ?? []).join('')));
 });
});

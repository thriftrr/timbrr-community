// A published page's route says its HTML may be kept for every visitor
// (server/utils/page-cache.js, docs/serving.md "The page cache"). Opt-in: a
// page with a token in its address (a booking, a payment), a member's pages,
// and any page a site adds of its own are drawn every time.
export function useKeepablePage() {
 if (!import.meta.server) return;
 const event = useRequestEvent();
 if (event) event.context.timbrrKeepable = true;
}

// Session recordings of visitors (docs/recordings.md). The page says when the
// owner turned them on, in `data-tb-r` on <html> (composables/page.js), and
// only on a live site's own pages: never on a dev or staging address, a
// preview link, the builder's canvas or a page that sets its own head. With
// no attribute nothing loads; the recorder (app/recordings/record.js) and
// rrweb are separate chunks only a recorded site ever fetches. A visitor with
// Do Not Track or Global Privacy Control on, or a page inside a frame, isn't
// recorded either, and nor is one who said no to a recording banner (the
// `timbrr_rec` cookie): for them not even the recorder is fetched.
import { recordingCookie, recordingSettings } from '../utils/recordings.js';

export default defineNuxtPlugin((nuxtApp) => {
 try {
  const raw = document.documentElement.dataset.tbR;
  if (!raw) return;
  const answer = recordingCookie(document.cookie);
  if (answer === 'no') return;
  if (window !== window.top) return;
  if (navigator.doNotTrack === '1' || navigator.globalPrivacyControl === true) return;
  if (useState('timbrr-preview', () => false).value || document.getElementById('timbrr-preview')) return;
  if (location.pathname.startsWith('/__timbrr/')) return;
  const settings = recordingSettings(JSON.parse(raw));
  if (!settings) return;
  nuxtApp.hook('app:mounted', () => {
   import('../recordings/record.js').then(({ startRecording }) => startRecording({ settings, consent: answer === 'yes', router: nuxtApp.$router, nuxtApp })).catch((error) => console.error('[recordings] the recorder did not start:', error));
  });
 } catch (error) {
  console.error('[recordings] the recorder did not start:', error);
 }
});

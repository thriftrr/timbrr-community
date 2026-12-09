import { defineEventHandler } from 'h3';
import { relayComments } from '../../../utils/comments.js';

// /__timbrr/comments?path=/about: a page's comment threads on a dev or staging
// address (GET), or a new comment (POST). Anywhere else, a 404.
export default defineEventHandler((event) => relayComments(event));

import { defineEventHandler, getRouterParam } from 'h3';
import { relayComments } from '../../../utils/comments.js';

// /__timbrr/comments/<…>: a guest's name, a comment's edit, delete or resolve,
// and its pictures (utils/comments.js has the list). Anywhere else, a 404.
export default defineEventHandler((event) => relayComments(event, String(getRouterParam(event, 'rest') ?? '')));

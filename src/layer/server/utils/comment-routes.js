// The paths the comment overlay may call under /__timbrr/comments, with their
// methods (server/utils/comments.js passes only these on to the studio).
// Here on their own, so scripts/check-review.mjs can read them with no Nuxt.
// What may follow /__timbrr/comments: the list, a guest's name, a comment, its
// resolve, a picture up, a picture back.
export const COMMENT_ROUTES = [
 { path: /^$/, methods: ['GET', 'POST'] },
 { path: /^\/name$/, methods: ['PUT'] },
 { path: /^\/[0-9a-f-]{36}$/, methods: ['PATCH', 'DELETE'] },
 { path: /^\/[0-9a-f-]{36}\/resolve$/, methods: ['POST'] },
 { path: /^\/files$/, methods: ['POST'], raw: true },
 { path: /^\/files\/[A-Za-z0-9]{20}\.(?:png|jpg|webp)$/, methods: ['GET'], raw: true },
];

// The route for what follows /__timbrr/comments ('' for the list), or undefined.
export const commentRoute = (sub) => COMMENT_ROUTES.find((each) => each.path.test(sub));

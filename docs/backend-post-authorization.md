# Backend authorization contract for posts

> The current project is a browser-only demo: accounts, roles, and posts are stored in `localStorage`. Frontend checks improve the experience but are **not a security boundary**. Do not use this demo storage for production authorization. Enforce every rule below on the server after replacing demo identity with a verified session or access token.

## Required role rules

- A normal authenticated user may create a post and edit/delete only a post whose immutable `ownerId` matches their authenticated user ID.
- An admin may **not** create posts, and may not edit, delete, or transfer ownership of a post as though they were its owner.
- A verified admin may moderate another user's post through explicit moderation operations: edit allowed content fields, hide/show, or delete. Moderation edits must preserve `ownerId`, `sellerId`, and original author attribution, and should record `moderatedBy`, timestamp, and changed fields in an audit log.
- Reject unknown roles, missing authentication, and attempts to submit ownership/role fields from client request bodies.

## Endpoint policy to implement

| Operation | Member | Admin |
| --- | --- | --- |
| `POST /posts` | Allow; server assigns owner from session | **403 Forbidden** |
| `PATCH /posts/:id` (owner edit) | Allow only when session user owns post | Reject owner-style edit; use moderation endpoint instead |
| `DELETE /posts/:id` (owner delete) | Allow only when session user owns post | Reject owner-style delete; use moderation endpoint instead |
| `PATCH /admin/posts/:id` (moderation edit) | **403 Forbidden** | Allow only after verifying admin and non-admin-owned target |
| `POST /admin/posts/:id/hide` or `/show` | **403 Forbidden** | Allow; create audit entry |
| `DELETE /admin/posts/:id` | **403 Forbidden** | Allow; create audit entry |

## Server implementation checklist

1. Authenticate the request from a signed, server-verified session/token. Never authorize from a client-supplied `role`, `ownerId`, or `seller` value.
2. In `POST /posts`, check `role === 'user'`; return HTTP `403` for admins before creating a database record. Set `ownerId` from the authenticated principal, ignoring/rejecting a body-supplied owner.
3. In owner edit/delete handlers, require a member role and compare authenticated user ID to the post's stored owner ID.
4. Use separate admin moderation handlers. Whitelist editable content fields (title, category, description, price/free, condition, location, visibility) and exclude owner identity fields from both schema validation and database update statements.
5. Record moderation actor, timestamp, operation and before/after field values in an append-only audit log. Do not silently impersonate the author.
6. Enforce the same rules in database/service logic, not only route visibility or client-side checks; return `401` for unauthenticated and `403` for authenticated but unauthorized requests.
7. Add automated tests asserting that an admin cannot `POST /posts`, cannot use owner edit/delete endpoints, and cannot change ownership through moderation; assert that a member cannot access moderation endpoints and can edit only their own posts.

## Client integration

`src/services/api.js` already throws on non-2xx responses. Once the backend is connected, route all post mutations through authenticated API calls and surface `401/403` responses without falling back to local-only writes. Remove localStorage role/account authorization from production builds.

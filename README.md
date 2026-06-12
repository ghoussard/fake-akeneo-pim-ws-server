# PIM realtime mock server

Local stand-in for the external Akeneo PIM realtime (co-editor presence) Socket.IO
service. Lets you exercise the "connected users" avatars in the PEF locally
(TRUST-441). It trusts whatever identity `/auth` is given — for local UI testing
only, not representative of the real server's auth.

## Run

```bash
cd ~/Workspace/ws-mock
npm install      # first time only
npm start        # listens on :3000 (override with PORT=xxxx)
```

Port 3000 is used because the PIM's local-dev Content Security Policy already
whitelists `http://localhost:3000` / `ws://localhost:3000` in `connect-src`
(also `:8001`). Other ports (e.g. 3001) are blocked by CSP.

## Point the PIM at it

In the worktree root, create `.env.dev.local`:

```
REALTIME_MESSAGES_JWT_URL=http://host.docker.internal:3000
REALTIME_MESSAGES_WEBSOCKET_URL=http://localhost:3000
```

`APP_TENANT_ID` is already `srnt-dev` in `.env.dev`. Then:

```bash
APP_ENV=dev make cache
```

- `REALTIME_MESSAGES_JWT_URL` is called by PHP **inside Docker** → `host.docker.internal`.
- `REALTIME_MESSAGES_WEBSOCKET_URL` is called by the **browser** → `localhost`.

## Verify

Open the same product in PEF V2 in two sessions → each sees the other's avatar.
The server logs every auth, connection, and room membership change.

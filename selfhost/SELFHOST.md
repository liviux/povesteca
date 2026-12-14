# Self-hosting Povesteca

Run the whole app — built SPA, catalog, sharded details, fonts, PWA manifest and RSS/sitemap — on your own machine or NAS.
No Vercel, no accounts, no analytics. The audio streams from the original
sources (Internet Archive, YouTube, direct MP3); the folder reserved for a
local audio mirror is prepared but the mirror itself has not landed yet (see
"Local audio" below).

## Requirements

- Docker with the Compose plugin, or Node.js 20.19+ or 22.12+ to build without
  Docker (the range Vite declares; versions between are unsupported).

## Run with Docker

From the repo root:

```
docker compose -f selfhost/docker-compose.yml up -d --build
```

The app is then on `http://localhost:8080`. Change the host port if 8080 is
taken:

```
POVESTECA_PORT=8090 docker compose -f selfhost/docker-compose.yml up -d
```

To update after pulling new catalog data from upstream, re-run the same command
with `--build`.

## Run without Docker

```
npm install
npm run build
```

Serve `dist/` with any static web server. The server must:

- serve the generated static files (sharded catalog assets under `/assets/`,
  `manifest.webmanifest`, `sitemap.xml`, `feed.xml`) directly when present,
- fall back to `index.html` for unknown paths (the app uses history routing),
- serve `/media/*` with HTTP Range support if you use the local audio mirror,
- return 503 (or anything non-2xx) for `POST/GET /api/ratings` if you don't run
  the ratings backend — the app hides star ratings gracefully.

## HTTPS for casting from the web player

The Cast Web Sender SDK only works from a secure context: an `https://` page,
or `http://localhost`. A plain `http://192.168.x.x` page on your LAN will have
its cast button rejected by the browser.

If you run Tailscale, the simplest fix needs no certificates: Tailscale Serve
gives the machine a real HTTPS certificate at
`https://<machine-name>.<tailnet-name>.ts.net`, reachable only by devices on
your tailnet:

```
tailscale serve --bg --https=443 8080
```

That last number is the port the container publishes on the machine: if you
changed it with `POVESTECA_PORT` above, serve that one instead — the two have to
match. One caveat: the compose file publishes that port on every interface, and
Serve does not close it. On a machine that has a public address, bind the port
to loopback instead — publish it as `"127.0.0.1:${POVESTECA_PORT:-8080}:8080"`
in `docker-compose.yml` (Serve reaches `127.0.0.1` just as well) — or block the
port with the host firewall. Only then does the setup truly expose nothing to
the internet.

Open that HTTPS address from any device on your tailnet (the Tailscale app
signed in), and the web player's cast button works from there. One limit to
know before you count on it: the Cast dialog looks for speakers on the local
network the phone is on, so casting needs phone and speaker on the same Wi-Fi.
Away from home the tailnet still plays every story through the browser — it
just cannot reach the speaker that stayed there.

## Star ratings

Ratings need the serverless function in `api/ratings.js` plus a Redis exposed
as an **Upstash REST API** — the function pipelines commands to it over HTTP
with a bearer token, so a plain `redis://` endpoint does not work. Point
`KV_REST_API_URL` / `KV_REST_API_TOKEN` (or `UPSTASH_REDIS_REST_URL` /
`UPSTASH_REDIS_REST_TOKEN`) at it. Without them the endpoint answers 503
and the app simply doesn't show star counts. For a LAN-only install, turning
ratings off is the right call: they're a shared, global signal, and a personal
instance has one voter.

## Local audio

The `selfhost/media/` directory is mounted read-only into nginx at `/media/`.
It is empty by default and, to be clear, **nothing reads it yet**: the player
plays the catalog's own source URLs, so copying audio files in there does
nothing until the mirror lands. The planned step is a fetch script that
mirrors recordings into this folder plus a player change to prefer the local
copy when one exists; nginx already serves Range requests there, which is what
casting needs.

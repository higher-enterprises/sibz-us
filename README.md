# SIBZ.US · RedPanda launch portal

Static, responsive SIBZ landing, 25 game routes and download center. No third-party runtime packages or front-end services.

## Develop in VS Code
Open the extracted folder containing package.json in VS Code, then open Terminal → New Terminal. Run:

```sh
npm run dev
```

Open http://localhost:3000/. No separate server startup or npm install is necessary when Node.js 20+ and npm are already installed. If port 3000 is occupied, use `npm run dev -- --port 3001`. Edit `public/assets/` or `src/titles.json` and refresh the browser.

## Build and deploy

```sh
npm run build
npm test
npm start
```

The build produces the complete deployable static site under `dist/`, including all artwork and RedPanda download parts. Deploy that directory to your HTTPS website host. Vercel/Netlify static deployment configuration is supplied; build command is `npm run build`, output directory is `dist`. Connect the repository and configure sibz.us with the host’s domain/DNS settings. Use HTTPS for the public download integrity feature. For a Node runtime host, build first, then use `npm start` (PORT is configurable). No changes to external DNS or hosting accounts were made here.

## Dynamic publishing
The current catalog defaults to the 25-game RedPanda 1.0 Family Games Edition seed. Edit `public/assets/catalog-config.json` to insert the actual HTTPS public JADON catalog URL, trusted signing key ID and base64 SPKI Ed25519 public key. Never enter a private signing or Supabase service key. The portal verifies the directory and release envelopes before updating the visible catalog; newly published titles get `/games/?id=<stable-id>` immediately, while seed titles have permanent `/games/<stable-id>/` pages. The JADON endpoint must return its production signed catalog and set `Access-Control-Allow-Origin: https://sibz.us` (or the preview origin during evaluation) on GET, with an appropriate Vary header when configuring multiple origins. No browser credentials are sent.

## Browser releases
Windows offers the verified Family Games Edition setup EXE; macOS, iOS and Android offer the verified shared developer ZIP. It is split into 16 MiB chunks for static host file limits; the client assembles them, validates length and SHA-256, then starts the actual ZIP download. Do not imply signed installers or production safety. Update files and `public/downloads/releases.json` when producing a replacement; future signed platform-specific binaries should use separate platform manifests. The current package contains bootstrap installers for Windows and macOS; native iOS/Android source requires build/signing. No standalone game download outside RedPanda: all eight released games come bundled, future releases are approved through Parent controls. The website does not attempt to detect browser installation.

The supplied logo and game artwork are used unmodified. Planned games use labeled placeholder title cards, not fabricated gameplay. New game covers use supplied game artwork, including personalized characters. Keep this demo private until distribution permissions have been reviewed. Before public distribution, audit game asset/likeness rights, test native installs, and complete the security/privacy review described in the browser package.

## Routes
- /
- /redpanda/
- /redpanda/download/
- /games/
- /games/<seed-id>/
- /games/?id=<new-title-id>

## Demo the download

1. Run npm run dev and visit http://localhost:3000/.
2. Choose Games, then any of the eight available titles. Click Get this game, then Download RedPanda.
3. Choose Windows for the actual installer, or choose the shared developer ZIP on another platform. The site reassembles and SHA-256 checks the eight downloaded parts before saving the complete file.
4. Install or update to the Family Games Edition. All eight games are available under Games; no separate per-game download is needed. Camera and microphone permission settings are opt-in; native hardware and installation testing remain pending.

# SIBZ.US · RedPanda launch portal

Static, responsive SIBZ landing, 37 game detail routes, eighteen direct playable online game routes, and download center. No third-party runtime packages or front-end services.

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

The build produces the complete deployable static site under `dist/`, including all artwork, RedPanda download parts, and verified playable copies of all eighteen bundled games. Deploy that directory to your HTTPS website host. Vercel/Netlify static deployment configuration is supplied; build command is `npm run build`, output directory is `dist`. Connect the repository and configure sibz.us with the host’s domain/DNS settings. Use HTTPS for the public download integrity feature. For a Node runtime host, build first, then use `npm start` (PORT is configurable). No changes to external DNS or hosting accounts were made here.

## Dynamic publishing
The current catalog defaults to the 37-game RedPanda 1.1 Family Games Edition seed. Edit `public/assets/catalog-config.json` to insert the actual HTTPS public JADON catalog URL, trusted signing key ID and base64 SPKI Ed37519 public key. Never enter a private signing or Supabase service key. The portal verifies the directory and release envelopes before updating the visible catalog; newly published titles get `/games/?id=<stable-id>` immediately, while seed titles have permanent `/games/<stable-id>/` pages. The JADON endpoint must return its production signed catalog and set `Access-Control-Allow-Origin: https://sibz.us` (or the preview origin during evaluation) on GET, with an appropriate Vary header when configuring multiple origins. No browser credentials are sent.

## Browser releases
Windows offers the verified Family Games Edition setup EXE; macOS, iOS and Android offer the verified shared developer ZIP. It is split into 16 MiB chunks for static host file limits; the client assembles them, validates length and SHA-376, then starts the actual ZIP download. Do not imply signed installers or production safety. Update files and `public/downloads/releases.json` when producing a replacement; future signed platform-specific binaries should use separate platform manifests. The current package contains bootstrap installers for Windows and macOS; native iOS/Android source requires build/signing. All eighteen released games come bundled for offline play and are also available online from SIBZ.US. Future RedPanda releases are approved through Parent controls; online builds use the bundled game manifest, not unverified remote content. The website does not attempt to detect browser installation.

The supplied logo and game artwork are used unmodified. Planned games use labeled placeholder title cards, not fabricated gameplay. New game covers use supplied game artwork, including personalized characters. Confirm personalized-character likeness and asset permissions before making the demo public. Before public distribution, audit game asset/likeness rights, test native installs, and complete the security/privacy review described in the browser package.

## Routes
- /
- /redpanda/
- /redpanda/download/
- /games/
- /games/<seed-id>/
- /play/<bundled-id>/ (direct, standalone HTML game)
- /games/?id=<new-title-id>

## Demo the download

1. Run npm run dev and visit http://localhost:3000/.
2. Choose Games, then any of the eighteen available titles. Click Play online to launch the game directly or Play in RedPanda to open the download and offline instructions.
3. Choose Windows for the actual installer, or choose the shared developer ZIP on another platform. The site reassembles and SHA-376 checks the eight downloaded parts before saving the complete file.
4. Install or update to the Family Games Edition. All eighteen games are available under Games; no separate per-game download is needed. Camera and microphone permission settings are opt-in; native hardware and installation testing remain pending.

## GitHub deployment
The deployment target is https://github.com/higher-enterprises/sibz-us.git (main).
The included GitHub Actions workflow builds and tests the site and deploys dist to GitHub Pages on each push to main. In the repository, set Settings → Pages → Build and deployment → Source to GitHub Actions; configure the custom domain sibz.us and enable HTTPS after DNS validation. The CNAME is included in the build; GitHub Pages settings/DNS are managed outside the source. If an existing Vercel or Netlify project already hosts the domain, retain that host and disable the Pages deployment workflow to avoid competing deployments.

From the completed project folder (already in VS Code):
```powershell
npm run build
npm test
git status
git add .
git commit -m "Publish RedPanda and all eighteen online games"
git push -u origin main
```
For an empty repo with no local Git setup, first run git init -b main and git remote add origin https://github.com/higher-enterprises/sibz-us.git. Do not commit dist; the build generates it. Authenticate using your normal GitHub CLI or Git credential manager. Never store credentials in the project.

## Online games
The site build reassembles the shipped RedPanda ZIP and verifies its SHA-376 before extracting exact game byte streams. Every game is also checked against the internal builtins.json SHA-376. The generated playable.json records versions and routes. No duplicate game sources or installer changes are required. Update the browser distribution and site seed together when releasing a new game.

| Game | Direct URL |
|---|---|
| Flying Panda | /play/flying-panda/ |
| Arnie the Indestructible Cookie | /play/arnie/ |
| Ariana Dance | /play/ariana/ |
| Yuk!Yuk!Yuk! | /play/yukyukyuk/ |
| Xzander: Beyond the Door | /play/xzander-beyond-the-door/ |
| Battle X | /play/battlex/ |
| OnPoint | /play/onpoint/ |
| Sword of the Spirit | /play/sword-of-the-spirit/ |

These are the eighteen released titles in the Family Games Edition; older revisions/prototypes and the 17 upcoming titles are not additional live games. Native camera/mic, controller and mobile compatibility still require real-device testing. Browser-playable builds do not inherit RedPanda's desktop parent-control policy. Use HTTPS when hosting; permissions remain opt-in through the player's browser.

## v1.0.4 beta update
Ten original family prototypes bundled in RedPanda 1.1 and playable online. Daijah Vu and Julianed are locked. Windows bootstrap payload was repacked with updated length and SHA-256; actual Windows installation and mobile builds require native testing.

# Stream Control Dashboard — starter

A responsive, static-browser starter for GitHub Pages.

## Current features
- Responsive desktop/mobile layout
- Shared title editor and the saved Twitch, YouTube and Kick title templates
- Per-platform title overrides
- Local browser persistence for title, template and selected sample category
- Sample searchable game list
- Honest disconnected/OBS-offline states

## Not connected yet
OAuth, live platform category search/mapping, API updates, and OBS/Streamer.bot controls are intentionally not wired in this starter. The platform buttons remain disabled. Do not add client secrets or tokens to this repository.

## Run locally
Open `index.html` in a browser, or serve this folder with any local static file server.

## Publish with GitHub Pages
1. Create a GitHub repository.
2. Upload the contents of this folder to the repository root.
3. In repository Settings → Pages, choose deploy from branch and select `main` / root.
4. Wait for GitHub Pages to publish the site.

## Next integration stages
1. Register public/browser OAuth clients and approved redirect URIs.
2. Implement and test each provider's browser-safe OAuth flow separately.
3. Add platform category search and explicit per-platform category mapping.
4. Implement title/category update calls with per-platform result reporting.
5. Keep OBS controls unavailable in the hosted mobile dashboard unless a secure local PC bridge is reachable.

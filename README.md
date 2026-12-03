# PAG21

Lightweight Codeforces practice sheet. No build step or dependencies.

## Run it
Browsers block `fetch` on `file://`, so serve the folder:

    cd PAG21
    python -m http.server 8000

Then open http://localhost:8000.

Deploys as-is to GitHub Pages, Netlify or Vercel (static hosting).

## Edit the problems
Edit `problems.json` only. Each entry:

    {"id":"1744C","title":"Traffic Light","rating":1000,"topic":"Two Pointers"}

- `id` = contestId + index; the Codeforces link is built from it automatically.
- Optional `"url"` overrides the link (e.g. gym or non-standard problems).
- Levels/sections appear automatically from the distinct `rating` values.
- Keep `id`s stable: progress is stored in each user's browser by `id`.

## Appearance
Use the button in the top-right corner to switch between light and dark mode. The preference is saved in this browser. Dark mode is the default for a first-time visitor.

## Codeforces auto-tick
Enter your public Codeforces handle and click Connect. PAG21 reads public submissions from the Codeforces API (`user.status`) and ticks matching problems with an accepted (`OK`) verdict.

- No Codeforces password or login token is requested.
- While connected, checkboxes are controlled by Codeforces submissions.
- PAG21 syncs on connection, page load, when returning to the tab, and periodically while the page is open.
- Click Sync to request an immediate update.
- Disconnect to return to manual ticking.

Progress and the connected handle are stored in this browser's local storage. They are not shared between browsers or devices.

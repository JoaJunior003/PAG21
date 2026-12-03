# PAG21

Lightweight Codeforces practice sheet. No build step, no dependencies.

## Run it
Browsers block `fetch` on `file://`, so serve the folder:

    cd pag21
    python -m http.server 8000     # then open http://localhost:8000

Deploys as-is to GitHub Pages, Netlify or Vercel (static hosting).

## Edit the problems
Edit `problems.json` only. Each entry:

    {"id":"1744C","title":"Traffic Light","rating":1000,"topic":"Two Pointers"}

- `id` = contestId + index; the Codeforces link is built from it automatically.
- Optional `"url"` overrides the link (e.g. gym or non-standard problems).
- Levels/sections appear automatically from the distinct `rating` values.
- Keep `id`s stable: progress is stored in each user's browser by `id`.

## Files
- `index.html` structure · `style.css` dark theme + mobile layout · `app.js` logic · `problems.json` data

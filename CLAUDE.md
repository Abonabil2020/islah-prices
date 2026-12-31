# CLAUDE.md: Islah price list (أسعار الخدمات)

- Reply to the owner in short Egyptian Arabic. Never infer prices; ask. Do not push before the owner approves.
- **This repo is public. Never commit prices**, price lists (xlsx/pdf/json), or passwords.
- GitHub Pages serves the repo root. `app.js` is generated: edit `src/`, then `npm install && npm run build`.
- `src/app.js` UI, `src/fb.js` Firebase backend, `src/demo.js` in-memory demo with fake prices, `src/search.js` Arabic search and price maths, `src/print.js` A4 price list.
- Radiology names are `Arabic · English · view`; two codes `right / left` go in `c`. Items sharing the Arabic name and having a view render as one card and one print row.
- Firebase project `islah-prices` (europe-west1). Usernames map to `<user>@islah.clinic`.
- Data: `staff/{uid}` {name,user,role: admin|staff,active}, `catalog/{id}` {n name, c code, s section, p price id, o order, off}, `prices/{pid}`, `changes/{id}` audit trail, `lastChange`, `log/{id}`.
- Services sharing a code share one price id. Service names stay as written even when the price in the name differs from the current price.
- Staff can read one price at a time. Only admins and staff with `print: true` can read the whole `prices` node (needed to print the list). Every price write must carry a matching `changes` entry (enforced by `database.rules.json`).
- Never use Import JSON at the database root: it wipes everything.

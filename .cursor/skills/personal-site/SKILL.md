---
name: personal-site
description: Overview of Sid's personal site (heyitssid.com) — where everything lives, site-wide settings in site.config.ts, style rules, and how to preview and publish. Use for any change to the site (about text, links, email, location, nav, theme, styling) and read it before using the add-project, add-page or writing skills.
---

# Personal site (heyitssid.com)

- **Code:** this repo, `sid-081205/personal-site` on GitHub, branch `main`. Next.js 16 App Router, React 19, plain CSS (no Tailwind, no MDX).
- **Hosting:** Vercel project `siddy-s-projects/personal-site`. Every push to `main` deploys to production in about a minute.
- **Domain:** `heyitssid.com` (DNS on Cloudflare: `A @ 76.76.21.21`, `CNAME www cname.vercel-dns.com`, both DNS only / grey cloud).

## Where things live

```
site.config.ts          Site-wide settings (below)
app/page.tsx            About page: intro text, coffee link, footer links, location
app/layout.tsx          Shell, theme script (dark by default), page transition
app/belief-web.tsx      "Web of belief" pixel network behind the whole window on screens ≥1000px; the nav + main form one solid block (BLOCK) that eases to its new size on page changes and bulldozes nodes out into spaced rows (each node keeps its 3 nearest links, so a push doesn't fill in solid), with no outline; nodes favour the right of the page over the space below it, nothing is drawn above the text or in the upper-left; nodes stay spaced (2 links, minimum gap) so the web doesn't crumple; pushes do not light nodes up; a shorter page leaves the gap and a few nodes fade into it; links never cross it; node-count slider bottom right (colours from --paper/--ink)
app/globals.css         All styles; mobile rules sit in the @media (max-width: 720px) block
app/<page>/page.tsx     One folder per page; app/_name/ folders are hidden pages
content/projects.ts     Projects list (see add-project skill)
content/books.ts        Bookshelf data (page currently hidden)
lib/substack.ts         Pulls writing from the Substack feed (see writing skill)
public/                 Images (avatar is public/sid-cartoon.png)
```

## site.config.ts

| Field | Used for |
|---|---|
| `name`, `description` | Header name, page titles, meta description |
| `url` | Canonical URL and RSS links (`https://heyitssid.com`) |
| `email` | Footer "Email" (Gmail compose) and "Say hi" (mailto, subject `Hi!`) |
| `location` | "Currently in …" on the about page before the first `locationSchedule` date; the name re-scrambles every 10s |
| `locationSchedule` | Dated places (`{ from: "YYYY-MM-DD", place }`); each applies from its date until the next. Picked by the visitor's local date in the browser (`lib/location.ts`), and the about page revalidates hourly, so no redeploy is needed when a date passes |
| `substack`, `github` | Writing feed / "Read more on Substack"; "See more on GitHub" on projects |
| `links` | Footer links on the about page, in order |
| `nav` | Nav entries, in order; commented-out entries are hidden pages |

## Style rules

- Minimal, black and white, dark mode by default (light via the ☀ toggle). Colours are CSS variables at the top of `globals.css`; dark values are under `html[data-theme="dark"]`.
- Body is Inter 14px (15px on phones) in a 480px column. Section pages open with `<h2 className="page-title">`, optionally followed by `<p className="page-intro">`.
- Every page shares the same left text edge and the same gaps between title, intro and list. Reuse existing classes rather than adding new spacing.
- Lists of links use the hover overlay pattern (`.post-list > a`, `a.project`): grey panel fades in, siblings dim. Hover effects go inside `@media (hover: hover)` so they don't stick on touchscreens.
- Use the user's wording for any copy verbatim. Never invent content (books, projects, dates); ask instead.

## Preview and publish

1. `npm run build` (must pass; it also catches type errors).
2. Optional local preview: `npx next start -p 3007`, then open http://localhost:3007. Check phone width too (390px).
3. `git add -A && git commit -m "<what changed>" && git push`.
4. Wait about a minute (`vercel ls personal-site` shows `Ready`), then confirm the change on https://heyitssid.com, e.g. `curl -s https://heyitssid.com/<page> | grep "<new text>"`.

---
name: writing
description: How writing works on Sid's personal site — posts are pulled automatically from Substack (sid081205.substack.com), with optional local Markdown posts. Use when the user asks about a new or missing post, the writing page, post formatting, or adding a post that isn't on Substack.
---

# Writing

## Substack posts (automatic)

Publishing on Substack is all that's needed. `lib/substack.ts` fetches `https://sid081205.substack.com/feed`, cleans the HTML (removes subscribe buttons and other Substack UI, renders LaTeX with KaTeX, rewrites embedded posts) and the writing page lists posts newest first.

- The writing list, post pages and `/rss.xml` revalidate hourly, so a new post appears within an hour. A new post's page is generated the first time someone opens it.
- To show a post immediately, redeploy: `vercel --prod` (or push any commit).
- Each post's slug is the last part of its Substack URL; the page is `/writing/<slug>` and ends with a "Read on Substack" link.
- The Substack RSS feed only carries recent posts (about 20), so very old posts drop off the list once there are more than that.
- If a post renders badly (stray Substack widgets, broken images or embeds), fix it in `clean()` in `lib/substack.ts` so the fix applies to every post.

## Local posts (optional)

For writing that isn't on Substack, add `content/writing/<slug>.md`:

```md
---
title: my post
date: 2026-12-15
description: One line.
---

Markdown body.
```

Local posts are merged with Substack posts by date. If a local post has the same slug as a Substack post, the local one wins. Files starting with `_` are ignored (use this for drafts). Publish and verify as in the personal-site skill.

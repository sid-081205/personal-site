---
name: add-page
description: Add a new page to Sid's personal site, or hide / unhide an existing one (bookshelf and sidequests are currently hidden). Use when the user wants a new section, page or nav item, or to show or hide a page.
---

# Add, hide or unhide a page

## Add a page

1. Create `app/<slug>/page.tsx`, following an existing page (e.g. `app/projects/page.tsx`):

   ```tsx
   export const metadata = { title: "Reading" };

   export default function Reading() {
     return (
       <article>
         <h2 className="page-title">Reading</h2>
         <p className="page-intro">One line in the user's words (optional).</p>
         {/* content */}
       </article>
     );
   }
   ```

2. If the page lists data, put the data in `content/<slug>.ts` and map over it. Reuse the list styles: `.post-list` rows (title, line, right-hand text) or `.projects` with `a.project` (name and description with the hover overlay).
3. Add `{ label: "<slug>", href: "/<slug>" }` to `nav` in `site.config.ts` at the position the user wants. Labels are lowercase.
4. Build, check desktop and 390px phone width, then publish and verify as in the personal-site skill.

## Hide or unhide a page

Hide a page without deleting it:

1. Rename its folder from `app/<slug>` to `app/_<slug>`. Next.js doesn't route folders starting with `_`, so the URL returns 404.
2. Comment out its entry in `nav` in `site.config.ts`.

To unhide, rename the folder back and uncomment the nav entry. Bookshelf (`app/_bookshelf`, data in `content/books.ts`) and sidequests (`app/_sidequests`) are hidden this way now.

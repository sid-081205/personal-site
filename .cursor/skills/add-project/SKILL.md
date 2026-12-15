---
name: add-project
description: Add, edit, reorder or remove a project on the Projects page of Sid's personal site. Use when the user mentions a new project, a project description, or changing the projects list.
---

# Add or edit a project

Projects live only in `content/projects.ts`, an array rendered in order by `app/projects/page.tsx`:

```ts
{
  name: "macro",                                   // lowercase, as the user writes it
  href: "https://github.com/sid-081205/macro",     // where clicking the row goes
  description: "Calorie / workout tracking app that sends money to your friend if you're not consistent.",
},
```

1. Ask for the name, link and one-line description if the user hasn't given them. Use their description verbatim, with a capital first letter and a full stop.
2. Add the entry at the position the user wants (new projects go first unless told otherwise). To remove a project, delete its entry.
3. Don't add placings, awards or tech stacks; the page shows name, link and description only.
4. Publish and verify as in the personal-site skill.

The hover overlay, ↗ arrow and "See more on GitHub" link come from the page and CSS, so a new entry needs no styling.

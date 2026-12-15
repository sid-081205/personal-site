export const site = {
  name: "Siddharth Gianchandani",
  description: "Writing, projects and books by Siddharth Gianchandani.",
  url: "https://heyitssid.com",
  email: "siddharthg0812@gmail.com",
  location: "Delhi",
  // Each entry applies from its date (visitor's local day) until the next one.
  locationSchedule: [
    { from: "2026-12-30", place: "London" },
    { from: "2027-03-28", place: "Dubai" },
    { from: "2027-04-06", place: "London" },
  ],
  substack: "https://sid081205.substack.com",
  github: "https://github.com/sid-081205",
  links: [
    { label: "LinkedIn", href: "https://www.linkedin.com/in/sid0812/" },
    { label: "GitHub", href: "https://github.com/sid-081205" },
    { label: "Substack", href: "https://sid081205.substack.com" },
  ],
  nav: [
    { label: "about", href: "/" },
    { label: "writing", href: "/writing" },
    { label: "projects", href: "/projects" },
    // Hidden for now; restore with app/_bookshelf and app/_sidequests renamed back.
    // { label: "bookshelf", href: "/bookshelf" },
    // { label: "sidequests", href: "/sidequests" },
  ],
};

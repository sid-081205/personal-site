import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { marked } from "marked";
import { getSubstackPosts } from "./substack";

const dir = path.join(process.cwd(), "content/writing");

export type Post = {
  slug: string;
  title: string;
  date: string;
  description: string;
  html: string;
  source?: string;
};

function getLocalPosts(): Post[] {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".md") && !f.startsWith("_"))
    .map((f) => {
      const { data, content } = matter(fs.readFileSync(path.join(dir, f), "utf8"));
      return {
        slug: f.replace(/\.md$/, ""),
        title: data.title,
        date: new Date(data.date).toISOString().slice(0, 10),
        description: data.description ?? "",
        html: marked.parse(content, { async: false }),
      };
    });
}

export async function getPosts(): Promise<Post[]> {
  const local = getLocalPosts();
  const substack = await getSubstackPosts();
  const slugs = new Set(local.map((p) => p.slug));
  return [...local, ...substack.filter((p) => !slugs.has(p.slug))].sort((a, b) =>
    b.date.localeCompare(a.date),
  );
}

export async function getPost(slug: string) {
  return (await getPosts()).find((p) => p.slug === slug);
}

export function formatDate(iso: string) {
  return new Date(iso + "T00:00:00Z").toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

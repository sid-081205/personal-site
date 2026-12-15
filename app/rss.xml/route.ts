import { Feed } from "feed";
import { getPosts } from "@/lib/posts";
import { site } from "@/site.config";

export const revalidate = 3600;

export async function GET() {
  const posts = await getPosts();
  const feed = new Feed({
    title: site.name,
    description: site.description,
    id: site.url,
    link: site.url,
    language: "en",
    copyright: `All rights reserved ${new Date().getFullYear()}, ${site.name}`,
    updated: posts[0] ? new Date(posts[0].date) : new Date(),
    author: { name: site.name, email: site.email, link: site.url },
  });

  for (const post of posts) {
    const url = `${site.url}/writing/${post.slug}`;
    feed.addItem({
      title: post.title,
      id: url,
      link: url,
      date: new Date(post.date),
      description: post.description,
      content: post.html,
    });
  }

  return new Response(feed.rss2(), {
    headers: { "Content-Type": "application/rss+xml; charset=utf-8" },
  });
}

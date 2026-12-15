import * as cheerio from "cheerio";
import { XMLParser } from "fast-xml-parser";
import katex from "katex";
import { site } from "@/site.config";
import type { Post } from "./posts";

type Item = {
  title: string;
  link: string;
  description?: string;
  pubDate: string;
  "content:encoded": string;
};

export async function getSubstackPosts(): Promise<Post[]> {
  const res = await fetch(`${site.substack}/feed`, { next: { revalidate: 3600 } });
  if (!res.ok) return [];

  const xml = await res.text();
  const parsed = new XMLParser({ cdataPropName: false }).parse(xml);
  const items: Item[] = [parsed.rss.channel.item ?? []].flat();

  return items.map((item) => ({
    slug: new URL(item.link).pathname.split("/").pop()!,
    title: String(item.title).trim(),
    date: new Date(item.pubDate).toISOString().slice(0, 10),
    description: item.description ?? "",
    html: clean(item["content:encoded"]),
    source: item.link,
  }));
}

function clean(html: string) {
  const $ = cheerio.load(html, null, false);

  $(".image-link-expand, .button-wrapper, .subscription-widget-wrap, .native-video-embed").remove();

  $(".latex-rendered").each((_, el) => {
    const expr = JSON.parse($(el).attr("data-attrs") ?? "{}").persistentExpression ?? "";
    $(el).replaceWith(
      `<div class="math">${katex.renderToString(expr, { displayMode: true, throwOnError: false })}</div>`,
    );
  });

  $(".embedded-post-wrap").each((_, el) => {
    const { url, title, publication_name } = JSON.parse($(el).attr("data-attrs") ?? "{}");
    $(el).replaceWith(
      `<p class="embed"><a href="${url}" target="_blank">${title}</a><span>${publication_name ?? ""}</span></p>`,
    );
  });

  $("a[href]").each((_, el) => {
    const href = $(el).attr("href")!;
    if (href.startsWith("http")) $(el).attr("target", "_blank");
  });

  $("img").attr("loading", "lazy").removeAttr("width").removeAttr("height");

  return $.html();
}

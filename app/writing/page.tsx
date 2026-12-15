import Link from "next/link";
import { formatDate, getPosts } from "@/lib/posts";
import { site } from "@/site.config";

export const metadata = { title: "Writing" };
export const revalidate = 3600;

export default async function Writing() {
  const posts = await getPosts();

  return (
    <article className="post-list">
      <h2 className="page-title">Writing</h2>
      <p className="page-intro">
        I like writing on philosophy, intelligence and society. I also like doing little data
        experiments with big ideas.
      </p>
      {posts.map((p) => (
        <Link key={p.slug} href={`/writing/${p.slug}`}>
          <h2>{p.title}</h2>
          <span className="rule" aria-hidden />
          <time dateTime={p.date}>{formatDate(p.date)}</time>
        </Link>
      ))}
      <p className="read-more">
        <a href={site.substack} target="_blank">
          Read more on Substack
        </a>
      </p>
    </article>
  );
}

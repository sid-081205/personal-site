import { notFound } from "next/navigation";
import { formatDate, getPost, getPosts } from "@/lib/posts";
import "katex/dist/katex.min.css";

type Props = { params: Promise<{ slug: string }> };

export const revalidate = 3600;

export async function generateStaticParams() {
  return (await getPosts()).map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Props) {
  const post = await getPost((await params).slug);
  return post ? { title: post.title, description: post.description } : {};
}

export default async function PostPage({ params }: Props) {
  const post = await getPost((await params).slug);
  if (!post) notFound();

  return (
    <article>
      <header className="post-header">
        <h1>{post.title}</h1>
        <time dateTime={post.date}>{formatDate(post.date)}</time>
      </header>
      <div className="prose" dangerouslySetInnerHTML={{ __html: post.html }} />
      {post.source && (
        <p className="source">
          <a href={post.source} target="_blank">
            Read on Substack
          </a>
        </p>
      )}
    </article>
  );
}

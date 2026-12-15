import { books } from "@/content/books";

export const metadata = { title: "Bookshelf" };

export default function Bookshelf() {
  return (
    <article className="post-list">
      <h2 className="page-title">Bookshelf</h2>
      <p className="page-intro">
        I like to read books that teach me about the human condition. I plan to leave reviews to
        keep myself accountable.
      </p>
      {books.map((b) => {
        const row = (
          <>
            <h2>
              <cite>{b.title}</cite>
            </h2>
            <span className="rule" aria-hidden />
            <span className="author">{b.author}</span>
          </>
        );
        return b.href ? (
          <a key={b.title} href={b.href} target="_blank" rel="noopener noreferrer">
            {row}
          </a>
        ) : (
          <div key={b.title} className="row">
            {row}
          </div>
        );
      })}
    </article>
  );
}

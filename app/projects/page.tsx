import { projects } from "@/content/projects";

export const metadata = { title: "Projects" };

export default function Projects() {
  return (
    <article>
      <h2 className="page-title">Projects</h2>
      <ul className="projects">
        {projects.map((p) => (
          <li key={p.name}>
            <a href={p.href} target="_blank">
              {p.name}
            </a>
            <p>{p.description}</p>
          </li>
        ))}
      </ul>
    </article>
  );
}

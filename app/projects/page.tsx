import { projects } from "@/content/projects";
import { site } from "@/site.config";

export const metadata = { title: "Projects" };

export default function Projects() {
  return (
    <article>
      <h2 className="page-title">Projects</h2>
      <ul className="projects">
        {projects.map((p) => (
          <li key={p.name}>
            <a className="project" href={p.href} target="_blank">
              <span className="project-name">
                {p.name}
                <span className="arrow" aria-hidden>
                  ↗
                </span>
              </span>
              <p>{p.description}</p>
            </a>
          </li>
        ))}
      </ul>
      <p className="read-more">
        <a href={site.github} target="_blank">
          See more on GitHub
        </a>
      </p>
    </article>
  );
}

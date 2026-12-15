import { site } from "@/site.config";

export const metadata = { title: "Sidequests" };

const gmailCompose = `https://mail.google.com/mail/?view=cm&fs=1&to=${site.email}`;

export default function Sidequests() {
  return (
    <article>
      <h2 className="page-title">Sidequests</h2>
      <ul className="projects sidequests">
        <li>
          <h3>Piano</h3>
          <p>
            I&apos;ve been playing piano for the past 10 years and I competed in competitions. Now, I
            try to play with bands and whatever gig I can find. Some of my playing is{" "}
            <a href="https://www.youtube.com/@siddharthgianchandani2920/videos" target="_blank">
              here
            </a>
            .
          </p>
        </li>
        <li>
          <h3>Cycling</h3>
          <p>
            In January 2026, I decided to cycle with my friend on a rented Brompton from London to
            Cambridge. Since then, I&apos;ve made trips to Oxford, Brighton, and Windsor. If
            you&apos;re interested in a longer trip,{" "}
            <a href={gmailCompose} target="_blank">
              hit me up
            </a>
            .
          </p>
        </li>
        <li>
          <h3>Salsa (not very well)</h3>
        </li>
      </ul>
    </article>
  );
}

import Link from "next/link";
import { site } from "@/site.config";
import { placeOn } from "@/lib/location";
import { Location } from "./location";

export const revalidate = 3600;

const gmailCompose = `https://mail.google.com/mail/?view=cm&fs=1&to=${site.email}`;
const hiMail = `mailto:${site.email}?subject=Hi%21`;

export default function About() {
  return (
    <article className="about">
      <p>
        Hey, I&apos;m Sid. I study at the{" "}
        <a href="https://www.lse.ac.uk" target="_blank">
          LSE
        </a>{" "}
        where I run the{" "}
        <a href="https://mindandmachines.co.uk" target="_blank">
          philosophy of AI group
        </a>
        . I&apos;ve worked in venture capital, data science and I like{" "}
        <Link href="/writing">writing</Link> on cool topics. Currently, I&apos;m trying to build epistemic
        models of intelligent agency for my dissertation.
      </p>
      <p>
        Wanna chat? Say <a href={hiMail}>hi</a>.
      </p>
      <hr />
      <div className="socials">
        <a href={gmailCompose} target="_blank">
          Email
        </a>
        {site.links.map(({ label, href }) => (
          <a key={label} href={href} target={href.startsWith("/") ? undefined : "_blank"}>
            {label}
          </a>
        ))}
        <Location initial={placeOn(new Date())} />
      </div>
    </article>
  );
}

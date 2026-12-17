"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { site } from "@/site.config";

export function Header() {
  const pathname = usePathname();
  const [theme, setTheme] = useState<"light" | "dark" | null>(null);

  useEffect(() => {
    const stored = localStorage.getItem("theme");
    const next = stored === "light" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    setTheme(next);
  }, []);

  function toggle() {
    const next = theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    localStorage.setItem("theme", next);
    setTheme(next);
  }

  const Name = pathname === "/" ? "h1" : "p";

  return (
    <header className="site-header">
      <Link className="identity" href="/">
        <img className="avatar" src="/sid-cartoon.png" width={36} height={36} alt="" />
        <Name className="name">{site.name}</Name>
      </Link>
      <button
        className="theme-toggle"
        type="button"
        onClick={toggle}
        aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
        aria-pressed={theme === "dark"}
        hidden={theme === null}
      >
        {"\u2600\uFE0E"}
      </button>
    </header>
  );
}

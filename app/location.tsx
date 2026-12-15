"use client";

import { useEffect, useState } from "react";
import { site } from "@/site.config";

const glyphs = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";

export function Location() {
  const place = site.location;
  const [shown, setShown] = useState(place);

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      const settled = Math.floor(frame / 3);
      setShown(
        [...place]
          .map((c, i) => (i < settled || c === " " ? c : glyphs[Math.floor(Math.random() * glyphs.length)]))
          .join(""),
      );
      frame++;
      if (settled < place.length) {
        timer = setTimeout(tick, 40);
      } else {
        frame = 0;
        timer = setTimeout(tick, 10000);
      }
    };
    timer = setTimeout(tick, 900);
    return () => clearTimeout(timer);
  }, [place]);

  return (
    <span className="location">
      <span className="location-dot" aria-hidden />
      <span className="location-label">Currently in&nbsp;</span>
      <span className="place">{shown}</span>
    </span>
  );
}

import type { Metadata } from "next";
import { ViewTransition } from "react";
import { Inter } from "next/font/google";
import { site } from "@/site.config";
import { BeliefWeb } from "./belief-web";
import { Header } from "./header";
import { Nav } from "./nav";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: { default: site.name, template: `%s · ${site.name}` },
  description: site.description,
  metadataBase: new URL(site.url),
  alternates: { types: { "application/rss+xml": "/rss.xml" } },
};

const themeScript = `(function(){var d=document.documentElement;var t="dark";try{t=localStorage.getItem("theme")||t}catch(e){}d.dataset.theme=t;d.classList.add("first-load");setTimeout(function(){d.classList.remove("first-load")},2400)})()`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="dark" className={inter.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <div className="layout">
          <div className="shell">
            <Nav />
            <main>
              <Header />
              <ViewTransition name="crossfade" update="auto" share="auto">
                <div>{children}</div>
              </ViewTransition>
            </main>
          </div>
          <BeliefWeb />
        </div>
      </body>
    </html>
  );
}

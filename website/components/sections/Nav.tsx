"use client";

import { useEffect, useState } from "react";
import type { Dict, Lang } from "@/lib/i18n";
import { Pill, Segmented } from "../ui/controls";
import { Logo } from "../ui/Logo";

export function LangSwitch({ t, lang, onLang, night }: { t: Dict; lang: Lang; onLang: (l: Lang) => void; night: boolean }) {
  return (
    <Segmented
      small
      night={night}
      label={t.nav.language}
      value={lang}
      onChange={onLang}
      options={[
        { value: "en", label: "EN", aria: "English", lang: "en" },
        { value: "ro", label: "RO", aria: "Română", lang: "ro" },
        { value: "de", label: "DE", aria: "Deutsch", lang: "de" },
      ]}
    />
  );
}

/** Translucent bar that takes the ground of whatever section is under it. */
export function Nav({ t }: { t: Dict }) {
  const [night, setNight] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    let frame = 0;
    const read = () => {
      frame = 0;
      const under = document.elementsFromPoint(8, 26).find((el) => el.closest("[data-ground]"));
      setNight(under?.closest("[data-ground]")?.getAttribute("data-ground") === "night");
      setScrolled(window.scrollY > 8);
    };
    const onScroll = () => {
      frame ||= requestAnimationFrame(read);
    };
    read();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  const links = [
    ["#air", t.nav.air],
    ["#water", t.nav.water],
    ["#proof", t.nav.proof],
    ["#savings", t.nav.savings],
    ["#colours", t.nav.colours],
  ] as const;

  return (
    <header className={`fixed inset-x-0 top-0 z-50 ${night ? "text-snow" : "text-ink"}`}>
      <div
        aria-hidden
        className={`absolute inset-0 backdrop-blur-xl backdrop-saturate-150 transition-[background-color,box-shadow] duration-300 ${
          night ? "bg-night/72" : "bg-paper/75"
        } ${scrolled ? (night ? "shadow-[0_1px_0_rgb(255_255_255/0.08)]" : "shadow-[0_1px_0_rgb(0_0_0/0.07)]") : ""}`}
      />
      <nav className="wrap relative grid h-[3.25rem] grid-cols-[1fr_auto_1fr] items-center gap-5" aria-label="Canary">
        <a href="#top" aria-label={t.nav.home} className="hit justify-self-start no-underline">
          <Logo className="block h-8 w-auto" />
        </a>
        <ul className="hidden items-center gap-7 md:flex">
          {links.map(([href, label]) => (
            <li key={href}>
              <a
                href={href}
                className={`text-[0.8125rem] no-underline transition-colors duration-150 ${
                  night ? "text-snow-2 hover:text-snow" : "text-ink-2 hover:text-ink"
                }`}
              >
                {label}
              </a>
            </li>
          ))}
        </ul>
        <div className="col-start-3 justify-self-end">
          <Pill small href="#pilot">
            {t.nav.pilot}
          </Pill>
        </div>
      </nav>
    </header>
  );
}

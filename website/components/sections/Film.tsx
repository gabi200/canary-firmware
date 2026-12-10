"use client";

import { useEffect, useRef, useState } from "react";
import type { Dict, Lang } from "@/lib/i18n";

/** A muted preview loops while in view; one tap swaps in the full film with sound, in the same frame. */
export function Film({ t, lang, calm }: { t: Dict; lang: Lang; calm: boolean }) {
  const f = t.film;
  const frame = useRef<HTMLDivElement>(null);
  const preview = useRef<HTMLVideoElement>(null);
  const film = useRef<HTMLVideoElement>(null);
  // A pause the visitor chose sticks when they scroll back.
  const held = useRef(false);
  const [looping, setLooping] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const box = frame.current;
    if (!box) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) {
          preview.current?.pause();
          film.current?.pause();
        } else if (!open && !calm && !held.current) {
          preview.current?.play().catch(() => {});
        }
      },
      { threshold: 0.35 },
    );
    io.observe(box);
    return () => io.disconnect();
  }, [calm, open]);

  const toggle = () => {
    const v = preview.current;
    if (!v) return;
    held.current = !v.paused;
    if (v.paused) v.play().catch(() => {});
    else v.pause();
  };

  // play() stays inside the click so browsers allow sound.
  const watch = () => {
    const v = film.current;
    if (!v) return;
    preview.current?.pause();
    setOpen(true);
    v.play().catch(() => {});
    v.focus();
  };

  return (
    <section id="film" data-ground="paper" className="section min-h-0 bg-mist">
      <div className="wrap">
        <h2 className="headline mx-auto max-w-[16ch] text-center">{f.title}</h2>
        <div className="relative mt-12 md:mt-16">
          <div
            ref={frame}
            className="relative overflow-hidden rounded-[22px] bg-night"
          >
            <video
              ref={preview}
              src="/media/canary-trailer.mp4"
              poster="/media/canary-trailer.webp"
              muted
              loop
              playsInline
              preload="none"
              aria-hidden
              onPlay={() => setLooping(true)}
              onPause={() => setLooping(false)}
              className={`block aspect-video w-full object-cover transition-opacity duration-300 ${open ? "opacity-0" : ""}`}
            />
            <video
              ref={film}
              // German visitors get German captions over the English voice.
              src={lang === "de" ? "/media/canary-film-de.mp4" : "/media/canary-film.mp4"}
              preload="none"
              playsInline
              controls={open}
              tabIndex={open ? 0 : -1}
              aria-hidden={!open}
              aria-label={f.label}
              className={`absolute inset-0 size-full bg-night transition-opacity duration-300 ${open ? "" : "pointer-events-none opacity-0"}`}
            />
            {!open && (
              <>
                <div
                  aria-hidden
                  className="pointer-events-none absolute inset-x-0 bottom-0 hidden h-2/5 bg-linear-to-t from-black/50 to-transparent md:block"
                />
                <button
                  type="button"
                  onClick={toggle}
                  aria-label={looping ? f.pause : f.play}
                  className="absolute bottom-3 right-3 grid size-11 cursor-pointer place-items-center rounded-full bg-white/16 text-white backdrop-blur-xl backdrop-saturate-150 transition-[background-color,scale] duration-100 hover:bg-white/26 active:scale-95 md:bottom-6 md:right-6"
                >
                  <svg
                    aria-hidden
                    viewBox="0 0 16 16"
                    className="size-4"
                    fill="currentColor"
                  >
                    {looping ? (
                      <path d="M4 2.5h2.6v11H4zM9.4 2.5H12v11H9.4z" />
                    ) : (
                      <path d="M4.5 2.4v11.2L13.2 8z" />
                    )}
                  </svg>
                </button>
              </>
            )}
          </div>
          {/* On phones the frame is too small to carry the button, so it sits under it. */}
          {!open && (
            <button
              type="button"
              onClick={watch}
              className="mx-auto mt-5 flex h-12 w-fit cursor-pointer items-center gap-3 rounded-full bg-ink pl-2 pr-5 text-[0.9375rem] font-medium text-paper transition-[background-color,scale] duration-150 hover:bg-ink/85 active:scale-[0.97] md:absolute md:bottom-6 md:left-6 md:mt-0 md:bg-white/16 md:text-white md:backdrop-blur-xl md:backdrop-saturate-150 md:hover:bg-white/26"
            >
              <span
                aria-hidden
                className="grid size-8 place-items-center rounded-full bg-white text-ink"
              >
                <svg
                  viewBox="0 0 16 16"
                  className="ml-0.5 size-3.5"
                  fill="currentColor"
                >
                  <path d="M4.5 2.4v11.2L13.2 8z" />
                </svg>
              </span>
              {f.watch}
              <span className="tnum opacity-70">{f.length}</span>
            </button>
          )}
        </div>
        <p className="small mt-4 text-center text-ink-2">{f.caption}</p>
      </div>
    </section>
  );
}

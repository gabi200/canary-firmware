"use client";

import { MotionConfig, useReducedMotion } from "motion/react";
import dynamic from "next/dynamic";
import Lenis from "lenis";
import { useCallback, useEffect, useState } from "react";
import { DICTS, type Lang } from "@/lib/i18n";
import { useWebGL } from "@/lib/hooks";
import { Colours } from "./sections/Colours";
import { Film } from "./sections/Film";
import { Hero, Why } from "./sections/Hero";
import { Nav } from "./sections/Nav";
import { Proof } from "./sections/Proof";
import { Cta, Footer, Offline, Savings, Specs, System } from "./sections/Sections";
import { AirStory, WaterStory } from "./sections/Stories";

const Stage = dynamic(() => import("./three/Stage"), { ssr: false });

export default function Landing({ initialLang }: { initialLang: Lang }) {
  const [lang, setLang] = useState(initialLang);
  const t = DICTS[lang];
  const calm = useReducedMotion() ?? false;
  const gl = useWebGL();

  // Weighted wheel scrolling. Touch keeps its native feel, and reduced motion keeps native scrolling altogether.
  // In-page links glide too, landing where the CSS scroll margins say.
  useEffect(() => {
    if (calm) return;
    const lenis = new Lenis({ autoRaf: true, anchors: true, lerp: 0.12 });
    return () => lenis.destroy();
  }, [calm]);

  // Every language ships in the page, so switching is instant; the URL follows for sharing and reloads.
  const switchLang = useCallback((next: Lang) => {
    setLang(next);
    document.documentElement.lang = next;
    document.title = DICTS[next].meta.title;
    history.replaceState(null, "", `/${next}/${location.hash}`);
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <Nav t={t} />
      <main id="top">
        <Hero t={t} lang={lang} gl={gl} calm={calm} />
        <Why t={t} lang={lang} />
        <AirStory t={t} gl={gl} calm={calm} />
        <Proof t={t} lang={lang} />
        <Film t={t} lang={lang} calm={calm} />
        <Offline t={t} calm={calm} />
        <WaterStory t={t} gl={gl} calm={calm} />
        <Savings t={t} lang={lang} calm={calm} />
        <Colours t={t} gl={gl} calm={calm} />
        <System t={t} lang={lang} />
        <Specs t={t} />
        <Cta t={t} />
      </main>
      <Footer t={t} lang={lang} onLang={switchLang} />
      {gl && <Stage />}
    </MotionConfig>
  );
}

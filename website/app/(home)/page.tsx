import Link from "next/link";
import { LANGS } from "@/lib/i18n";

/* The site lives at /en/, /ro/ and /de/. This page only forwards, by browser language, and works without JS. */
export default function Home() {
  return (
    <>
      <meta httpEquiv="refresh" content="0; url=/en/" />
      <script
        dangerouslySetInnerHTML={{
          __html: `var l = (navigator.language || "").slice(0, 2).toLowerCase(); location.replace("/" + (${JSON.stringify(LANGS)}.includes(l) ? l : "en") + "/");`,
        }}
      />
      <main className="grid min-h-dvh place-items-center">
        <p className="small text-ink-2">
          <Link href="/en/">English</Link> · <Link href="/ro/" lang="ro">Română</Link> · <Link href="/de/" lang="de">Deutsch</Link>
        </p>
      </main>
    </>
  );
}

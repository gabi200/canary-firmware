import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { notFound } from "next/navigation";
import { DICTS, LANGS, isLang } from "@/lib/i18n";
import "../globals.css";

const inter = Inter({
  subsets: ["latin", "latin-ext"],
  axes: ["opsz"],
  variable: "--font-inter",
  display: "swap",
});

export const dynamicParams = false;

export function generateStaticParams() {
  return LANGS.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  return {
    title: DICTS[lang].meta.title,
    description: DICTS[lang].meta.description,
    // shortcut: relative URLs, as no production domain is set yet; add metadataBase once there is one, so hreflang is absolute.
    alternates: {
      canonical: `/${lang}/`,
      languages: { ...Object.fromEntries(LANGS.map((l) => [l, `/${l}/`])), "x-default": "/" },
    },
  };
}

export const viewport: Viewport = { themeColor: "#f9fafb", colorScheme: "light" };

export default async function LangLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  return (
    <html lang={lang} className={inter.variable}>
      <body>{children}</body>
    </html>
  );
}

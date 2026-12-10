import Landing from "@/components/Landing";
import { isLang } from "@/lib/i18n";

export default async function Page({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  return <Landing initialLang={isLang(lang) ? lang : "en"} />;
}

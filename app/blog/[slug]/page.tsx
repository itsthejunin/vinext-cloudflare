import { cookies } from "next/headers";
import { detectLanguage, getTranslations } from "../../../lib/i18n-server";

export async function generateStaticParams() {
  return [{ slug: "hello-world" }, { slug: "getting-started" }];
}

export default async function BlogPost({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const cookieStore = await cookies();
  const lang = detectLanguage(cookieStore.get("lang")?.value);
  const t = getTranslations(lang);

  return (
    <main>
      <h1 data-testid="blog-title">{t("blog.title", { slug })}</h1>
      <p data-testid="blog-slug">{t("blog.slug", { slug })}</p>
      <a href="/">{t("nav.backToHome")}</a>
    </main>
  );
}

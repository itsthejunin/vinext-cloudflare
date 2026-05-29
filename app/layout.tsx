import "./globals.css";
import { cookies } from "next/headers";
import { detectLanguage, getTranslations } from "../lib/i18n-server";
import { I18nProvider } from "./components/I18nProvider";
import { NavBar } from "@/app/components/nav-bar";
import { Toaster } from "@/app/components/ui/sonner";

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const cookieStore = await cookies();
  const langCookie = cookieStore.get("lang")?.value;
  const lang = detectLanguage(langCookie);
  const t = getTranslations(lang);

  return (
    <html lang={lang}>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>{t("app.title")}</title>
      </head>
      <body>
        <I18nProvider>
          <NavBar />
          {children}
        </I18nProvider>
        <Toaster />
      </body>
    </html>
  );
}

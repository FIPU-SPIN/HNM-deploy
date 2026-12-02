import type { Metadata } from "next";
import HeaderImg from "@/legacy/HeaderImg";
import MainNav from "@/legacy/MainNav";
import Breadcrumbs from "@/legacy/Breadcrumbs";
import Footer from "@/legacy/Footer";
import { getCurrentUser } from "@/lib/auth";
import "../legacy.css";

// Every page reads the session cookie and live quiz data.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: { default: "Hrvatski naglasci na mreži", template: "%s · Hrvatski naglasci na mreži" },
  description: "Mrežna stranica za učenje i poučavanje hrvatskih naglasaka.",
};

/** Public site: markup and stylesheet taken unchanged from naglasci.unipu.hr. */
export default async function SiteRootLayout({ children }: LayoutProps<"/">) {
  const user = await getCurrentUser();
  return (
    <html lang="hr">
      <body>
        <HeaderImg />
        <MainNav isLoggedIn={!!user} />
        <Breadcrumbs />
        {children}
        <Footer />
      </body>
    </html>
  );
}

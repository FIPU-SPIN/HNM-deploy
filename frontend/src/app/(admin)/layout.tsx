import type { Metadata } from "next";
import { Noto_Sans, Noto_Serif } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import "../globals.css";

const sans = Noto_Sans({ variable: "--font-noto-sans", subsets: ["latin", "latin-ext"] });
const serif = Noto_Serif({ variable: "--font-noto-serif", subsets: ["latin", "latin-ext"], weight: ["500", "600", "700"] });

// Every page reads the session cookie and live quiz data.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: { default: "Administracija", template: "%s · Administracija HNM" },
  robots: { index: false },
};

/** Admin area has its own root layout so the original site stylesheet never leaks into it. */
export default function AdminRootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="hr" data-scroll-behavior="smooth" className={`${sans.variable} ${serif.variable} antialiased`}>
      <body className="flex min-h-dvh flex-col">
        <TooltipProvider>{children}</TooltipProvider>
        <Toaster richColors position="top-center" />
      </body>
    </html>
  );
}

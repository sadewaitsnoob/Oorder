import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { Inter } from "next/font/google";
import { cn } from "@/lib/utils";
import Providers from "./providers";
import { DEFAULT_THEME } from "@/lib/theme";
import { getSiteBrand } from "@/lib/brand.server";
import { SiteLogoProvider } from "@/lib/logo";

const inter = Inter({subsets:['latin'],variable:'--font-sans'});

const geistSans = localFont({
  src: "./fonts/GeistVF.woff",
  variable: "--font-geist-sans",
});
const geistMono = localFont({
  src: "./fonts/GeistMonoVF.woff",
  variable: "--font-geist-mono",
});

export const metadata: Metadata = {
  title: "Oorder — Self Order System",
  description: "Oorder, self-ordering menu untuk restoran dan kafe.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Branding saved by the admin, rendered on the server so customers get it too.
  const { theme, logo } = await getSiteBrand();

  return (
    <html
      lang="id"
      data-theme={theme === DEFAULT_THEME ? undefined : theme}
      className={cn("light font-sans", inter.variable)}
    >
      <body className={`${geistSans.variable} ${geistMono.variable}`}>
        <Providers>
          <SiteLogoProvider logo={logo}>{children}</SiteLogoProvider>
        </Providers>
      </body>
    </html>
  );
}

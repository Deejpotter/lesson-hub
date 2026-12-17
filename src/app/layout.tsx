// Root layout: page shell plus the site-wide metadata (title, icons, manifest, theme colour).
import type { Metadata, Viewport } from "next";
import "./globals.css";

const description = "Your own video courses, self-hosted: lessons, quizzes and progress tracking.";

// The public address, used to build full links for link previews. Set at build time
// from BETTER_AUTH_URL (the same address sign-in uses); unset in local builds.
const siteUrl = process.env.BETTER_AUTH_URL;

export const metadata: Metadata = {
  metadataBase: siteUrl ? new URL(siteUrl) : undefined,
  title: { default: "lesson-hub", template: "%s · lesson-hub" },
  description,
  applicationName: "lesson-hub",
  // Content is private to each install, so keep it out of search engines.
  robots: { index: false, follow: false },
  openGraph: { title: "lesson-hub", description, siteName: "lesson-hub", type: "website" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f7f7fb" },
    { media: "(prefers-color-scheme: dark)", color: "#14141f" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

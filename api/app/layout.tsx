// Root layout for the API app. Michael Teixeira.
import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "RSS Server API — CSE5006",
  description:
    "REST API and RSS 2.0 feed endpoint for the CSE5006 RSS Server.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

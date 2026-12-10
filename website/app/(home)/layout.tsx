import type { Metadata } from "next";
import "../globals.css";

export const metadata: Metadata = { title: "Canary" };

export default function HomeLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

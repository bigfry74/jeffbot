import type { Metadata } from "next";
import "./globals.css";
import { ClientAuthority } from "./components/ClientAuthority";

export const metadata: Metadata = {
  title: "Sir Jeff of Kirkby",
  description: "A delusional Templar Knight in modern Liverpool",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <ClientAuthority /> {/* <--- The Boss */}
        {children}
      </body>
    </html>
  );
}
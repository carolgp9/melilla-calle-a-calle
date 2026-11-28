
import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Melilla, calle a calle",
  description: "Cada calle, un paso más hacia tu plaza.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}

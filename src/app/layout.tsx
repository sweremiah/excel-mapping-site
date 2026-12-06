import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Excel Map Studio — Visual Mapping Designer",
  description:
    "Visually build, preview, and export declarative excel-mapping JSON configurations directly in your browser.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}

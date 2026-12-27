import type { Metadata, Viewport } from "next";
import { PwaRegister } from "@/components/ui/PwaRegister";
import { withBasePath } from "@/lib/utils";
import "./globals.css";

export const metadata: Metadata = {
  title: "DormBoard — Local-First Sticky Note & Chore Board",
  description:
    "Warm corkboard-inspired sticky-note todo and roommate board stored 100% locally in your browser. Offline-ready PWA with zero backend.",
  manifest: withBasePath("/manifest.webmanifest"),
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "DormBoard",
  },
  icons: {
    icon: [
      { url: withBasePath("/icons/icon-192.png"), sizes: "192x192", type: "image/png" },
      { url: withBasePath("/icons/icon-512.png"), sizes: "512x512", type: "image/png" },
    ],
    apple: [
      { url: withBasePath("/icons/apple-touch-icon.png"), sizes: "180x180", type: "image/png" },
    ],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#FAF7F2",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="font-sans antialiased bg-[#FAF7F2] text-slate-900 selection:bg-teal-200/70">
        <PwaRegister />
        {children}
      </body>
    </html>
  );
}

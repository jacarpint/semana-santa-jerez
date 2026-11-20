import type { Metadata, Viewport } from "next";
import "./globals.css";
import { SimClockProvider } from "@/lib/sim-clock";
import { TopNav } from "@/components/shell/TopNav";
import { BottomNav } from "@/components/shell/BottomNav";
import { Footer } from "@/components/shell/Footer";
import { ClockBar } from "@/components/shell/ClockBar";
import { PwaRegister } from "@/components/shell/PwaRegister";

const SITE = "Carrera Oficial · Semana Santa de Jerez";
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://carrera-oficial-jerez.es";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: SITE,
    template: `%s · Carrera Oficial Jerez`,
  },
  description:
    "Guía ciudadana de la Semana Santa de Jerez de la Frontera: cofradías, horarios, seguimiento en vivo, rutas sin cortes y experiencia 3D sobre Google Photorealistic 3D Tiles.",
  applicationName: SITE,
  manifest: "/manifest.webmanifest",
  keywords: [
    "Semana Santa",
    "Jerez de la Frontera",
    "cofradías",
    "hermandades",
    "carrera oficial",
    "3D",
  ],
  openGraph: {
    title: SITE,
    description:
      "Cofradías, horarios, seguimiento en vivo y representación 3D de la Semana Santa de Jerez.",
    locale: "es_ES",
    type: "website",
  },
  icons: {
    icon: [{ url: "/icon.svg", type: "image/svg+xml" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#06040c",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  colorScheme: "dark",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;0,700;1,400;1,500&family=Manrope:wght@300;400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-dvh bg-night-950 bg-aurora">
        <SimClockProvider>
          <div className="relative flex min-h-dvh flex-col">
            <TopNav />
            <main className="mx-auto w-full max-w-7xl flex-1 px-4 pb-28 pt-24 sm:px-6 lg:px-8 lg:pb-16">
              {children}
            </main>
            <Footer />
          </div>
          <BottomNav />
          <ClockBar />
          <PwaRegister />
        </SimClockProvider>
      </body>
    </html>
  );
}

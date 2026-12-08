import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Manrope } from "next/font/google";
import "./globals.css";
import { SimClockProvider } from "@/lib/sim-clock";
import { SaveModeProvider } from "@/lib/save-mode";
import { ModoCalleProvider } from "@/lib/modo-calle";
import { TopNav } from "@/components/shell/TopNav";
import { BottomNav } from "@/components/shell/BottomNav";
import { Footer } from "@/components/shell/Footer";
import { ClockBar } from "@/components/shell/ClockBar";
import { OfflineNotice } from "@/components/shell/OfflineNotice";
import { PwaRegister } from "@/components/shell/PwaRegister";
import { PwaUpdateNotice } from "@/components/shell/PwaUpdateNotice";
import { AtajoBusqueda } from "@/components/shell/AtajoBusqueda";
import { SITE_URL } from "@/lib/site-url";
import { scriptPreferenciasLectura } from "@/lib/display-prefs";
import { scriptTemaInicial } from "@/lib/tema";

const SITE = "Carrera Oficial · Semana Santa de Jerez";

/**
 * Fuentes autoalojadas: la app se usa en la calle y debe leerse igual sin red.
 * Las variables se consumen desde @theme en globals.css.
 */
const fuenteDisplay = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--fuente-display",
  display: "swap",
});

const fuenteSans = Manrope({
  subsets: ["latin"],
  variable: "--fuente-sans",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: SITE,
    template: `%s · Carrera Oficial Jerez`,
  },
  description:
    "Guía ciudadana de la Semana Santa de Jerez de la Frontera: cofradías, horarios, seguimiento estimado de cortejos, rutas con cortes previstos y mapas de OpenStreetMap.",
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
      "Cofradías, horarios, seguimiento estimado y mapas de la Semana Santa de Jerez. Datos 2026 aplicados a 2027, no oficiales.",
    locale: "es_ES",
    type: "website",
    images: [
      {
        url: "/og.png",
        width: 1200,
        height: 630,
        alt: "Carrera Oficial · Semana Santa de Jerez 2027",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: SITE,
    description:
      "Cofradías, horarios, mapa y rutas de la Semana Santa de Jerez. Vista previa basada en el programa de 2026.",
    images: ["/og.png"],
  },
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#06040c",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  colorScheme: "dark light",
};

/**
 * Recuperación automática ante módulos JS en caché de un build anterior.
 * Se ejecuta antes de cargar el bundle: si la sesión anterior detectó el error
 * «module factory is not available», limpia el service worker y las cachés y
 * recarga una sola vez. No toca los ajustes de lectura ni los datos del plan.
 */
const SCRIPT_RECUPERACION_SW = `
(function () {
  try {
    var clave = 'carrera-oficial:recuperar-sw';
    if (sessionStorage.getItem(clave) === '1') {
      sessionStorage.removeItem(clave);
      var limpiar = Promise.resolve();
      if ('serviceWorker' in navigator) {
        limpiar = navigator.serviceWorker.getRegistrations()
          .then(function (registros) {
            return Promise.all(registros.map(function (registro) { return registro.unregister(); }));
          })
          .catch(function () {});
      }
      limpiar
        .then(function () {
          return 'caches' in window
            ? caches.keys().then(function (claves) {
                return Promise.all(claves.map(function (claveCache) { return caches.delete(claveCache); }));
              }).catch(function () {})
            : null;
        })
        .then(function () { window.location.reload(); });
      return;
    }
    function sospechoso(texto) {
      return /module factory is not available|Failed to fetch dynamically imported module|Importing a module script failed|Loading chunk \d+ failed|ChunkLoadError|This page couldn't load/i.test(String(texto));
    }
    window.addEventListener('error', function (evento) {
      if (sospechoso(evento.message)) sessionStorage.setItem(clave, '1');
    });
    window.addEventListener('unhandledrejection', function (evento) {
      var razon = evento.reason && evento.reason.message ? evento.reason.message : evento.reason;
      if (sospechoso(razon)) sessionStorage.setItem(clave, '1');
    });
  } catch (error) {}
})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="es"
      data-scroll-behavior="smooth"
      suppressHydrationWarning
      className={`${fuenteDisplay.variable} ${fuenteSans.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_RECUPERACION_SW }} />
        <script
          // Aplica alto contraste / texto grande antes del primer pintado.
          dangerouslySetInnerHTML={{ __html: scriptPreferenciasLectura() }}
        />
        <script
          // Aplica el tema día/noche antes del primer pintado.
          dangerouslySetInnerHTML={{ __html: scriptTemaInicial() }}
        />
      </head>
      <body className="min-h-dvh bg-night-950 bg-aurora">
        <a
          href="#contenido"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-xl focus:bg-night-900 focus:px-4 focus:py-2.5 focus:text-sm focus:font-medium focus:text-cream focus:ring-2 focus:ring-gold-400 focus:ring-offset-2 focus:ring-offset-night-950"
        >
          Saltar al contenido
        </a>
        <SaveModeProvider>
          <ModoCalleProvider>
            <SimClockProvider>
              <div className="relative flex min-h-dvh flex-col">
                <TopNav />
                <main
                  id="contenido"
                  // El enlace "Saltar al contenido" mueve el foco aquí: sin
                  // tabIndex, algunos navegadores no lo transfieren y el
                  // siguiente Tab vuelve a la cabecera.
                  tabIndex={-1}
                  className="mx-auto w-full min-w-0 max-w-7xl flex-1 px-4 pb-28 pt-[calc(5.25rem+env(safe-area-inset-top))] focus:outline-none sm:px-6 lg:px-8 lg:pb-16 lg:pt-28"
                >
                  <OfflineNotice />
                  {children}
                </main>
                <Footer />
              </div>
              <BottomNav />
              <ClockBar />
              <PwaRegister />
              <PwaUpdateNotice />
              <AtajoBusqueda />
            </SimClockProvider>
          </ModoCalleProvider>
        </SaveModeProvider>
      </body>
    </html>
  );
}

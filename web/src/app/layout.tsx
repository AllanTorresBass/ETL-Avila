import type { Metadata, Viewport } from "next";
import { Montserrat } from "next/font/google";
import "./globals.css";

const montserrat = Montserrat({
  variable: "--font-sans",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "ÁVILA GPS - Gestión Profesional de Salud | Atención Médica Integral",
  description:
    "Ávila GPS (Gestión Profesional de Salud C.A.) ofrece atención médica integral, telemedicina 24/7, consultas en el hogar, laboratorio a domicilio y cirugías electivas en Trujillo y toda Venezuela.",
  icons: { icon: "/favicon.png", apple: "/favicon.png" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f6f8fb" },
    { media: "(prefers-color-scheme: dark)", color: "#0a1226" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className={`${montserrat.variable} h-full antialiased`} suppressHydrationWarning>
      <body
        className="min-h-full bg-background font-sans text-foreground selection:bg-primary selection:text-primary-foreground"
        suppressHydrationWarning
      >
        <a
          href="#contenido"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-full focus:bg-hero focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-hero-foreground"
        >
          Saltar al contenido
        </a>
        {children}
      </body>
    </html>
  );
}

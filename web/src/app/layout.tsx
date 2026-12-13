import type { Metadata, Viewport } from "next";
import { Montserrat } from "next/font/google";
import { SiteHeader } from "@/components/site-header";
import { SiteSidebar } from "@/components/site-sidebar";
import { StaffFooter } from "@/components/staff-footer";
import { getCurrentUser } from "@/lib/session";
import "./globals.css";

const montserrat = Montserrat({
  variable: "--font-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "Ávila GPS · Facturas y documentos",
  description: "Consulta personas, facturas y documentos del archivo de Ávila GPS de forma simple.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f6f8fb" },
    { media: "(prefers-color-scheme: dark)", color: "#0a1226" },
  ],
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const user = await getCurrentUser();
  return (
      <html lang="es" className={`${montserrat.variable} h-full antialiased`} suppressHydrationWarning>
        <head>
          <script
            dangerouslySetInnerHTML={{
              __html:
                "try{if(localStorage.getItem('help')==='off')document.documentElement.setAttribute('data-help','off')}catch(e){}try{var sb=localStorage.getItem('sidebar');document.documentElement.setAttribute('data-sidebar',sb==='collapsed'?'collapsed':'expanded')}catch(e){}try{var r=document.documentElement,m=window.matchMedia('(prefers-color-scheme: dark)'),s=function(){try{return localStorage.getItem('theme')}catch(e){return null}},f=function(){var t=s(),d=t==='dark'||(t!=='light'&&m.matches);r.classList.toggle('dark',d);r.style.colorScheme=d?'dark':'light'};f();m.addEventListener('change',function(){if(!s())f()})}catch(e){}"
            }}
          />
        </head>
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
          <div className="staff-shell flex min-h-full">
            {user ? <SiteSidebar user={user} /> : null}
            <div className="staff-content flex min-w-0 flex-1 flex-col">
              <SiteHeader user={user} />
              <main id="contenido" className="mx-auto w-full max-w-6xl flex-1 px-4 pt-8 pb-12 sm:px-6 lg:pt-10">
                {children}
              </main>
              <StaffFooter />
            </div>
          </div>
        </body>
      </html>
  );
}

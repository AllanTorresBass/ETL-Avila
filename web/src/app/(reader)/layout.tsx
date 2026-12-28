import { SiteHeader } from "@/components/site-header";
import { SiteSidebar } from "@/components/site-sidebar";
import { StaffFooter } from "@/components/staff-footer";
import { EMPTY_NAV_COUNTS } from "@/lib/navigation";
import { getNavCounts } from "@/lib/nav-data";
import { getCurrentUser } from "@/lib/session";

export default async function ReaderLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  const counts = user ? await getNavCounts(user) : EMPTY_NAV_COUNTS;
  return (
    <>
      <script
        dangerouslySetInnerHTML={{
          __html:
            "try{if(localStorage.getItem('help')==='off')document.documentElement.setAttribute('data-help','off')}catch(e){}try{var sb=localStorage.getItem('sidebar');document.documentElement.setAttribute('data-sidebar',sb==='collapsed'?'collapsed':'expanded')}catch(e){}try{var r=document.documentElement,m=window.matchMedia('(prefers-color-scheme: dark)'),s=function(){try{return localStorage.getItem('theme')}catch(e){return null}},f=function(){var t=s(),d=t==='dark'||(t!=='light'&&m.matches);r.classList.toggle('dark',d);r.style.colorScheme=d?'dark':'light'};f();m.addEventListener('change',function(){if(!s())f()})}catch(e){}"
        }}
      />
      <div className="staff-shell flex min-h-full">
        {user ? <SiteSidebar user={user} counts={counts} /> : null}
        <div className="staff-content flex min-w-0 flex-1 flex-col">
          <SiteHeader user={user} counts={counts} />
          <main id="contenido" className="mx-auto w-full max-w-6xl flex-1 px-4 pt-8 pb-12 sm:px-6 lg:pt-10">
            {children}
          </main>
          <StaffFooter />
        </div>
      </div>
    </>
  );
}

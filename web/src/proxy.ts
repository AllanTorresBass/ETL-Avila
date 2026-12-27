import { NextResponse, type NextRequest } from "next/server";
import { neon } from "@neondatabase/serverless";
import { canAccessPath } from "@/lib/access";
import { CLIENT_SESSION_COOKIE, clientFromTokenHash } from "@/lib/client-session-db";
import { DOCTOR_PHOTO_URL_PREFIX } from "@/lib/doctor-photo-rules";
import { ensureEnv } from "@/lib/env";
import { MEDICO_SESSION_COOKIE, medicoFromTokenHash } from "@/lib/medico-session-db";
import { userFromTokenHash } from "@/lib/session-db";
import { hashSessionToken, SESSION_COOKIE } from "@/lib/session-token";

const PUBLIC_MARKETING = new Set(["/", "/nosotros", "/servicios", "/equipo-medico", "/contacto"]);

const STAFF_PREFIXES = [
  "/inicio",
  "/forbidden",
  "/perfil",
  "/etl",
  "/bi",
  "/informe",
  "/personas",
  "/facturas",
  "/autorizaciones",
  "/medicos",
  "/estudios",
  "/especialidades",
  "/documentos",
  "/revision",
  "/usuarios",
  "/citas",
  "/contenido",
  "/sign-up",
];

function isPublic(pathname: string) {
  return pathname === "/sign-in" || pathname.startsWith("/sign-in/");
}

function isPublicMarketing(pathname: string) {
  return PUBLIC_MARKETING.has(pathname);
}

/** Doctor portraits uploaded from the CMS. The route only serves files that match the upload name pattern. */
function isPublicAsset(pathname: string) {
  return pathname.startsWith(DOCTOR_PHOTO_URL_PREFIX);
}

function isApi(pathname: string) {
  return pathname.startsWith("/api/");
}

function isStaffPath(pathname: string) {
  return STAFF_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

function isPortalPublic(pathname: string) {
  return pathname === "/portal/entrar" || pathname.startsWith("/portal/acceso/");
}

function isPortal(pathname: string) {
  return pathname === "/portal" || pathname.startsWith("/portal/") || pathname.startsWith("/api/portal/");
}

function isMedicoPublic(pathname: string) {
  return pathname === "/medico/entrar";
}

function isMedicoPortal(pathname: string) {
  return pathname === "/medico" || pathname.startsWith("/medico/") || pathname.startsWith("/api/medico/");
}

/** The client area uses its own cookie and tables. A staff session never opens it, and a client session never opens staff pages. */
async function gatePortal(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const toLogin = () => {
    if (isApi(pathname)) return apiStatus(401);
    const url = request.nextUrl.clone();
    url.pathname = "/portal/entrar";
    url.search = "";
    return NextResponse.redirect(url);
  };

  const token = request.cookies.get(CLIENT_SESSION_COOKIE)?.value;
  if (!token) return toLogin();

  ensureEnv();
  const dbUrl = process.env.DATABASE_URL || process.env.DATABASE_URL_UNPOOLED;
  if (!dbUrl) return toLogin();

  try {
    const client = await clientFromTokenHash(neon(dbUrl), await hashSessionToken(token));
    return client ? NextResponse.next() : toLogin();
  } catch {
    if (isApi(pathname)) return apiStatus(503);
    return new NextResponse("No se pudo comprobar la sesión.", { status: 503 });
  }
}

/** Doctor portal: own cookie and tables, separate from staff and patients. */
async function gateMedico(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const toLogin = () => {
    if (isApi(pathname)) return apiStatus(401);
    const url = request.nextUrl.clone();
    url.pathname = "/medico/entrar";
    url.search = "";
    return NextResponse.redirect(url);
  };

  const token = request.cookies.get(MEDICO_SESSION_COOKIE)?.value;
  if (!token) return toLogin();

  ensureEnv();
  const dbUrl = process.env.DATABASE_URL || process.env.DATABASE_URL_UNPOOLED;
  if (!dbUrl) return toLogin();

  try {
    const medico = await medicoFromTokenHash(neon(dbUrl), await hashSessionToken(token));
    return medico ? NextResponse.next() : toLogin();
  } catch {
    if (isApi(pathname)) return apiStatus(503);
    return new NextResponse("No se pudo comprobar la sesión.", { status: 503 });
  }
}

function apiStatus(status: 401 | 403 | 503) {
  const error = status === 401 ? "unauthorized" : status === 403 ? "forbidden" : "unavailable";
  return NextResponse.json({ error }, { status });
}

function redirectToSignIn(request: NextRequest) {
  if (isApi(request.nextUrl.pathname)) return apiStatus(401);
  const url = request.nextUrl.clone();
  url.pathname = "/sign-in";
  url.search = "";
  const next = request.nextUrl.pathname;
  if (next !== "/inicio" && next !== "/sign-in") {
    url.searchParams.set("next", next);
  }
  return NextResponse.redirect(url);
}

function denyForbidden(request: NextRequest) {
  if (isApi(request.nextUrl.pathname)) return apiStatus(403);
  const url = request.nextUrl.clone();
  url.pathname = "/forbidden";
  url.search = "";
  return NextResponse.redirect(url);
}

export default async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname === "/sign-up" || pathname.startsWith("/sign-up/")) {
    const url = request.nextUrl.clone();
    url.pathname = "/sign-in";
    url.search = "";
    return NextResponse.redirect(url);
  }
  if (isPublic(pathname)) return NextResponse.next();
  if (isPublicMarketing(pathname)) return NextResponse.next();
  if (isPublicAsset(pathname)) return NextResponse.next();
  if (isPortalPublic(pathname)) return NextResponse.next();
  if (isPortal(pathname)) return gatePortal(request);
  if (isMedicoPublic(pathname)) return NextResponse.next();
  if (isMedicoPortal(pathname)) return gateMedico(request);

  if (!isStaffPath(pathname) && !isApi(pathname)) {
    return NextResponse.next();
  }

  const token = request.cookies.get(SESSION_COOKIE)?.value;
  if (!token) return redirectToSignIn(request);

  ensureEnv();
  const dbUrl = process.env.DATABASE_URL || process.env.DATABASE_URL_UNPOOLED;
  if (!dbUrl) return redirectToSignIn(request);

  try {
    const db = neon(dbUrl);
    const user = await userFromTokenHash(db, await hashSessionToken(token));
    if (!user) return redirectToSignIn(request);
    if (!canAccessPath(user.permissions, pathname)) return denyForbidden(request);
    return NextResponse.next();
  } catch {
    if (isApi(pathname)) return apiStatus(503);
    return new NextResponse("No se pudo comprobar la sesión.", { status: 503 });
  }
}

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};

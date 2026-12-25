import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F4F8FC] px-4 text-center text-[#0A2A6B]">
      <p className="text-xs font-medium tracking-wider text-[#5BB2F5] uppercase">Ávila GPS</p>
      <h1 className="mt-3 text-3xl font-light sm:text-4xl">Página no encontrada</h1>
      <p className="mt-3 max-w-md text-sm font-light text-slate-600">
        El enlace no existe o ya no está disponible. Vuelve al inicio para continuar.
      </p>
      <Link
        href="/"
        className="mt-8 inline-flex rounded-full bg-gradient-to-br from-[#6CC24A] to-[#0F7A33] px-5 py-2.5 text-xs font-medium text-white"
      >
        Volver al inicio
      </Link>
    </div>
  );
}

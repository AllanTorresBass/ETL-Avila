export function PageBanner({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div className="relative overflow-hidden bg-gradient-to-b from-[#033CA0] via-[#0A2A6B] to-[#F4F8FC] pt-32 pb-14 text-white shadow-md sm:pt-40 sm:pb-16">
      <div className="absolute inset-0 z-0">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&q=80&w=1600"
          alt="Clinic Background"
          className="h-full w-full object-cover opacity-25"
        />
      </div>
      <div className="relative z-10 mx-auto max-w-6xl px-4 text-center sm:px-6">
        <h1 className="text-3xl font-light sm:text-5xl">{title}</h1>
        <p className="mx-auto mt-3 max-w-2xl text-sm font-light text-sky-100">{subtitle}</p>
      </div>
    </div>
  );
}

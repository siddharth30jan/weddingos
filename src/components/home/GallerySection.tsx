const points = [
  { dot: "bg-olive", who: "Your photographer", text: "uploads full-quality originals through a private link." },
  { dot: "bg-terracotta", who: "The two of you", text: "upload from the dashboard, favourite and download." },
  { dot: "bg-sage", who: "Your guests", text: "add their shots from a QR code, quick on any phone." },
];

export function GallerySection() {
  return (
    <section
      id="gallery"
      className="mx-auto flex max-w-[1200px] scroll-mt-4 flex-wrap items-center gap-14 px-4 py-20 sm:px-6 sm:py-[104px]"
    >
      <div
        aria-hidden="true"
        className="grid min-w-0 flex-[1_1_440px] grid-cols-3 gap-3 [grid-auto-rows:96px] sm:[grid-auto-rows:120px]"
      >
        <div className="row-span-2 rounded-[100px_100px_16px_16px] bg-olive" />
        <div className="rounded-2xl bg-blush" />
        <div className="row-span-2 rounded-2xl bg-terracotta" />
        <div className="rounded-full bg-sage" />
        <div className="rounded-2xl bg-sand" />
        <div className="rounded-2xl bg-sage-soft" />
        <div className="rounded-[16px_16px_100px_100px] bg-gold" />
      </div>

      <div className="min-w-0 flex-[1_1_420px]">
        <h2 className="m-0 font-serif text-[clamp(2.4rem,6vw,3.375rem)] font-medium leading-[1.05]">
          Every photo, from every angle
        </h2>
        <p className="mt-5 text-[17px] text-muted">
          One gallery, seen only by invited families and never public.
        </p>
        <ul className="mt-7 flex list-none flex-col gap-3.5 p-0 text-base">
          {points.map((p) => (
            <li key={p.who} className="flex items-baseline gap-3.5">
              <span aria-hidden="true" className={`h-2.5 w-2.5 flex-none rounded-full ${p.dot}`} />
              <span>
                <strong className="font-semibold">{p.who}</strong> {p.text}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

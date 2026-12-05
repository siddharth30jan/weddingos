const steps = [
  { n: "01", title: "Receive the invitation", text: "By email, or shared on WhatsApp in a single tap." },
  { n: "02", title: "Reply for each event", text: "Add family members and choose who attends which function." },
  { n: "03", title: "Share their photos", text: "Scan the QR code on the invitation and upload from any phone." },
];

export function GuestsSection() {
  return (
    <section id="guests" className="scroll-mt-4 bg-blush-tint">
      <div className="mx-auto max-w-[1200px] px-4 py-20 sm:px-6 sm:py-[104px]">
        <h2 className="m-0 max-w-[680px] font-serif text-[clamp(2.4rem,6vw,3.375rem)] font-medium leading-[1.05]">
          Graceful for every guest
        </h2>
        <p className="mt-5 max-w-[580px] text-[17px] text-[#4A3A33]">
          No app and no account. Each family receives one personal link to their invitation, their
          RSVP and the wedding gallery.
        </p>

        <div className="mt-14 grid grid-cols-[repeat(auto-fit,minmax(250px,1fr))] gap-5">
          {steps.map((s) => (
            <div key={s.n} className="rounded-[22px] bg-cream p-[30px]">
              <div className="font-serif text-[44px] leading-none text-terracotta-text">{s.n}</div>
              <h3 className="mb-1.5 mt-4 text-lg font-semibold">{s.title}</h3>
              <p className="m-0 text-[15px] text-muted">{s.text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

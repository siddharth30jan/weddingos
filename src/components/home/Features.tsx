const features = [
  { title: "Events", text: "Every function on one timeline, with its own schedule, tasks and budget.", tone: "bg-sage-tint" },
  { title: "Guests & RSVP", text: "Household invitations, event-wise replies and gentle reminders.", tone: "bg-blush-tint" },
  { title: "Invitations", text: "Three refined themes, sent by email or shared on WhatsApp.", tone: "bg-olive text-cream", body: "text-on-olive" },
  { title: "Tasks", text: "Assign to family or your planner, and see what's overdue.", tone: "bg-sand" },
  { title: "Budget", text: "Allocations, payments and what's outstanding, without judgement.", tone: "bg-sand" },
  { title: "Vendors", text: "Find nearby vendors, compare quotes and track bookings.", tone: "bg-terracotta", body: "text-ink" },
  { title: "Gallery", text: "Photographer originals, your photos and guests' shots, one album.", tone: "bg-sage-tint" },
  { title: "Live stream", text: "A YouTube Live link for each event, for family far away.", tone: "bg-blush-tint" },
];

export function Features() {
  return (
    <section id="features" className="scroll-mt-4 bg-cream">
      <div className="mx-auto max-w-[1200px] px-4 py-20 sm:px-6 sm:py-[104px]">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <h2 className="m-0 max-w-[620px] font-serif text-[clamp(2.4rem,6vw,3.375rem)] font-medium leading-[1.05]">
            Everything in its place, <em className="text-terracotta-text">finally</em>
          </h2>
          <p className="m-0 max-w-[380px] text-[17px] text-muted">
            No more spreadsheets, scattered chats and forgotten phone calls.
          </p>
        </div>

        <div className="mt-14 grid grid-cols-[repeat(auto-fit,minmax(250px,1fr))] gap-[18px]">
          {features.map((f) => (
            <div key={f.title} className={`min-h-[190px] rounded-[22px] p-7 ${f.tone}`}>
              <h3 className="mb-2 mt-0 font-serif text-[28px] font-semibold leading-tight">{f.title}</h3>
              <p className={`m-0 text-[15px] ${f.body ?? "text-ink-soft"}`}>{f.text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

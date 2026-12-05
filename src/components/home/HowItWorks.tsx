const steps = [
  { n: 1, title: "Create your wedding", text: "Add your dates, venue and events.", circle: "bg-olive text-white" },
  { n: 2, title: "Invite your people", text: "Bring in family and your planner.", circle: "bg-terracotta" },
  { n: 3, title: "Send invitations", text: "Choose a theme and share each family's link.", circle: "bg-sage" },
  { n: 4, title: "Watch it come together", text: "Replies, tasks and budget on one dashboard.", circle: "bg-blush" },
];

export function HowItWorks() {
  return (
    <section id="how" className="scroll-mt-4 bg-sand">
      <div className="mx-auto max-w-[1200px] px-4 py-20 sm:px-6 sm:py-[104px]">
        <h2 className="m-0 font-serif text-[clamp(2.4rem,6vw,3.375rem)] font-medium leading-[1.05]">
          Begin in an evening
        </h2>
        <ol className="mt-[52px] grid list-none grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-9 p-0">
          {steps.map((s) => (
            <li key={s.n}>
              <div
                className={`flex h-[52px] w-[52px] items-center justify-center rounded-full font-serif text-2xl ${s.circle}`}
              >
                {s.n}
              </div>
              <h3 className="mb-1.5 mt-[18px] text-lg font-semibold">{s.title}</h3>
              <p className="m-0 text-[15px] text-muted">{s.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

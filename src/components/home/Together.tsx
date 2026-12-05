const members = [
  { initials: "AM", name: "Aarav & Meera", access: "Owners", row: "bg-sage-tint", avatar: "bg-olive text-white", strong: true },
  { initials: "S", name: "Sunita, mother", access: "Guests, Events", row: "bg-blush-tint", avatar: "bg-terracotta" },
  { initials: "R", name: "Rohan, brother", access: "Tasks, Vendors", row: "bg-sand", avatar: "bg-gold" },
  { initials: "P", name: "Wedding planner", access: "All but Budget", row: "bg-sage-tint", avatar: "bg-sage" },
];

export function Together() {
  return (
    <section id="together" className="scroll-mt-4 bg-olive-deep text-cream">
      <div className="mx-auto flex max-w-[1200px] flex-wrap items-center gap-16 px-4 py-20 sm:px-6 sm:py-[104px]">
        <div className="min-w-0 flex-[1_1_420px]">
          <h2 className="m-0 font-serif text-[clamp(2.4rem,6vw,3.375rem)] font-medium leading-[1.05]">
            Planned together, <em className="text-sage-soft">beautifully</em> in control
          </h2>
          <p className="mt-[22px] max-w-[460px] text-[17px] text-on-deep">
            The two of you own the workspace. Invite parents, siblings and your planner, and decide
            exactly what each of them can see and change.
          </p>
          <p className="mt-[18px] max-w-[460px] text-[17px] text-on-deep">
            An activity feed shows who changed what, and when.
          </p>
        </div>

        <div className="min-w-0 flex-[1_1_420px] rounded-3xl bg-cream p-6 text-ink sm:p-7">
          <div className="mb-3.5 font-serif text-2xl font-semibold">Workspace members</div>
          <ul className="m-0 flex list-none flex-col gap-2.5 p-0 text-[15px]">
            {members.map((m) => (
              <li key={m.name} className={`flex items-center gap-3.5 rounded-[14px] px-3.5 py-3 ${m.row}`}>
                <span
                  aria-hidden="true"
                  className={`flex h-9 w-9 flex-none items-center justify-center rounded-full text-[13px] font-semibold ${m.avatar}`}
                >
                  {m.initials}
                </span>
                <span className="flex-1">{m.name}</span>
                <span className={m.strong ? "font-semibold text-olive-text" : "text-muted"}>{m.access}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

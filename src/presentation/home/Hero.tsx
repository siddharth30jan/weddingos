import { PillLink, TitleText } from "./primitives";
import type { DashboardPreviewData, HeroProps } from "./types";
import { toneLabelText, toneSolid, toneTint } from "./tones";

function LeafSprig() {
  return (
    <svg
      aria-hidden="true"
      width="150"
      height="150"
      viewBox="0 0 150 150"
      className="absolute right-[130px] top-[40px] sm:right-[70px] sm:top-[150px]"
    >
      <path d="M75 140 C 75 90, 75 60, 75 10" className="stroke-sage" strokeWidth="2" fill="none" />
      <path d="M75 110 C 45 100, 35 80, 40 62 C 60 70, 72 88, 75 110 Z" className="fill-sage" />
      <path d="M75 80 C 105 72, 115 52, 110 34 C 90 42, 78 60, 75 80 Z" className="fill-sage" />
      <path d="M75 50 C 55 44, 50 28, 54 14 C 68 22, 74 36, 75 50 Z" className="fill-sage-soft" />
    </svg>
  );
}

function DashboardPreview({ label, coupleName, countdownLabel, stats, eventBars }: DashboardPreviewData) {
  return (
    <div
      role="img"
      aria-label={label}
      className="absolute left-0 top-[200px] w-[400px] sm:top-[150px] max-w-[92%] rounded-[20px] bg-cream p-5 shadow-[0_30px_60px_rgba(47,58,28,0.18)] sm:p-[26px]"
    >
      <div className="flex items-baseline justify-between gap-2.5">
        <span className="font-serif text-[26px] font-semibold">{coupleName}</span>
        <span className="text-xs font-semibold text-terracotta-text">{countdownLabel}</span>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2 sm:gap-2.5">
        {stats.map((s) => (
          <div key={s.label} className={`min-w-0 rounded-xl p-2.5 sm:p-3 ${toneTint[s.tone]}`}>
            <div className={`text-[11px] ${toneLabelText[s.tone]}`}>{s.label}</div>
            <div className="text-xl font-semibold sm:text-2xl">{s.value}</div>
          </div>
        ))}
      </div>

      <div className="mt-[18px] flex flex-col gap-2.5 text-[13px]">
        {eventBars.map((b) => (
          <div key={b.event} className="grid grid-cols-[76px_minmax(0,1fr)_32px] items-center gap-2.5">
            <span>{b.event}</span>
            <span className="h-2 rounded-full bg-track">
              <span className={`block h-2 rounded-full ${toneSolid[b.tone]}`} style={{ width: `${b.percent}%` }} />
            </span>
            <span className="text-right">{b.count}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function Hero({ eyebrow, title, intro, primaryCta, secondaryCta, preview }: HeroProps) {
  return (
    <section className="mx-auto flex max-w-[1200px] flex-wrap items-center gap-14 px-4 pb-24 pt-10 sm:px-6 sm:pt-14">
      <div className="min-w-0 flex-[1_1_460px]">
        <p className="mb-[22px] inline-block rounded-full bg-sage-tint px-4 py-2 text-[13px] font-medium tracking-[0.06em] text-olive-text">
          {eyebrow}
        </p>
        <h1 className="m-0 font-serif text-[clamp(3rem,9vw,5rem)] font-medium leading-[0.98] tracking-[-0.01em]">
          <TitleText title={title} emphasisClassName="text-olive" />
        </h1>
        <p className="mt-7 max-w-[500px] text-[19px] text-muted">{intro}</p>
        <div className="mt-[38px] flex flex-wrap gap-3.5">
          <PillLink link={primaryCta} variant="primary" />
          <PillLink link={secondaryCta} variant="secondary" />
        </div>
      </div>

      <div className="relative h-[480px] min-w-0 flex-[1_1_480px] sm:h-[560px]">
        <div
          aria-hidden="true"
          className="absolute right-5 top-0 h-[440px] w-[380px] max-w-[80%] rounded-[190px_190px_24px_24px] bg-olive sm:h-[520px]"
        />
        <div aria-hidden="true" className="absolute right-0 top-10 h-[120px] w-[120px] rounded-full bg-terracotta" />
        <div aria-hidden="true" className="absolute bottom-[30px] left-2.5 h-[200px] w-[200px] rounded-full bg-blush" />
        <LeafSprig />
        <DashboardPreview {...preview} />
      </div>
    </section>
  );
}

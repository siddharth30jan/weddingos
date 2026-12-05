import Link from "next/link";

export function CallToAction() {
  return (
    <section className="mx-auto max-w-[1200px] px-4 py-20 sm:px-6 sm:py-24">
      <div className="relative overflow-hidden rounded-[32px] bg-olive px-6 py-16 text-center text-cream sm:px-8 sm:py-[88px]">
        <div
          aria-hidden="true"
          className="absolute -bottom-20 -left-[60px] h-60 w-60 rounded-full bg-sage opacity-35"
        />
        <div
          aria-hidden="true"
          className="absolute -right-10 -top-[60px] h-[200px] w-[200px] rounded-full bg-terracotta opacity-55"
        />
        <h2 className="relative mx-auto my-0 max-w-[720px] font-serif text-[clamp(2.6rem,7vw,4rem)] font-medium leading-[1.02]">
          Let&apos;s begin your <em>forever</em> planning
        </h2>
        <p className="relative mx-auto mt-5 max-w-[480px] text-[17px] text-on-olive">
          Create your workspace with an email and a password.
        </p>
        <div className="relative mt-9 flex flex-wrap justify-center gap-3.5">
          <Link
            href="/signup"
            className="rounded-full bg-cream px-8 py-[17px] text-base font-semibold text-olive-deep no-underline transition-colors hover:bg-white"
          >
            Create your workspace
          </Link>
          <Link
            href="/signin"
            className="rounded-full border border-sage px-7 py-[17px] text-base text-cream no-underline transition-colors hover:bg-olive-deep"
          >
            Sign in
          </Link>
        </div>
      </div>
    </section>
  );
}

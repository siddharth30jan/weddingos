import { SiteHeader } from "@/components/home/SiteHeader";
import { Hero } from "@/components/home/Hero";
import { Features } from "@/components/home/Features";
import { Together } from "@/components/home/Together";
import { GuestsSection } from "@/components/home/GuestsSection";
import { GallerySection } from "@/components/home/GallerySection";
import { HowItWorks } from "@/components/home/HowItWorks";
import { CallToAction } from "@/components/home/CallToAction";
import { SiteFooter } from "@/components/home/SiteFooter";

export default function HomePage() {
  return (
    <div className="overflow-x-hidden">
      <SiteHeader />
      <main id="top">
        <Hero />
        <Features />
        <Together />
        <GuestsSection />
        <GallerySection />
        <HowItWorks />
        <CallToAction />
      </main>
      <SiteFooter />
    </div>
  );
}

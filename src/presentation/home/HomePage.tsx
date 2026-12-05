import { SiteHeader } from "./SiteHeader";
import { Hero } from "./Hero";
import { Features } from "./Features";
import { Together } from "./Together";
import { GuestsSection } from "./GuestsSection";
import { GallerySection } from "./GallerySection";
import { HowItWorks } from "./HowItWorks";
import { CallToAction } from "./CallToAction";
import { SiteFooter } from "./SiteFooter";
import type {
  CallToActionProps,
  FeaturesProps,
  FooterProps,
  GalleryProps,
  GuestsProps,
  HeaderProps,
  HeroProps,
  HowItWorksProps,
  TogetherProps,
} from "./types";

export interface HomePageProps {
  header: HeaderProps;
  hero: HeroProps;
  features: FeaturesProps;
  together: TogetherProps;
  guests: GuestsProps;
  gallery: GalleryProps;
  howItWorks: HowItWorksProps;
  callToAction: CallToActionProps;
  footer: FooterProps;
}

/** Lays out the homepage sections. Pure presentation: everything comes in through props. */
export function HomePage(props: HomePageProps) {
  return (
    <div className="overflow-x-hidden">
      <SiteHeader {...props.header} />
      <main id="main" tabIndex={-1} className="outline-none">
        <Hero {...props.hero} />
        <Features {...props.features} />
        <Together {...props.together} />
        <GuestsSection {...props.guests} />
        <GallerySection {...props.gallery} />
        <HowItWorks {...props.howItWorks} />
        <CallToAction {...props.callToAction} />
      </main>
      <SiteFooter {...props.footer} />
    </div>
  );
}

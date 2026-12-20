import { Preloader } from "@/components/site/Preloader";
import { Hero } from "@/components/home/Hero";
import { Steps } from "@/components/home/Steps";
import { Destinations } from "@/components/home/Destinations";
import { Ways } from "@/components/home/Ways";
import { Why } from "@/components/home/Why";
import { Partners } from "@/components/home/Partners";
import { HelpCloud } from "@/components/home/HelpCloud";
import { TravelHub } from "@/components/home/TravelHub";
import { Suspense } from "react";

export default function HomePage() {
  return (
    <>
      <Preloader />
      <Hero />
      <Steps />
      <Destinations />
      <Ways />
      <Suspense fallback={null}><TravelHub /></Suspense>
      <Why />
      <Partners />
      <HelpCloud />
    </>
  );
}

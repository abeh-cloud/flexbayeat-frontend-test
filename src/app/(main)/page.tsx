import FeaturedKitchens from "@/components/landing/FeaturedKitchens";
import Hero from "@/components/landing/Hero";
import TopCategories from "@/components/landing/TopCategories";
import TrendingMeals from "@/components/landing/TrendingMeals";
import HowItWorks from "@/components/landing/HowItWorks";
import JoinNetwork from "@/components/landing/JoinNetwork";

export default function Home() {
  return (
    <div>
      <Hero />
      <TopCategories />
      <TrendingMeals />
      <FeaturedKitchens />
      <HowItWorks />
      <JoinNetwork />
    </div>
  );
}

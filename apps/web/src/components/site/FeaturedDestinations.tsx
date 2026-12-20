"use client";

import { usePublicCatalog } from "@/lib/usePublicCatalog";
import { CityCard } from "@/components/site/Cards";
import { Skeleton } from "@/components/ui/Feedback";
import { FEATURED_FALLBACK, cityImage, slugify } from "@/lib/site";

const PREFERRED = ["Ella", "Mirissa", "Sigiriya", "Kandy", "Galle", "Yala", "Nuwara Eliya", "Trincomalee"];

export function FeaturedDestinations() {
  const { cities, loading } = usePublicCatalog();
  if (loading) {
    return <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:gap-6">{[0, 1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="aspect-[4/5]" />)}</div>;
  }
  const live = cities.filter((city) => city.name !== "Colombo")
    .sort((a, b) => rank(a.name) - rank(b.name)).slice(0, 6)
    .map((city) => ({ name: city.name, region: city.region, image: cityImage(city.name, city.imageUrl),
      line: city.description, count: city.places.length }));
  const items = live.length >= 3 ? live : FEATURED_FALLBACK.map((item) => ({ ...item, count: undefined }));
  return (
    <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:gap-6">
      {items.map((item) => (
        <CityCard key={item.name} href={`/destinations/${slugify(item.name)}`} name={item.name}
          region={item.region} image={item.image} line={item.line} count={item.count} />
      ))}
    </div>
  );
}

function rank(name: string) {
  const index = PREFERRED.indexOf(name);
  return index === -1 ? 99 : index;
}

import Image from "next/image";

export function TravelGallery({
  images,
}: {
  images: { src: string; label: string }[];
}) {
  return (
    <figure>
      <div className="grid gap-3 sm:grid-cols-3">
        {images.map((image) => (
          <div
            className="relative h-48 overflow-hidden rounded-2xl"
            key={image.src}
          >
            <Image
              src={image.src}
              alt={image.label}
              fill
              sizes="(max-width:640px) 100vw, 33vw"
              className="object-cover"
            />
          </div>
        ))}
      </div>
      <figcaption className="mt-2 text-xs">
        Illustrative destination scenery. Accommodation and individual services
        are confirmed separately.
      </figcaption>
    </figure>
  );
}

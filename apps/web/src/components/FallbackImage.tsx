"use client";

import Image, { type ImageProps } from "next/image";
import { handleImageError } from "@/lib/imageFallback";

type FallbackImageProps = Omit<ImageProps, "onError">;

export function FallbackImage(props: FallbackImageProps) {
  return <Image {...props} onError={handleImageError} />;
}

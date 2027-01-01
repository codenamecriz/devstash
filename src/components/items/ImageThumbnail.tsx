"use client";

import { useEffect, useRef, useState } from "react";
import { ImageOff } from "lucide-react";

interface ImageThumbnailProps {
  src: string;
  alt: string;
}

// Fills its parent; zooms in when the closest `group` is hovered
export function ImageThumbnail({ src, alt }: ImageThumbnailProps) {
  const imageRef = useRef<HTMLImageElement>(null);
  const [failed, setFailed] = useState(false);

  // Set after hydration so a load error can't fire before onError is attached
  useEffect(() => {
    if (imageRef.current) imageRef.current.src = src;
  }, [src]);

  if (failed) {
    return (
      <div className="flex size-full items-center justify-center">
        <ImageOff aria-label="This image can't be displayed" className="size-6 text-muted-foreground" />
      </div>
    );
  }

  return (
    // next/image can't optimize these: they need the user's session
    // eslint-disable-next-line @next/next/no-img-element
    <img
      ref={imageRef}
      alt={alt}
      loading="lazy"
      onError={() => setFailed(true)}
      className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
    />
  );
}

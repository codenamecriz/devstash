"use client";

import { useEffect, useRef, useState } from "react";

interface ImagePreviewProps {
  // A picked file, or the URL of a stored one
  source: File | string;
  alt: string;
}

export function ImagePreview({ source, alt }: ImagePreviewProps) {
  const imageRef = useRef<HTMLImageElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const image = imageRef.current;
    if (!image) return;
    if (typeof source === "string") {
      image.src = source;
      return;
    }
    const url = URL.createObjectURL(source);
    image.src = url;
    return () => URL.revokeObjectURL(url);
  }, [source]);

  if (failed) {
    return <p className="text-sm text-muted-foreground">This image can&apos;t be displayed.</p>;
  }

  return (
    // next/image can't optimize these: they are local files or need the user's session
    // eslint-disable-next-line @next/next/no-img-element
    <img
      ref={imageRef}
      alt={alt}
      onError={() => setFailed(true)}
      className="mx-auto max-h-80 min-h-24 max-w-full rounded-md bg-muted object-contain"
    />
  );
}

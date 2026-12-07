import Image from "next/image";

/** Decorative beside the product name; labelled when displayed on its own. */
export default function BrandIcon({ size = 32, labelled = false, className = "" }: {
  size?: number;
  labelled?: boolean;
  className?: string;
}) {
  return <Image src="/icon.svg?brand=book-quill-v1" width={size} height={size}
    alt={labelled ? "Literary" : ""} aria-hidden={labelled ? undefined : true}
    unoptimized className={`shrink-0 ${className}`} />;
}

import Image from "next/image";

type BusinessLogoProps = {
  className?: string;
  logoUrl: null | string;
  storeName: string;
};

export function BusinessLogo({ className = "size-16", logoUrl, storeName }: BusinessLogoProps) {
  if (!logoUrl) {
    return (
      <span
        aria-label={`نشان ${storeName}`}
        className={`grid shrink-0 place-items-center rounded-[1.35rem] bg-primary text-xl font-extrabold text-white ${className}`}
        role="img"
      >
        {storeName.trim().slice(0, 1) || "P"}
      </span>
    );
  }

  if (logoUrl.startsWith("/")) {
    return (
      <span
        className={`relative block shrink-0 overflow-hidden rounded-[1.35rem] bg-white ${className}`}
      >
        <Image
          alt={`لوگوی ${storeName}`}
          className="object-contain p-1"
          fill
          sizes="96px"
          src={logoUrl}
          unoptimized
        />
      </span>
    );
  }

  return (
    // Legacy store logos may point to arbitrary HTTPS hosts that cannot be allow-listed in advance.
    // biome-ignore lint/performance/noImgElement: compatibility with previously saved remote logo URLs
    <img
      alt={`لوگوی ${storeName}`}
      className={`shrink-0 rounded-[1.35rem] bg-white object-contain p-1 ${className}`}
      height={96}
      referrerPolicy="no-referrer"
      src={logoUrl}
      width={96}
    />
  );
}

import Image from "next/image";

type BrandLogoProps = {
  className?: string;
  priority?: boolean;
};

export function BrandLogo({ className, priority = false }: BrandLogoProps) {
  return (
    <Image
      alt="PagePilot"
      className={className}
      height={741}
      priority={priority}
      sizes="(max-width: 1024px) 176px, 148px"
      src="/brand/pagepilot-logo.png"
      width={2123}
    />
  );
}

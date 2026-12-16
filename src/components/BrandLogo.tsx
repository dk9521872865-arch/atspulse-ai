import Link from "next/link";

interface BrandLogoProps {
  href?: string;
  size?: "sm" | "md";
  showTagline?: boolean;
}

export function BrandLogoMark({
  className = "h-9 w-9",
}: {
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id="atspulse-bg"
          x1="0"
          y1="0"
          x2="40"
          y2="40"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#2563EB" />
          <stop offset="100%" stopColor="#4338CA" />
        </linearGradient>
        <linearGradient
          id="atspulse-wave"
          x1="8"
          y1="24"
          x2="32"
          y2="16"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#34D399" />
          <stop offset="100%" stopColor="#A7F3D0" />
        </linearGradient>
      </defs>

      <rect width="40" height="40" rx="11" fill="url(#atspulse-bg)" />

      {/* Document outline */}
      <path
        d="M12.5 8.5H23.2L28.5 13.8V29.5C28.5 30.6046 27.6046 31.5 26.5 31.5H12.5C11.3954 31.5 10.5 30.6046 10.5 29.5V10.5C10.5 9.39543 11.3954 8.5 12.5 8.5Z"
        fill="white"
        fillOpacity="0.14"
        stroke="white"
        strokeOpacity="0.85"
        strokeWidth="1.6"
      />
      <path
        d="M23 8.5V14H28.5"
        stroke="white"
        strokeOpacity="0.85"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />

      {/* Top resume lines */}
      <path
        d="M14 14.5H20"
        stroke="white"
        strokeOpacity="0.7"
        strokeWidth="1.7"
        strokeLinecap="round"
      />

      {/* Emerald ATS Pulse / Checkmark Wave */}
      <path
        d="M9.5 23.5H14.2L16.8 18.8L19.8 26.2L22.6 21.2L24.5 23.5H30.5"
        stroke="url(#atspulse-wave)"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function BrandLogo({
  href = "/",
  size = "md",
  showTagline = false,
}: BrandLogoProps) {
  const iconSize = size === "sm" ? "h-7 w-7" : "h-9 w-9";
  const textSize = size === "sm" ? "text-sm" : "text-base";

  return (
    <Link href={href} className="inline-flex items-center gap-2.5">
      <BrandLogoMark className={`${iconSize} shrink-0 shadow-xs`} />
      <div className="flex flex-col leading-none">
        <span className={`${textSize} font-extrabold tracking-tight text-slate-900`}>
          ATSPulse<span className="text-blue-600">.ai</span>
        </span>
        {showTagline && (
          <span className="hidden text-[11px] font-medium text-slate-500 sm:inline">
            India + Global ATS Tailor
          </span>
        )}
      </div>
    </Link>
  );
}

interface SquidMarkProps {
  className?: string;
  inverted?: boolean;
}

export function AzureSquidMark({ className = 'w-12 h-12', inverted = false }: SquidMarkProps) {
  return (
    <span
      className={`inline-flex items-center justify-center shrink-0 bg-transparent ${
        inverted ? 'drop-shadow-[0_0_14px_rgba(0,212,255,0.28)]' : ''
      } ${className}`}
    >
      <img
        src="/assets/brand/squid-mark.png"
        alt="Azure Squid logo"
        width={56}
        height={56}
        decoding="async"
        className="w-full h-full object-contain"
      />
    </span>
  );
}

interface SquidWordmarkProps {
  className?: string;
  onDark?: boolean;
}

export function AzureSquidWordmark({
  className = '',
  onDark = false,
}: SquidWordmarkProps) {
  return (
    <span
      className={`inline-flex items-center font-display font-semibold uppercase tracking-[0.14em] text-sm sm:text-[15px] leading-none whitespace-nowrap select-none ${
        onDark ? 'text-[#FAFAF7]' : 'text-[#0B1A30]'
      } ${className}`}
    >
      <span className={onDark ? 'text-[#00D4FF]' : 'text-[#1155CC]'}>AZURE</span>
      <span className="ml-[0.36em]">SQUID</span>
    </span>
  );
}

interface AzureSquidLogoProps {
  onDark?: boolean;
}

export function AzureSquidLogo({ onDark = false }: AzureSquidLogoProps) {
  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
      <AzureSquidMark
        className={onDark ? 'w-11 h-11' : 'w-11 h-11 sm:w-12 sm:h-12'}
        inverted={onDark}
      />
      <AzureSquidWordmark onDark={onDark} />
    </span>
  );
}

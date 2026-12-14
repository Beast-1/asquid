interface SquidMarkProps {
  className?: string;
  inverted?: boolean;
}

export function AzureSquidMark({ className = 'w-9 h-9', inverted = false }: SquidMarkProps) {
  return (
    <span
      className={`inline-flex items-center justify-center overflow-hidden rounded-lg bg-white shrink-0 ${
        inverted ? 'p-0.5 shadow-sm' : 'p-0.5 border border-[#0B1A30]/12'
      } ${className}`}
    >
      <img
        src="/assets/aistudio/image_e168b809.png"
        alt="Azure Squid Properties mark"
        className="w-full h-full object-contain scale-[1.18]"
      />
    </span>
  );
}

interface AzureSquidLogoProps {
  compact?: boolean;
  onDark?: boolean;
}

export function AzureSquidLogo({ compact = false, onDark = false }: AzureSquidLogoProps) {
  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
      <AzureSquidMark className={onDark ? 'w-10 h-10 rounded-xl' : 'w-9 h-9'} inverted={onDark} />
      <span
        className={`font-serif font-semibold tracking-tight text-lg leading-none whitespace-nowrap ${
          onDark ? 'text-[#FAFAF7]' : 'text-[#0B1A30]'
        }`}
      >
        {compact ? 'Azure Squid' : 'Azure Squid Properties'}
      </span>
    </span>
  );
}

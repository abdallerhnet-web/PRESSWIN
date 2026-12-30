/** Decorative round stamp. Words are brand names, so they are not translated. */
export function Stamp({ className }: { className?: string }) {
  return (
    <svg aria-hidden lang="en" viewBox="0 0 120 120" className={className} fill="none" stroke="currentColor">
      <circle cx="60" cy="60" r="57" strokeWidth="3" />
      <circle cx="60" cy="60" r="38" strokeWidth="1.5" />
      <path id="stamp-ring" d="M60 13a47 47 0 1 1-.1 0" stroke="none" />
      <text fill="currentColor" stroke="none" fontSize="10.5" fontWeight="700" letterSpacing="1.5">
        <textPath href="#stamp-ring" textLength="290">PRESSWIN • STELLAR TESTNET •</textPath>
      </text>
      <path d="M60 37l6.5 15.500 16.5 1.500-12.500 11 3.800 16.500L60 73l-14.300 8.500 3.800-16.500-12.500-11 16.500-1.500z" fill="currentColor" stroke="none" />
    </svg>
  );
}

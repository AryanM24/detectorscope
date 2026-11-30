export function Logo({ size = 24, className }: { size?: number; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="8.25" strokeWidth="1.75" fill="none" stroke="currentColor" />
      <rect x="7.5" y="10.75" width="9" height="2.5" rx="1.25" fill="var(--ai)" />
    </svg>
  )
}

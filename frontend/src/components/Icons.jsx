/**
 * Bespoke editorial SVG brand mark and icons for OliveLedger CRM.
 * Designed specifically for an olive-and-beige studio aesthetic.
 */

export function BrandEmblem({ className = 'w-9 h-9' }) {
  return (
    <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
      <rect x="2" y="2" width="36" height="36" rx="10" fill="#3B4B33" stroke="#7A8F6B" strokeWidth="1.5" />
      <path
        d="M12 27C12 18.5 18.5 12 27 12C27 20.5 20.5 27 12 27Z"
        fill="#E9DFCE"
        fillOpacity="0.92"
      />
      <path
        d="M13 26L25 14"
        stroke="#2B3725"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
      <circle cx="26.5" cy="26.5" r="3" fill="#C97B4B" />
    </svg>
  )
}

export function IconOverview({ className = 'w-4 h-4' }) {
  return (
    <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <rect x="2.5" y="2.5" width="6" height="6" rx="1.5" stroke="currentColor" strokeWidth="1.6" />
      <rect x="11.5" y="2.5" width="6" height="6" rx="1.5" stroke="currentColor" strokeWidth="1.6" />
      <rect x="2.5" y="11.5" width="6" height="6" rx="1.5" stroke="currentColor" strokeWidth="1.6" />
      <path d="M11.5 14.5H17.5M14.5 11.5V17.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  )
}

export function IconLedger({ className = 'w-4 h-4' }) {
  return (
    <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <rect x="3" y="3" width="14" height="14" rx="2.5" stroke="currentColor" strokeWidth="1.6" />
      <path d="M6.5 7.5H13.5M6.5 10.5H13.5M6.5 13.5H10.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  )
}

export function IconDuplicateRings({ className = 'w-4 h-4' }) {
  return (
    <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <circle cx="8" cy="10" r="4.75" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="12.5" cy="10" r="4.75" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  )
}

export function IconHourglass({ className = 'w-4 h-4' }) {
  return (
    <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <path d="M5.5 3.5H14.5M5.5 16.5H14.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <path
        d="M6.5 3.5C6.5 7.2 10 8.8 10 10C10 11.2 6.5 12.8 6.5 16.5H13.5C13.5 12.8 10 11.2 10 10C10 8.8 13.5 7.2 13.5 3.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function IconQuill({ className = 'w-4 h-4' }) {
  return (
    <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <path
        d="M16.5 3.5C12.5 3.5 8.5 6 6.5 10.5L5 15L9.5 13.5C14 11.5 16.5 7.5 16.5 3.5Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path d="M3.5 16.5L8.5 11.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  )
}

export function IconScrollLog({ className = 'w-4 h-4' }) {
  return (
    <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <circle cx="5" cy="6" r="1.4" fill="currentColor" />
      <circle cx="5" cy="10" r="1.4" fill="currentColor" />
      <circle cx="5" cy="14" r="1.4" fill="currentColor" />
      <path d="M8.5 6H16M8.5 10H16M8.5 14H13.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  )
}

export function IconPulseRun({ className = 'w-4 h-4' }) {
  return (
    <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <path
        d="M2.5 10H6L8.2 5L11.8 15L14 10H17.5"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function IconCheckSeal({ className = 'w-4 h-4' }) {
  return (
    <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <circle cx="10" cy="10" r="7" stroke="currentColor" strokeWidth="1.6" />
      <path d="M7 10.2L9.1 12.3L13.3 7.8" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function IconSearchGlass({ className = 'w-4 h-4' }) {
  return (
    <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <circle cx="9" cy="9" r="5.5" stroke="currentColor" strokeWidth="1.6" />
      <path d="M13.2 13.2L17 17" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  )
}

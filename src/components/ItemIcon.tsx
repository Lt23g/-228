import type { ItemType } from '../shared/types';

interface ItemIconProps {
  type: ItemType | 'vodka' | 'smoke' | 'revolver' | 'spin' | 'target';
  className?: string;
}

export function ItemIcon({ type, className = 'w-5 h-5' }: ItemIconProps) {
  switch (type) {
    case 'handcuffs':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <circle cx="7" cy="14" r="4.5" stroke="#cbd5e1" strokeWidth="2.2" />
          <circle cx="17" cy="14" r="4.5" stroke="#cbd5e1" strokeWidth="2.2" />
          <path d="M9.5 10L12 7.5L14.5 10" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="5.5" y="8" width="3" height="2.4" rx="0.6" fill="#64748b" />
          <rect x="15.5" y="8" width="3" height="2.4" rx="0.6" fill="#64748b" />
        </svg>
      );
    case 'magnifier':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <circle cx="10.5" cy="10.5" r="6" fill="rgba(234,179,8,0.16)" stroke="#eab308" strokeWidth="2.2" />
          <path d="M15.2 15.2L20.5 20.5" stroke="#b45309" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M8 8.5A3.5 3.5 0 0 1 11.5 7" stroke="#fef08a" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
    case 'beer':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M9.5 3H14.5V6.5L16.5 10V20C16.5 20.8 15.8 21.5 15 21.5H9C8.2 21.5 7.5 20.8 7.5 20V10L9.5 6.5V3Z" fill="#78350f" stroke="#f59e0b" strokeWidth="1.7" />
          <rect x="8.5" y="12" width="7" height="5" fill="#fde68a" opacity="0.85" />
          <path d="M9 3H15" stroke="#fbbf24" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'hacksaw':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M4 15V9C4 7.8 5 7 6.2 7H16.5C17.6 7 18.5 7.9 18.5 9V15" stroke="#94a3b8" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M4 15L6 17L8 15L10 17L12 15L14 17L16 15L18.5 15" stroke="#ef4444" strokeWidth="2" strokeLinejoin="round" />
          <path d="M18.5 10H21V16.5H18.5" stroke="#b45309" strokeWidth="2.4" strokeLinejoin="round" />
        </svg>
      );
    case 'cigarette':
    case 'smoke':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <rect x="3" y="13.5" width="12.5" height="4" rx="0.8" fill="#ede6db" />
          <rect x="15.5" y="13.5" width="5.5" height="4" rx="0.8" fill="#d97706" />
          <rect x="2.2" y="13.5" width="2.2" height="4" rx="0.4" fill="#ef4444" />
          <path d="M4 11C4 8.5 6.5 8.5 6.5 6C6.5 4.8 5.8 4 5.2 3.5" stroke="#cbd5e1" strokeWidth="1.6" strokeLinecap="round" opacity="0.8" />
          <path d="M7.8 11C7.8 9 9.8 9 9.8 7" stroke="#94a3b8" strokeWidth="1.4" strokeLinecap="round" opacity="0.65" />
        </svg>
      );
    case 'inverter':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <rect x="4" y="6" width="16" height="12" rx="2.5" fill="rgba(56,189,248,0.14)" stroke="#38bdf8" strokeWidth="2" />
          <path d="M12.5 8.5L9.5 12.5H12.5L11.5 15.5L14.5 11.5H11.5L12.5 8.5Z" fill="#7dd3fc" />
        </svg>
      );
    case 'adrenaline':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M18.5 3.5L20.5 5.5M14.5 5.5L18.5 9.5M6.5 17.5L3.5 20.5" stroke="#86efac" strokeWidth="2" strokeLinecap="round" />
          <path d="M16.5 7.5L9.5 14.5L6.5 14.5L6.5 17.5L9.5 17.5L16.5 10.5" fill="rgba(34,197,94,0.28)" stroke="#4ade80" strokeWidth="1.9" strokeLinejoin="round" />
        </svg>
      );
    case 'vodka':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M6.5 6H17.5L15.8 19.5H8.2L6.5 6Z" fill="rgba(110,231,183,0.18)" stroke="#6ee7b7" strokeWidth="1.9" strokeLinejoin="round" />
          <path d="M7.5 11.5H16.5" stroke="#a7f3d0" strokeWidth="1.5" />
        </svg>
      );
    case 'spin':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="8.5" stroke="#cbd5e1" strokeWidth="2" />
          <circle cx="12" cy="7.2" r="1.7" fill="#d9a75a" />
          <circle cx="16.2" cy="9.6" r="1.7" fill="#64748b" />
          <circle cx="16.2" cy="14.4" r="1.7" fill="#64748b" />
          <circle cx="12" cy="16.8" r="1.7" fill="#64748b" />
          <circle cx="7.8" cy="14.4" r="1.7" fill="#64748b" />
          <circle cx="7.8" cy="9.6" r="1.7" fill="#64748b" />
          <circle cx="12" cy="12" r="1.3" fill="#e2e8f0" />
        </svg>
      );
    case 'target':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="7.5" stroke="#f2c97d" strokeWidth="1.9" />
          <path d="M12 2.5V6.5M12 17.5V21.5M2.5 12H6.5M17.5 12H21.5" stroke="#f2c97d" strokeWidth="1.9" strokeLinecap="round" />
          <circle cx="12" cy="12" r="1.8" fill="#ef4444" />
        </svg>
      );
    case 'revolver':
    default:
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M4 11H19.5V14H13.5L12 16H9.5L8 20H4.5L6.5 14H4V11Z" fill="#fca5a5" stroke="#181212" strokeWidth="1.2" strokeLinejoin="round" />
          <rect x="8.5" y="10.2" width="4.5" height="4.2" rx="0.6" fill="#e2e8f0" />
          <path d="M18 9.2L19.5 11H17.5L18 9.2Z" fill="#fca5a5" />
        </svg>
      );
  }
}

export function VitalityHearts({ hp, maxHp }: { hp: number; maxHp: number }) {
  return (
    <span className="inline-flex items-center gap-1" aria-label={`Здоровье: ${hp} из ${maxHp}`}>
      {Array.from({ length: maxHp }).map((_, idx) => {
        const filled = idx < hp;
        return (
          <svg
            key={idx}
            viewBox="0 0 20 20"
            className="w-4 h-4 shrink-0"
            aria-hidden="true"
          >
            <path
              d="M10 17.2L8.7 16C4.2 11.9 1.5 9.4 1.5 6.3C1.5 3.8 3.5 1.8 6 1.8C7.4 1.8 8.8 2.5 10 3.7C11.2 2.5 12.6 1.8 14 1.8C16.5 1.8 18.5 3.8 18.5 6.3C18.5 9.4 15.8 11.9 11.3 16L10 17.2Z"
              fill={filled ? '#dc2626' : 'rgba(255,255,255,0.06)'}
              stroke={filled ? '#fca5a5' : 'rgba(255,255,255,0.28)'}
              strokeWidth="1.4"
            />
          </svg>
        );
      })}
    </span>
  );
}

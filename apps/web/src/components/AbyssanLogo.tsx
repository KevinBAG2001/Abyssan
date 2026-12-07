import { cn } from '../lib/utils';

type TamanoLogo = 'sm' | 'md' | 'lg';

const TAMANOS: Record<TamanoLogo, string> = {
  sm: 'h-6 w-6',
  md: 'h-7 w-7',
  lg: 'h-8 w-8',
};

type Props = {
  className?: string;
  alt?: string;
  tamano?: TamanoLogo;
};

/** Emblema geométrico de Abyssan alineado a los tokens del tema oscuro. */
export function AbyssanLogo({ className, alt = 'Abyssan', tamano = 'md' }: Props) {
  return (
    <svg
      role="img"
      aria-label={alt}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn(TAMANOS[tamano], 'shrink-0', className)}
    >
      <rect
        x="1.5"
        y="1.5"
        width="29"
        height="29"
        rx="7"
        fill="var(--color-surface-container-high)"
        stroke="var(--color-primary-fixed)"
        strokeWidth="1.5"
      />
      <path
        d="M11 8.5V23.5M11 16C11 13.5 14.5 13 18.5 13C20.4 13 21.5 12 21.5 10.5"
        stroke="var(--color-on-surface)"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <circle cx="11" cy="8.5" r="2.5" fill="var(--color-primary-fixed)" />
      <circle cx="11" cy="23.5" r="2.5" fill="var(--color-secondary)" />
      <circle cx="21.5" cy="10.5" r="2.5" fill="var(--color-primary-fixed)" />
    </svg>
  );
}

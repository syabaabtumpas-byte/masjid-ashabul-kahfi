import type { ReactNode } from 'react';
import { cn } from '../lib/format';

/** Pola ornamen islami (rosette bintang) sebagai lapisan latar transparan. */
export function GeometricPattern({ className, opacity }: { className?: string; opacity?: number }) {
  return (
    <div
      className={cn('geo-pattern', className)}
      aria-hidden="true"
      style={opacity === undefined ? undefined : { opacity }}
    />
  );
}

export function OrnamentDivider({ className }: { className?: string }) {
  return (
    <div className={cn('ornament-divider', className)} aria-hidden="true">
      <span />
      <svg viewBox="0 0 104 28" width="104" height="28">
        <g fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M6 15h22 M76 15h22" />
          <path d="M35 15l3.5-3.5L42 15l-3.5 3.5z" fill="currentColor" stroke="none" opacity="0.8" />
          <path d="M62 15l3.5-3.5L69 15l-3.5 3.5z" fill="currentColor" stroke="none" opacity="0.8" />
          <path d="M41 23V16l7-9.6 7 9.6v7" />
          <path d="M38.5 23h19" />
          <path d="M45 23v-4.3c0-2.1 1.3-3.5 3-5.2 1.7 1.7 3 3.1 3 5.2V23" opacity="0.6" />
          <path d="M48.6 0.6a2.4 2.4 0 1 0 2.8 3.9A2.9 2.9 0 1 1 48.6.6Z" fill="currentColor" stroke="none" />
        </g>
      </svg>
      <span />
    </div>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  lead,
  align = 'left',
  light = false,
  action,
}: {
  eyebrow: string;
  title: ReactNode;
  lead?: string;
  align?: 'left' | 'center';
  light?: boolean;
  action?: ReactNode;
}) {
  return (
    <div className={cn('section-heading', `section-heading--${align}`, light && 'section-heading--light')}>
      <div className="section-heading__main">
        <span className="eyebrow">{eyebrow}</span>
        <h2>{title}</h2>
        {lead && <p>{lead}</p>}
      </div>
      {action && <div className="section-heading__action">{action}</div>}
    </div>
  );
}

export function PageHero({
  eyebrow,
  title,
  lead,
  children,
}: {
  eyebrow: string;
  title: ReactNode;
  lead?: string;
  children?: ReactNode;
}) {
  return (
    <section className="page-hero">
      <GeometricPattern className="page-hero__pattern" />
      <div className="page-hero__glow" aria-hidden="true" />
      <div className="container page-hero__inner">
        <span className="eyebrow eyebrow--light">{eyebrow}</span>
        <h1>{title}</h1>
        {lead && <p>{lead}</p>}
        {children && <div className="page-hero__extra">{children}</div>}
      </div>
      <svg className="page-hero__arch" viewBox="0 0 600 420" aria-hidden="true">
        <path d="M300 20C190 125 90 190 90 300v120h420V300c0-110-100-175-210-280Z" fill="none" stroke="currentColor" strokeWidth="1.4" />
        <path d="M300 62C210 150 130 205 130 302v118h340V302c0-97-80-152-170-240Z" fill="none" stroke="currentColor" strokeWidth="0.8" opacity="0.6" />
      </svg>
    </section>
  );
}

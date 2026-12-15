import React from 'react';
import { Link } from 'react-router-dom';
import { LucideIcon } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  accent?: 'purple' | 'navy' | 'green' | 'amber' | 'sky';
  trend?: string;
  to?: string;
  onClick?: () => void;
}

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  subtitle,
  icon: Icon,
  accent = 'purple',
  trend,
  to,
  onClick,
}) => {
  const accentStyles = {
    purple: {
      iconBg: 'bg-purple-50 text-purple-700 ring-purple-100',
      badge: 'text-purple-700 bg-purple-50',
    },
    navy: {
      iconBg: 'bg-indigo-50 text-indigo-900 ring-indigo-100',
      badge: 'text-indigo-700 bg-indigo-50',
    },
    green: {
      iconBg: 'bg-emerald-50 text-emerald-700 ring-emerald-100',
      badge: 'text-emerald-700 bg-emerald-50',
    },
    amber: {
      iconBg: 'bg-amber-50 text-amber-700 ring-amber-100',
      badge: 'text-amber-700 bg-amber-50',
    },
    sky: {
      iconBg: 'bg-sky-50 text-sky-700 ring-sky-100',
      badge: 'text-sky-700 bg-sky-50',
    },
  }[accent];

  const isInteractive = Boolean(to || onClick);

  const cardClasses = `group rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-sm transition-all duration-200 flex flex-col justify-between text-left w-full ${
    isInteractive
      ? 'cursor-pointer hover:-translate-y-1 hover:shadow-md hover:border-[#168D45]/40 active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#168D45] focus-visible:ring-offset-2'
      : 'hover:-translate-y-0.5 hover:shadow-md'
  }`;

  const isLongText = typeof value === 'string' && value.length > 14;

  const content = (
    <>
      <div className="flex items-start justify-between gap-2 sm:gap-4">
        <div className="min-w-0 flex-1">
          <p className="text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-slate-500 leading-snug">
            {title}
          </p>
          <p
            className={`mt-1.5 sm:mt-2 font-bold tracking-tight text-slate-900 font-heading ${
              isLongText
                ? 'text-base sm:text-lg break-all leading-snug'
                : 'text-2xl sm:text-3xl'
            }`}
          >
            {value}
          </p>
        </div>
        <div
          className={`flex h-9 w-9 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-xl ring-1 transition-transform duration-200 group-hover:scale-105 ${accentStyles.iconBg}`}
        >
          <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
        </div>
      </div>
      {(subtitle || trend) && (
        <div className="mt-2.5 sm:mt-3 flex flex-wrap items-center justify-between gap-1.5 text-[11px] sm:text-xs">
          {subtitle && <span className="text-slate-500 truncate">{subtitle}</span>}
          {trend && (
            <span className={`shrink-0 rounded-full px-2 py-0.5 font-medium ${accentStyles.badge}`}>
              {trend}
            </span>
          )}
        </div>
      )}
    </>
  );

  if (to) {
    return (
      <Link to={to} className={cardClasses} aria-label={`${title}: ${value}`}>
        {content}
      </Link>
    );
  }

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={cardClasses}
        aria-label={`${title}: ${value}`}
      >
        {content}
      </button>
    );
  }

  return <div className={cardClasses}>{content}</div>;
};

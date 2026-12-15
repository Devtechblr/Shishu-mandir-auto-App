import React from 'react';
import {
  CheckCircle2,
  Clock,
  FileEdit,
  AlertCircle,
  XCircle,
  ShieldCheck,
} from 'lucide-react';

interface StatusBadgeProps {
  status: string;
  size?: 'sm' | 'md';
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, size = 'sm' }) => {
  const padding = size === 'sm' ? 'px-2.5 py-0.5 text-xs' : 'px-3 py-1 text-xs';

  const config: Record<
    string,
    { bg: string; text: string; border: string; icon?: React.ReactNode }
  > = {
    Active: {
      bg: 'bg-emerald-50',
      text: 'text-emerald-700',
      border: 'border-emerald-200',
      icon: <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />,
    },
    Absent: {
      bg: 'bg-amber-50',
      text: 'text-amber-700',
      border: 'border-amber-200',
      icon: <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />,
    },
    Inactive: {
      bg: 'bg-slate-100',
      text: 'text-slate-600',
      border: 'border-slate-200',
      icon: <span className="h-1.5 w-1.5 rounded-full bg-slate-400" />,
    },
    Maintenance: {
      bg: 'bg-orange-50',
      text: 'text-orange-700',
      border: 'border-orange-200',
      icon: <AlertCircle className="h-3 w-3 text-orange-500" />,
    },
    Verified: {
      bg: 'bg-emerald-50',
      text: 'text-emerald-700',
      border: 'border-emerald-200',
      icon: <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />,
    },
    Approved: {
      bg: 'bg-emerald-50',
      text: 'text-emerald-700',
      border: 'border-emerald-200',
      icon: <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />,
    },
    Pending: {
      bg: 'bg-amber-50',
      text: 'text-amber-700',
      border: 'border-amber-200',
      icon: <Clock className="h-3.5 w-3.5 text-amber-600" />,
    },
    'Pending Approval': {
      bg: 'bg-indigo-50',
      text: 'text-indigo-700',
      border: 'border-indigo-200',
      icon: <Clock className="h-3.5 w-3.5 text-indigo-600" />,
    },
    'Pending Verification': {
      bg: 'bg-amber-50',
      text: 'text-amber-700',
      border: 'border-amber-200',
      icon: <Clock className="h-3.5 w-3.5 text-amber-600" />,
    },
    'Needs Review': {
      bg: 'bg-orange-50',
      text: 'text-orange-700',
      border: 'border-orange-200',
      icon: <AlertCircle className="h-3.5 w-3.5 text-orange-600" />,
    },
    Draft: {
      bg: 'bg-slate-100',
      text: 'text-slate-700',
      border: 'border-slate-200',
      icon: <FileEdit className="h-3.5 w-3.5 text-slate-500" />,
    },
    Rejected: {
      bg: 'bg-rose-50',
      text: 'text-rose-700',
      border: 'border-rose-200',
      icon: <XCircle className="h-3.5 w-3.5 text-rose-600" />,
    },
  };

  const style = config[status] || {
    bg: 'bg-slate-100',
    text: 'text-slate-700',
    border: 'border-slate-200',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-medium ${padding} ${style.bg} ${style.text} ${style.border}`}
    >
      {style.icon}
      {status}
    </span>
  );
};

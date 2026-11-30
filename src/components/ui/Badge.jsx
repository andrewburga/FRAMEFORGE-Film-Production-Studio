import React from 'react';
import { STATUS_BADGE_MAP } from '../../data/constants';

export default function Badge({ children, variant, status, className = '' }) {
  const cls = variant || STATUS_BADGE_MAP[status] || 'badge-neutral';
  return <span className={`badge ${cls} ${className}`}>{children || status}</span>;
}

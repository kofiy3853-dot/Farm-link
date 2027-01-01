'use client';

import { ShieldCheck, FileCheck2, Clock } from 'lucide-react';

interface VerificationBadgesProps {
  identityVerified: boolean;
  vehicleDocsVerified: boolean;
  compact?: boolean;
}

/**
 * Displays transporter identity verification separately from vehicle documentation
 * verification so users never conflate identity checks with vehicle compliance.
 */
export function VerificationBadges({
  identityVerified,
  vehicleDocsVerified,
  compact = false,
}: VerificationBadgesProps) {
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
      <span
        className="fl-log-pill"
        style={{
          color: identityVerified ? '#34d399' : '#fbbf24',
          backgroundColor: identityVerified ? 'rgba(16, 185, 129, 0.12)' : 'rgba(245, 158, 11, 0.1)',
          borderColor: identityVerified ? 'rgba(16, 185, 129, 0.3)' : 'rgba(245, 158, 11, 0.25)',
          fontSize: compact ? '0.7rem' : '0.74rem',
        }}
      >
        {identityVerified ? <ShieldCheck size={13} /> : <Clock size={13} />}
        {identityVerified ? 'Identity Verified' : 'Identity Pending'}
      </span>

      <span
        className="fl-log-pill"
        style={{
          color: vehicleDocsVerified ? '#6ee7b7' : '#94a3b8',
          backgroundColor: vehicleDocsVerified ? 'rgba(5, 150, 105, 0.14)' : 'rgba(148, 163, 184, 0.1)',
          borderColor: vehicleDocsVerified ? 'rgba(52, 211, 153, 0.3)' : 'rgba(148, 163, 184, 0.22)',
          fontSize: compact ? '0.7rem' : '0.74rem',
        }}
      >
        {vehicleDocsVerified ? <FileCheck2 size={13} /> : <Clock size={13} />}
        {vehicleDocsVerified ? 'Vehicle Docs Verified' : 'Vehicle Docs Pending'}
      </span>
    </div>
  );
}

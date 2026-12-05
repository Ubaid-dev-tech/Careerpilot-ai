import React from 'react';
import { COLORS, FONTS } from '../theme';

interface LogoProps {
  size?: number;
  variant?: 'dark' | 'light';
  showTagline?: boolean;
}

export const CareerPilotLogo: React.FC<LogoProps> = ({
  size = 56,
  variant = 'dark',
  showTagline = false,
}) => {
  const isDark = variant === 'dark';
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: size * 0.3,
      }}
    >
      <div
        style={{
          width: size,
          height: size,
          borderRadius: size * 0.24,
          background: isDark
            ? `linear-gradient(135deg, ${COLORS.emerald} 0%, ${COLORS.emeraldDark} 100%)`
            : COLORS.navy,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: isDark
            ? '0 12px 32px rgba(16, 185, 129, 0.35)'
            : '0 8px 20px rgba(15, 23, 42, 0.2)',
          flexShrink: 0,
        }}
      >
        <svg
          width={size * 0.6}
          height={size * 0.6}
          viewBox="0 0 24 24"
          fill="none"
          stroke={COLORS.white}
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="12" cy="12" r="9" />
          <polygon
            points="15.5 8.5 13.5 13.5 8.5 15.5 10.5 10.5 15.5 8.5"
            fill={COLORS.white}
          />
        </svg>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        <span
          style={{
            fontFamily: FONTS.display,
            fontSize: size * 0.56,
            fontWeight: 700,
            letterSpacing: '-0.025em',
            color: isDark ? COLORS.white : COLORS.navy,
            lineHeight: 1.05,
          }}
        >
          CareerPilot{' '}
          <span style={{ color: COLORS.emerald }}>AI</span>
        </span>
        {showTagline && (
          <span
            style={{
              fontFamily: FONTS.body,
              fontSize: size * 0.24,
              fontWeight: 500,
              color: isDark ? '#94A3B8' : COLORS.textMuted,
              letterSpacing: '0.02em',
            }}
          >
            Pakistan Career Intelligence
          </span>
        )}
      </div>
    </div>
  );
};

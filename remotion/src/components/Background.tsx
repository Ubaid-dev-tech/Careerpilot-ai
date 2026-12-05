import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion';
import { COLORS } from '../theme';

interface BackgroundProps {
  glowIntensity?: number;
  glowPosition?: 'center' | 'top' | 'split';
}

export const NavyGridBackground: React.FC<BackgroundProps> = ({
  glowIntensity = 1,
  glowPosition = 'center',
}) => {
  const frame = useCurrentFrame();
  const drift = interpolate(frame, [0, 300], [0, 40], {
    extrapolateRight: 'wrap',
  });

  const pulse = 0.88 + 0.12 * Math.sin(frame * 0.05);

  return (
    <AbsoluteFill
      style={{
        backgroundColor: COLORS.navy,
        overflow: 'hidden',
      }}
    >
      {/* Subtle architectural grid */}
      <AbsoluteFill
        style={{
          backgroundImage: `
            linear-gradient(to right, rgba(255, 255, 255, 0.035) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(255, 255, 255, 0.035) 1px, transparent 1px)
          `,
          backgroundSize: '64px 64px',
          backgroundPosition: `${drift}px ${drift * 0.5}px`,
        }}
      />

      {/* Emerald radial accents */}
      {glowPosition === 'center' && (
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: '50%',
            width: 1100,
            height: 700,
            transform: 'translate(-50%, -50%)',
            background: `radial-gradient(ellipse at center, rgba(16, 185, 129, ${
              0.22 * glowIntensity * pulse
            }) 0%, rgba(16, 185, 129, 0.05) 45%, transparent 72%)`,
            filter: 'blur(30px)',
          }}
        />
      )}

      {glowPosition === 'top' && (
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: '-180px',
            width: 1200,
            height: 600,
            transform: 'translateX(-50%)',
            background: `radial-gradient(ellipse at center, rgba(16, 185, 129, ${
              0.24 * glowIntensity * pulse
            }) 0%, transparent 70%)`,
            filter: 'blur(36px)',
          }}
        />
      )}

      {glowPosition === 'split' && (
        <>
          <div
            style={{
              position: 'absolute',
              left: '-120px',
              top: '-120px',
              width: 780,
              height: 780,
              background: `radial-gradient(circle, rgba(16, 185, 129, ${
                0.22 * glowIntensity * pulse
              }) 0%, transparent 65%)`,
              filter: 'blur(40px)',
            }}
          />
          <div
            style={{
              position: 'absolute',
              right: '-140px',
              bottom: '-140px',
              width: 820,
              height: 820,
              background: `radial-gradient(circle, rgba(16, 185, 129, ${
                0.18 * glowIntensity * pulse
              }) 0%, transparent 65%)`,
              filter: 'blur(40px)',
            }}
          />
        </>
      )}

      {/* Subtle vignette */}
      <AbsoluteFill
        style={{
          background:
            'radial-gradient(circle at 50% 50%, transparent 55%, rgba(7, 13, 25, 0.72) 100%)',
        }}
      />
    </AbsoluteFill>
  );
};

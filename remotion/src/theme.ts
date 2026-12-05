import { loadFont as loadDisplay } from '@remotion/google-fonts/WixMadeforDisplay';
import { loadFont as loadBody } from '@remotion/google-fonts/InstrumentSans';
import { loadFont as loadMono } from '@remotion/google-fonts/SourceCodePro';

const displayFont = loadDisplay('normal', {
  weights: ['600', '700'],
  subsets: ['latin'],
});

const bodyFont = loadBody('normal', {
  weights: ['400', '500', '600', '700'],
  subsets: ['latin'],
});

const monoFont = loadMono('normal', {
  weights: ['400', '500', '600'],
  subsets: ['latin'],
});

export const FONTS = {
  display: `${displayFont.fontFamily}, system-ui, -apple-system, sans-serif`,
  body: `${bodyFont.fontFamily}, system-ui, -apple-system, sans-serif`,
  mono: `${monoFont.fontFamily}, ui-monospace, SFMono-Regular, monospace`,
};

export const COLORS = {
  navy: '#0F172A',
  navyDeep: '#070D19',
  navyLight: '#1E293B',
  navyBorder: '#334155',
  emerald: '#10B981',
  emeraldDark: '#059669',
  emeraldLight: '#34D399',
  emeraldSoft: '#D1FAE5',
  emeraldText: '#065F46',
  white: '#FFFFFF',
  surface: '#F8FAFC',
  surfaceMuted: '#F1F5F9',
  borderLight: '#E2E8F0',
  textDark: '#0F172A',
  textMuted: '#475569',
  textSubtle: '#64748B',
  amber: '#F59E0B',
  amberSoft: '#FEF3C7',
  amberText: '#92400E',
  amberBorder: '#FDE68A',
};

export const VERCEL_URL = 'careerpilot-ai.vercel.app';

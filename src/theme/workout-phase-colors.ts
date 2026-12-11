import type { WorkoutPhase } from '@/domain/session';

export type WorkoutPhaseTone = {
  tone: 'red' | 'green' | 'blue' | 'neutral';
  background: string;
  foreground: string;
};

const lightTones: Record<WorkoutPhaseTone['tone'], Omit<WorkoutPhaseTone, 'tone'>> = {
  red: { background: '#FDE8E7', foreground: '#9F1D1D' },
  green: { background: '#E3F5E8', foreground: '#176B3A' },
  blue: { background: '#E5F0FF', foreground: '#1556A8' },
  neutral: { background: '#EEF1F5', foreground: '#172033' },
};

const darkTones: Record<WorkoutPhaseTone['tone'], Omit<WorkoutPhaseTone, 'tone'>> = {
  red: { background: '#4A2024', foreground: '#FFB4AE' },
  green: { background: '#173D2B', foreground: '#8FE0AD' },
  blue: { background: '#193A5A', foreground: '#9CCBFF' },
  neutral: { background: '#243247', foreground: '#F2F5FA' },
};

export function getWorkoutPhaseTone(phase: WorkoutPhase | undefined, dark: boolean): WorkoutPhaseTone {
  const tone = phase === 'exercise' ? 'red' : phase === 'rest' ? 'green' : phase === 'recovery' ? 'blue' : 'neutral';
  return { tone, ...(dark ? darkTones : lightTones)[tone] };
}

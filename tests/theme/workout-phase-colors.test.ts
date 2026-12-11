import { getWorkoutPhaseTone } from '@/theme/workout-phase-colors';

describe('active workout phase tones', () => {
  it.each([
    ['exercise', 'red'],
    ['rest', 'green'],
    ['recovery', 'blue'],
  ] as const)('uses the expected tone for %s in both themes', (phase, tone) => {
    expect(getWorkoutPhaseTone(phase, false).tone).toBe(tone);
    expect(getWorkoutPhaseTone(phase, true).tone).toBe(tone);
  });

  it.each(['initial-countdown', 'completed'] as const)('keeps %s neutral', phase => {
    expect(getWorkoutPhaseTone(phase, false).tone).toBe('neutral');
    expect(getWorkoutPhaseTone(phase, true).tone).toBe('neutral');
  });

  it('provides readable foreground colors for each theme palette', () => {
    const light = getWorkoutPhaseTone('exercise', false);
    const dark = getWorkoutPhaseTone('exercise', true);

    expect(light.background).not.toBe(light.foreground);
    expect(dark.background).not.toBe(dark.foreground);
    expect(light).not.toEqual(dark);
  });
});

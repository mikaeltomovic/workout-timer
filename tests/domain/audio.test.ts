import { resolveAudioPreferences, DEFAULT_GLOBAL_AUDIO_PREFERENCES } from '@/domain/audio-preferences';
import { createPhaseEntryAudioCueIntents } from '@/domain/audio-cues';
import { createSession } from '@/domain/session';
import type { WorkoutConfiguration } from '@/domain/workout';

const configuration: WorkoutConfiguration = {
  name: 'One set demo',
  initialCountdownSeconds: 0,
  exerciseIntervalSeconds: 12,
  restIntervalSeconds: 0,
  setsPerCycle: 1,
  recoveryIntervalSeconds: 0,
  numberOfCycles: 1,
  audioPreferences: { voiceCues: null, finalCountdownBeeps: null },
};

describe('audio preference resolution', () => {
  it('defaults global voice and beep preferences to on', () => {
    expect(DEFAULT_GLOBAL_AUDIO_PREFERENCES).toEqual({ voiceCues: true, finalCountdownBeeps: true });
  });

  it('uses global values for inherited workout preferences', () => {
    expect(resolveAudioPreferences(configuration.audioPreferences, { voiceCues: false, finalCountdownBeeps: true }))
      .toEqual({ voiceCues: false, finalCountdownBeeps: true });
  });

  it('applies each explicit workout override independently', () => {
    expect(resolveAudioPreferences(
      { voiceCues: true, finalCountdownBeeps: false },
      { voiceCues: false, finalCountdownBeeps: true },
    )).toEqual({ voiceCues: true, finalCountdownBeeps: false });
  });
});

describe('phase entry audio cue intents', () => {
  it('starts every timed interval with a distinct beep even when countdown beeps are disabled', () => {
    const phases = ['initial-countdown', 'exercise', 'rest', 'recovery'] as const;

    for (const phase of phases) {
      const session = {
        ...createSession({
          ...configuration,
          initialCountdownSeconds: 5,
          restIntervalSeconds: 5,
          recoveryIntervalSeconds: 5,
          setsPerCycle: 2,
          numberOfCycles: 2,
        }),
        phase,
      };
      const cues = createPhaseEntryAudioCueIntents(session, 1_000, {
        voiceCues: false,
        finalCountdownBeeps: false,
      });

      expect(cues).toEqual([{
        id: `phase:${session.phaseId}:interval-start-beep`,
        type: 'interval-start-beep',
        dueElapsedRealtime: 1_000,
        priority: 0,
      }]);
    }
  });

  it('orders cycle, last-set, and phase announcements before deadline-based beeps', () => {
    const session = createSession(configuration);
    const cues = createPhaseEntryAudioCueIntents(session, 1000, { voiceCues: true, finalCountdownBeeps: true });

    expect(cues.map(cue => cue.type === 'voice' ? cue.message : cue.type === 'beep' ? cue.remainingSeconds : 'interval-start-beep')).toEqual([
      'interval-start-beep',
      'Cycle 1 of 1',
      'Get ready',
      'Last set',
      'Exercise',
      3,
      2,
      1,
    ]);
    expect(cues.map(cue => cue.dueElapsedRealtime)).toEqual([1000, 1200, 1200, 1200, 1200, 10000, 11000, 12000]);
    expect(new Set(cues.map(cue => cue.id)).size).toBe(cues.length);

    const laterCycle = createPhaseEntryAudioCueIntents(
      {
        ...createSession({ ...configuration, numberOfCycles: 8 }),
        cycleIndex: 4,
        phaseId: 10,
      },
      2_000,
      { voiceCues: true, finalCountdownBeeps: false },
    );
    expect(laterCycle.slice(0, 4).map(cue => cue.type === 'voice' ? cue.message : cue.type)).toEqual([
      'interval-start-beep',
      'Cycle 4 of 8',
      'Last set',
      'Exercise',
    ]);
  });

  it('does not emit disabled cue types', () => {
    const cues = createPhaseEntryAudioCueIntents(createSession(configuration), 0, {
      voiceCues: false,
      finalCountdownBeeps: true,
    });
    expect(cues.filter(cue => cue.type === 'beep')).toHaveLength(3);
    expect(cues.filter(cue => cue.type === 'interval-start-beep')).toHaveLength(1);
  });

  it('does not beep for phases shorter than three seconds', () => {
    const shortPhase = { ...configuration, exerciseIntervalSeconds: 2 };
    const cues = createPhaseEntryAudioCueIntents(createSession(shortPhase), 0, {
      voiceCues: false,
      finalCountdownBeeps: true,
    });
    expect(cues.map(cue => cue.type)).toEqual(['interval-start-beep']);
  });

  it('schedules an eight-second warning only when the phase is longer than eight seconds and has a next phase', () => {
    const cues = createPhaseEntryAudioCueIntents(
      createSession({ ...configuration, numberOfCycles: 2 }),
      500,
      { voiceCues: true, finalCountdownBeeps: false },
    );
    expect(cues.find(cue => cue.id.endsWith('warning-8'))).toEqual({
      id: 'phase:1:voice:warning-8',
      type: 'voice',
      dueElapsedRealtime: 4_500,
      priority: 80,
      message: 'Exercise coming up',
    });

    const eightSeconds = createPhaseEntryAudioCueIntents(
      createSession({ ...configuration, exerciseIntervalSeconds: 8, numberOfCycles: 2 }),
      500,
      { voiceCues: true, finalCountdownBeeps: false },
    );
    expect(eightSeconds.some(cue => cue.id.endsWith('warning-8'))).toBe(false);
  });
});

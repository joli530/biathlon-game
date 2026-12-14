import { z } from 'zod';

export const raceFormatSchema = z.object({
  schemaVersion: z.literal(1),
  id: z.string().trim().min(1),
  name: z.string().trim().min(1),
  laps: z.number().int().min(1),
  shootingBouts: z.array(z.object({
    afterLap: z.number().int().min(1),
    position: z.enum(['prone', 'standing']),
  })),
  targetsPerBout: z.number().int().positive(),
  shotsPerBout: z.number().int().positive(),
  penaltySecondsPerMiss: z.number().nonnegative(),
  athleteCount: z.number().int().positive(),
  startIntervalSeconds: z.number().nonnegative(),
  maxRaceSecondsPerAthlete: z.number().positive(),
});

export type RaceFormat = z.infer<typeof raceFormatSchema>;

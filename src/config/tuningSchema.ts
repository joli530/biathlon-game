import { z } from 'zod';

export const tuningSchema = z.object({
  schemaVersion: z.literal(1),
  normalCruiseSpeed: z.number().positive(),
  highEffortSpeed: z.number().positive(),
  maximumDownhillSpeed: z.number().positive(),
  maximumLateralSpeed: z.number().positive(),
  startingEnergy: z.number().min(0).max(1),
  startingFatigue: z.number().min(0).max(1),
  normalEffort: z.number().min(0).max(1),
  boostEffort: z.number().min(0).max(1),
  brakeAcceleration: z.number().positive(),
  rollingResistance: z.number().positive(),
  dragCoefficient: z.number().nonnegative(),
  curvatureSpeedFactor: z.number().positive(),
  energyBoostDrain: z.number().nonnegative(),
  energyNormalDrain: z.number().nonnegative(),
  fatigueBuildRate: z.number().nonnegative(),
  fatigueRecoveryRate: z.number().nonnegative(),
  cameraHeight: z.number().positive(),
  cameraBehind: z.number().positive(),
  cameraLookAhead: z.number().positive(),
  cameraFov: z.number().positive().max(120),
  shotCooldownSeconds: z.number().positive(),
  aimAssistMultiplier: z.number().positive(),
});

export type Tuning = z.infer<typeof tuningSchema>;

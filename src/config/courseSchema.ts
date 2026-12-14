import { z } from 'zod';

export const coursePointSchema = z.tuple([
  z.number().finite(),
  z.number().finite(),
  z.number().finite(),
]);

const courseBranchSchema = z.array(coursePointSchema).min(2);

export const courseDefinitionSchema = z
  .object({
    schemaVersion: z.literal(1, { error: 'Unsupported course schema version' }),
    id: z.string().trim().min(1),
    name: z.string().trim().min(1),
    seed: z.number().int().finite(),
    units: z.literal('meters'),
    terrain: z.object({
      sizeMeters: z.number().finite().positive(),
      baseHeightMeters: z.number().finite(),
      reliefMeters: z.number().finite().positive(),
    }),
    skiLoop: z.object({
      closed: z.literal(true),
      widthMeters: z.number().finite().positive(),
      sampleSpacingMeters: z.number().finite().positive(),
      controlPoints: z.array(coursePointSchema).min(5),
    }),
    stadium: z.object({
      lapStartFraction: z.number().finite().min(0).max(1),
      lapEndFraction: z.number().finite().min(0).max(1),
      rangeOrigin: coursePointSchema,
      rangeHeadingDegrees: z.number().finite(),
      laneCount: z.number().int().positive(),
      laneSpacingMeters: z.number().finite().positive(),
      rangeWidthMeters: z.number().finite().positive().optional(),
      targetDistanceMeters: z.number().finite().positive(),
      rangeEntryControlPoints: courseBranchSchema,
      rangeExitControlPoints: courseBranchSchema,
      finishControlPoints: courseBranchSchema,
    }),
  })
  .superRefine((course, ctx) => {
    if (course.stadium.lapStartFraction >= course.stadium.lapEndFraction) {
      ctx.addIssue({
        code: 'custom',
        path: ['stadium', 'lapEndFraction'],
        message: 'lapEndFraction must be greater than lapStartFraction',
      });
    }

    const rangeWidth = course.stadium.rangeWidthMeters ?? course.skiLoop.widthMeters;
    const requiredRangeWidth =
      (course.stadium.laneCount - 1) * course.stadium.laneSpacingMeters;
    if (requiredRangeWidth > rangeWidth) {
      ctx.addIssue({
        code: 'custom',
        path: ['stadium', 'laneSpacingMeters'],
        message: 'Lane spacing and lane count exceed the declared range width',
      });
    }
  });

export type CourseDefinition = z.infer<typeof courseDefinitionSchema>;

export function parseCourseDefinition(input: unknown): CourseDefinition {
  return courseDefinitionSchema.parse(input);
}

export function safeParseCourseDefinition(input: unknown) {
  return courseDefinitionSchema.safeParse(input);
}

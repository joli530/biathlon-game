import { describe, expect, it } from 'vitest';
import {
  parseCourseDefinition,
  safeParseCourseDefinition,
  courseDefinitionSchema,
} from '../../src/config/courseSchema';

const validCourse = {
  schemaVersion: 1,
  id: 'pine-valley',
  name: 'Pine Valley Biathlon Arena',
  seed: 41027,
  units: 'meters',
  terrain: { sizeMeters: 480, baseHeightMeters: 0, reliefMeters: 18 },
  skiLoop: {
    closed: true,
    widthMeters: 7,
    sampleSpacingMeters: 0.5,
    controlPoints: [
      [0, 0, 0],
      [45, 1, 0],
      [85, 7, 25],
      [100, 18, 60],
      [75, 24, 95],
      [30, 12, 110],
      [-15, 5, 85],
      [-45, 13, 45],
      [-40, 4, 10],
      [-20, 0, 0],
    ],
  },
  stadium: {
    lapStartFraction: 0.12,
    lapEndFraction: 0.98,
    rangeOrigin: [0, 0, -30],
    rangeHeadingDegrees: 180,
    laneCount: 2,
    laneSpacingMeters: 3,
    targetDistanceMeters: 50,
    rangeEntryControlPoints: [
      [-5, 0, 0],
      [-10, 0, -12],
      [0, 0, -22],
    ],
    rangeExitControlPoints: [
      [0, 0, -22],
      [28, 0, -15],
      [45, 1, 0],
    ],
    finishControlPoints: [
      [-5, 0, 0],
      [-5, 0, 12],
      [8, 0, 20],
    ],
  },
};

describe('courseDefinitionSchema', () => {
  it('accepts a representative Pine Valley course', () => {
    expect(parseCourseDefinition(validCourse).id).toBe('pine-valley');
  });

  it('rejects unsupported schema versions', () => {
    const result = safeParseCourseDefinition({ ...validCourse, schemaVersion: 2 });
    expect(result.success).toBe(false);
  });

  it('rejects malformed 3D points', () => {
    const course = structuredClone(validCourse);
    course.skiLoop.controlPoints[0] = [0, Number.NaN, 0];
    const result = safeParseCourseDefinition(course);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].path).toContain('controlPoints');
    }
  });

  it('rejects a negative or invalid dimension', () => {
    const result = safeParseCourseDefinition({
      ...validCourse,
      terrain: { ...validCourse.terrain, reliefMeters: -1 },
    });
    expect(result.success).toBe(false);
  });

  it('rejects reversed lap fractions', () => {
    const result = safeParseCourseDefinition({
      ...validCourse,
      stadium: {
        ...validCourse.stadium,
        lapStartFraction: 0.8,
        lapEndFraction: 0.2,
      },
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.some((issue) => issue.path.join('.') === 'stadium.lapEndFraction')).toBe(true);
    }
  });

  it('rejects lane capacity that exceeds the ski-loop width', () => {
    const result = safeParseCourseDefinition({
      ...validCourse,
      stadium: { ...validCourse.stadium, laneCount: 4, laneSpacingMeters: 3 },
    });
    expect(result.success).toBe(false);
  });

  it('requires at least five ski-loop control points', () => {
    const result = courseDefinitionSchema.safeParse({
      ...validCourse,
      skiLoop: { ...validCourse.skiLoop, controlPoints: [[0, 0, 0]] },
    });
    expect(result.success).toBe(false);
  });
});

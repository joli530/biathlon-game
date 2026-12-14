import { readFile } from 'node:fs/promises';
import { describe, expect, it } from 'vitest';
import { parseCourseDefinition } from '../../src/config/courseSchema';
import { compileCourse } from '../../src/course/CourseCompiler';

describe('Pine Valley course fixture', () => {
  it('loads, validates and compiles the real public asset', async () => {
    const json = JSON.parse(await readFile('public/courses/pine-valley.json', 'utf8'));
    const course = parseCourseDefinition(json);
    const compiled = compileCourse(course);
    expect(compiled.skiLoop.table.length).toBeGreaterThan(300);
    expect(compiled.segments).toHaveLength(4);
  });

  it('maps arc distance to a stable world frame', async () => {
    const json = JSON.parse(await readFile('public/courses/pine-valley.json', 'utf8'));
    const compiled = compileCourse(parseCourseDefinition(json));
    const start = compiled.worldPosition('ski-loop', 0, 0);
    const end = compiled.worldPosition('ski-loop', compiled.skiLoop.table.length, 0);
    expect(start.position.length()).toBeGreaterThan(0);
    expect(end.position.length()).toBeGreaterThan(0);
  });
});

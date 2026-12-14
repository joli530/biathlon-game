import { safeParseCourseDefinition, type CourseDefinition } from './courseSchema';

export type CourseLoadResult =
  | { ok: true; course: CourseDefinition }
  | { ok: false; kind: 'http' | 'json' | 'schema'; message: string; issues: string[] };

export async function loadCourse(url: string, fetchImpl: typeof fetch = fetch): Promise<CourseLoadResult> {
  let response: Response;
  try {
    response = await fetchImpl(url);
  } catch (error) {
    return { ok: false, kind: 'http', message: `Could not fetch course: ${url}`, issues: [String(error)] };
  }
  if (!response.ok) {
    return {
      ok: false,
      kind: 'http',
      message: `Course request failed (${response.status})`,
      issues: [url],
    };
  }

  let input: unknown;
  try {
    input = await response.json();
  } catch (error) {
    return { ok: false, kind: 'json', message: 'Course JSON could not be parsed', issues: [String(error)] };
  }

  const parsed = safeParseCourseDefinition(input);
  if (!parsed.success) {
    return {
      ok: false,
      kind: 'schema',
      message: 'Course validation failed',
      issues: parsed.error.issues.map((issue) => `${issue.path.join('.') || 'course'}: ${issue.message}`),
    };
  }
  return { ok: true, course: parsed.data };
}

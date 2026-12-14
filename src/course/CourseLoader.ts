export interface CourseLoadResult {
  ok: boolean;
  course?: unknown;
  message?: string;
}

export async function loadCourseJson(url: string, fetcher: typeof fetch = fetch): Promise<CourseLoadResult> {
  try {
    const response = await fetcher(url);
    if (!response.ok) return { ok: false, message: `Course request failed (${response.status})` };
    return { ok: true, course: await response.json() };
  } catch (error) {
    return { ok: false, message: String(error) };
  }
}

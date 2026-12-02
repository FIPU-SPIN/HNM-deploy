import "server-only";
import { backend } from "./data";

export async function getPublishedQuizzes() {
  return (await backend()).listPublished();
}

export async function getQuizzesForLesson(lessonPath: string) {
  return (await backend()).listPublished(lessonPath);
}

export async function getQuizBySlug(slug: string) {
  return (await backend()).getQuizBySlug(slug);
}

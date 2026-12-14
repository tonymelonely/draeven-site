import { codeToHtml } from "shiki";
import { LIBRARY_CHAPTERS, type LibraryChapterId } from "./libraryChapters";

export type HighlightedChapter = {
  id: LibraryChapterId;
  spine: string;
  guideHref: string;
  filename: string;
  code: string;
  darkHtml: string;
  lightHtml: string;
};

export async function highlightLibraryChapters(): Promise<HighlightedChapter[]> {
  return Promise.all(
    LIBRARY_CHAPTERS.map(async (chapter) => {
      const trimmed = chapter.code.replace(/\n$/, "");
      const [darkHtml, lightHtml] = await Promise.all([
        codeToHtml(trimmed, { lang: "typescript", theme: "github-dark-default" }),
        codeToHtml(trimmed, { lang: "typescript", theme: "github-light-default" }),
      ]);
      return {
        id: chapter.id,
        spine: chapter.spine,
        guideHref: chapter.guideHref,
        filename: chapter.filename,
        code: trimmed,
        darkHtml,
        lightHtml,
      };
    })
  );
}

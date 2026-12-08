import { describe, expect, it } from "vite-plus/test";

import {
  artifactFormatFromPath,
  isIgnoredArtifactPath,
  shouldIndexArtifact,
} from "./ArtifactIndexer.ts";

describe("ArtifactIndexer", () => {
  it("recognizes all supported document, slide, pdf, sheet, page, archive, and markdown extensions", () => {
    expect(artifactFormatFromPath("proposal.docx")).toBe("docx");
    expect(artifactFormatFromPath("legacy.doc")).toBe("doc");
    expect(artifactFormatFromPath("notes.rtf")).toBe("rtf");
    expect(artifactFormatFromPath("letter.odt")).toBe("odt");
    expect(artifactFormatFromPath("deck.pptx")).toBe("pptx");
    expect(artifactFormatFromPath("slides.ppt")).toBe("ppt");
    expect(artifactFormatFromPath("talk.odp")).toBe("odp");
    expect(artifactFormatFromPath("report.PDF")).toBe("pdf");
    expect(artifactFormatFromPath("budget.xlsx")).toBe("xlsx");
    expect(artifactFormatFromPath("old.xls")).toBe("xls");
    expect(artifactFormatFromPath("export.csv")).toBe("csv");
    expect(artifactFormatFromPath("sheet.ods")).toBe("ods");
    expect(artifactFormatFromPath("summary.md")).toBe("md");
    expect(artifactFormatFromPath("guide.markdown")).toBe("md");
    expect(artifactFormatFromPath("index.html")).toBe("html");
    expect(artifactFormatFromPath("page.htm")).toBe("html");
    expect(artifactFormatFromPath("bundle.zip")).toBe("zip");

    expect(artifactFormatFromPath("index.ts")).toBeNull();
    expect(artifactFormatFromPath("script.py")).toBeNull();
    expect(artifactFormatFromPath("package.json")).toBeNull();
  });

  it("indexes Markdown ONLY in Chat mode and excludes it in Code mode", () => {
    expect(shouldIndexArtifact({ filePath: "notes.md", sourceMode: "chat" })).toBe("md");
    expect(shouldIndexArtifact({ filePath: "guide.markdown", sourceMode: "chat" })).toBe("md");

    expect(shouldIndexArtifact({ filePath: "README.md", sourceMode: "code" })).toBeNull();
    expect(
      shouldIndexArtifact({ filePath: "docs/design.markdown", sourceMode: "code" }),
    ).toBeNull();
  });

  it("indexes all non-Markdown document formats in BOTH Chat and Code modes", () => {
    const sharedFiles = [
      ["report.docx", "docx"],
      ["legacy.doc", "doc"],
      ["brief.pdf", "pdf"],
      ["pitch.pptx", "pptx"],
      ["old-deck.ppt", "ppt"],
      ["model.xlsx", "xlsx"],
      ["old-sheet.xls", "xls"],
      ["data.csv", "csv"],
      ["preview.html", "html"],
      ["export.zip", "zip"],
    ] as const;

    for (const [filePath, expected] of sharedFiles) {
      expect(shouldIndexArtifact({ filePath, sourceMode: "chat" })).toBe(expected);
      expect(shouldIndexArtifact({ filePath, sourceMode: "code" })).toBe(expected);
    }
  });

  it("ignores build, cache, and dependency directories", () => {
    expect(isIgnoredArtifactPath("node_modules/pkg/doc.pdf")).toBe(true);
    expect(isIgnoredArtifactPath("dist/report.html")).toBe(true);
    expect(isIgnoredArtifactPath(".git/objects/foo.zip")).toBe(true);
    expect(isIgnoredArtifactPath(".venv/lib/data.csv")).toBe(true);
    expect(isIgnoredArtifactPath("docs/architecture.pdf")).toBe(false);

    expect(
      shouldIndexArtifact({
        filePath: "C:\\repo\\node_modules\\foo\\manual.pdf",
        relativePath: "node_modules/foo/manual.pdf",
        sourceMode: "code",
      }),
    ).toBeNull();
    expect(
      shouldIndexArtifact({
        filePath: "C:\\repo\\reports\\q4.pdf",
        relativePath: "reports/q4.pdf",
        sourceMode: "code",
      }),
    ).toBe("pdf");
  });
});

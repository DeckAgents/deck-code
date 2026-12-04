import { describe, expect, it } from "vite-plus/test";

import { collisionCandidate, fallbackDocumentName, sanitizeFileBaseName } from "./sanitize.ts";

describe("sanitizeFileBaseName", () => {
  it("keeps ordinary names", () => {
    expect(sanitizeFileBaseName("Quarterly report")).toBe("Quarterly report");
    expect(sanitizeFileBaseName("Q3 2026 - final")).toBe("Q3 2026 - final");
  });

  it("replaces path separators so a name cannot escape the notebook folder", () => {
    expect(sanitizeFileBaseName("../escape")).toBe("escape");
    expect(sanitizeFileBaseName("..\\escape")).toBe("escape");
    expect(sanitizeFileBaseName("a/b/c")).toBe("a-b-c");
  });

  it("replaces Windows-invalid characters", () => {
    expect(sanitizeFileBaseName("name <3>.docx")).toBe("name -3-.docx");
    expect(sanitizeFileBaseName(`a"b:c*d?e|f`)).toBe("a-b-c-d-e-f");
  });

  it("falls back on reserved Windows device names, with or without an extension", () => {
    expect(sanitizeFileBaseName("CON")).toBe("Document");
    expect(sanitizeFileBaseName("con.docx")).toBe("Document.docx");
    expect(sanitizeFileBaseName("NUL", "Report")).toBe("Report");
    expect(sanitizeFileBaseName("COM1")).toBe("Document");
    expect(sanitizeFileBaseName("LPT4.txt", "Report")).toBe("Report.txt");
  });

  it("normalizes unicode and keeps letters", () => {
    expect(sanitizeFileBaseName("  Café Résumé  ")).toBe("Café Résumé");
  });

  it("caps very long names and never ends in a dot or space", () => {
    const long = "A".repeat(300);
    const sanitized = sanitizeFileBaseName(`${long}...`);
    expect(sanitized.length).toBeLessThanOrEqual(80);
    expect(sanitized).toMatch(/^[A-]+$/u);
  });

  it("falls back when nothing usable remains", () => {
    expect(sanitizeFileBaseName("")).toBe("Document");
    expect(sanitizeFileBaseName("...")).toBe("Document");
    expect(sanitizeFileBaseName("///")).toBe("Document");
  });

  it("collapses repeated separators and whitespace", () => {
    expect(sanitizeFileBaseName("a   b---c")).toBe("a b-c");
  });
});

describe("collisionCandidate", () => {
  it("appends (2), (3), … before the extension", () => {
    expect(collisionCandidate("report.docx", 1)).toBe("report.docx");
    expect(collisionCandidate("report.docx", 2)).toBe("report (2).docx");
    expect(collisionCandidate("report.docx", 3)).toBe("report (3).docx");
  });

  it("handles names without an extension", () => {
    expect(collisionCandidate("archive", 2)).toBe("archive (2)");
  });
});

describe("fallbackDocumentName", () => {
  it("keeps the format extension", () => {
    expect(fallbackDocumentName(".docx")).toBe("Document.docx");
    expect(fallbackDocumentName("")).toBe("Document");
  });
});

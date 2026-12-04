/**
 * File-name sanitization for generated documents, mirroring the notebook folder rules in the
 * spec (§5): invalid characters become `-`, runs of whitespace and dashes collapse, edge dots
 * and spaces go, length is capped, and Windows-reserved names fall back. Collisions append
 * ` (2)`, ` (3)`, …; nothing is ever overwritten by a new build.
 */

/** Leaves room for the extension and collision suffixes; mirrors the notebook folder cap. */
export const DOCUMENT_FILE_NAME_MAX_LENGTH = 80;

const REPLACED_CHARACTERS = /[/\\:*?"<>|\u0000-\u001f\u007f]/g;
const RESERVED_NAMES = new Set([
  "CON",
  "PRN",
  "AUX",
  "NUL",
  ...Array.from({ length: 9 }, (_, index) => `COM${index + 1}`),
  ...Array.from({ length: 9 }, (_, index) => `LPT${index + 1}`),
]);
const FALLBACK_BASE_NAME = "Document";

const trimEdgeDotsAndSpaces = (value: string): string =>
  value.replace(/^[.\-\s]+/u, "").replace(/[.\-\s]+$/u, "");

/**
 * Turns a requested file name into a single safe path component. `fallback` replaces empty and
 * reserved names; pass the intended extension-less base so the result keeps meaning.
 */
export const sanitizeFileBaseName = (requested: string, fallback = FALLBACK_BASE_NAME): string => {
  const collapsed = requested
    .normalize("NFC")
    .replace(REPLACED_CHARACTERS, "-")
    .replace(/\s+/gu, " ")
    .replace(/-+/g, "-");
  // The cap applies to the whole name; the caller re-appends its own extension afterwards.
  const trimmed = trimEdgeDotsAndSpaces(collapsed);
  const capped =
    trimmed.length > DOCUMENT_FILE_NAME_MAX_LENGTH
      ? trimEdgeDotsAndSpaces(trimmed.slice(0, DOCUMENT_FILE_NAME_MAX_LENGTH))
      : trimmed;
  if (capped.length === 0) return fallback;
  // Windows reserves `CON.docx` too: the extension is ignored for the reservation check.
  const dot = capped.indexOf(".");
  const base = (dot === -1 ? capped : capped.slice(0, dot)).toUpperCase();
  return RESERVED_NAMES.has(base) ? `${fallback}${dot === -1 ? "" : capped.slice(dot)}` : capped;
};

/** A free name in the folder: `name.ext`, then `name (2).ext`, `name (3).ext`, … */
export const collisionCandidate = (base: string, attempt: number): string => {
  const dot = base.lastIndexOf(".");
  const stem = dot > 0 ? base.slice(0, dot) : base;
  const extension = dot > 0 ? base.slice(dot) : "";
  return attempt <= 1 ? base : `${stem} (${attempt})${extension}`;
};

/** The default single component a request without a usable name builds as. */
export const fallbackDocumentName = (extension: string): string =>
  extension.length > 0 ? `${FALLBACK_BASE_NAME}${extension}` : FALLBACK_BASE_NAME;

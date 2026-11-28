/**
 * Stable error codes for dsh-novel-character.
 * Tools and the UI branch on `code`, never on message text.
 */
export const ERROR_CODES = Object.freeze({
  BAD_ARGS: "bad-args",
  BAD_DIR: "bad-dir",
  DIR_NOT_FOUND: "dir-not-found",
  UNSUPPORTED_FORMAT: "unsupported-format",
  ENCODING_REQUIRED: "encoding-required",
  EMPTY_TEXT: "empty-text",
  WORK_NOT_FOUND: "work-not-found",
  CHARACTER_NOT_FOUND: "character-not-found",
  SESSION_NOT_FOUND: "session-not-found",
  CARD_NOT_FOUND: "card-not-found",
  MODEL_NOT_CONFIGURED: "model-not-configured",
  MODEL_FAILED: "model-failed",
  MODEL_BAD_JSON: "model-bad-json",
  BOUNDARY_VIOLATION: "boundary-violation",
  PATH_ESCAPE: "path-escape",
  STORAGE_CORRUPT: "storage-corrupt",
  CONFLICT: "conflict",
  NOT_IMPLEMENTED: "not-implemented",
});

export class CharacterError extends Error {
  /**
   * @param {string} code
   * @param {string} message
   * @param {unknown} [details]
   */
  constructor(code, message, details) {
    super(message);
    this.name = "CharacterError";
    this.code = code;
    this.details = details;
  }
}

/**
 * @param {string} code
 * @param {string} message
 * @param {unknown} [details]
 * @returns {never}
 */
export function fail(code, message, details) {
  throw new CharacterError(code, message, details);
}

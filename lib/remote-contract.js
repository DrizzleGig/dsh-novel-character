/**
 * Typert remote contract for the character sidebar.
 * Mirrored in client.js — keep both copies in sync.
 */

const scalar = (validate) => ({
  parse(value) {
    validate(value);
    return value;
  },
  safeParse(value) {
    try {
      validate(value);
      return { success: true, data: value };
    } catch (error) {
      return { success: false, error };
    }
  },
});

const sessionIdSchema = scalar((v) => {
  if (typeof v !== "string" || v.length === 0) throw new Error("sessionId must be a non-empty string");
});
const jsonObjectSchema = scalar((v) => {
  if (v === null || typeof v !== "object" || Array.isArray(v)) throw new Error("options must be a JSON object");
});
const resultSchema = scalar((v) => {
  if (v === null || typeof v !== "object") throw new Error("result must be a JSON object");
});

const codec = (typeSymbol, schema) => ({ mode: "strict", typeSymbol, create: () => schema });
const param = (name, schema) => ({ name, wire: name, source: "json", codec: codec(name, schema) });
const invocation = (method, params) => ({
  id: `dsh-novel-character#characterPanel/${method}`,
  namespace: "characterPanel",
  service: "characterPanel",
  method,
  invocation: { kind: "direct" },
  parameters: [param("sessionId", sessionIdSchema), ...params],
  result: codec("CharacterResult", resultSchema),
});

export const DESCRIPTORS = [
  invocation("status", []),
  invocation("importText", [param("options", jsonObjectSchema)]),
  invocation("importFile", [param("options", jsonObjectSchema)]),
  invocation("importPath", [param("options", jsonObjectSchema)]),
  invocation("candidates", [param("options", jsonObjectSchema)]),
  invocation("createCard", [param("options", jsonObjectSchema)]),
  invocation("start", [param("options", jsonObjectSchema)]),
  invocation("readConversation", [param("options", jsonObjectSchema)]),
  invocation("inspectLine", [param("options", jsonObjectSchema)]),
  invocation("correctLine", [param("options", jsonObjectSchema)]),
  invocation("forkTrial", [param("options", jsonObjectSchema)]),
  invocation("removeExcerpt", [param("options", jsonObjectSchema)]),
  invocation("opening", [param("options", jsonObjectSchema)]),
  invocation("setBoundary", [param("options", jsonObjectSchema)]),
  invocation("getAvatar", [param("options", jsonObjectSchema)]),
  invocation("setAvatar", [param("options", jsonObjectSchema)]),
  invocation("removeAvatar", [param("options", jsonObjectSchema)]),
  invocation("searchAvatarImages", [param("options", jsonObjectSchema)]),
  invocation("searchAvatarWorks", [param("options", jsonObjectSchema)]),
  invocation("avatarCharacters", [param("options", jsonObjectSchema)]),
  invocation("fetchAvatarImage", [param("options", jsonObjectSchema)]),
  invocation("chat", [param("options", jsonObjectSchema)]),
  invocation("chatStart", [param("options", jsonObjectSchema)]),
  invocation("chatPoll", [param("options", jsonObjectSchema)]),
  invocation("chatCancel", [param("options", jsonObjectSchema)]),
  invocation("reset", [param("options", jsonObjectSchema)]),
  invocation("notes", [param("options", jsonObjectSchema)]),
  invocation("saveNote", [param("options", jsonObjectSchema)]),
];

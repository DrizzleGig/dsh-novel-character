/**
 * Service dependencies declared to cordis.
 *
 * Every context service a half reads must be listed here: cordis resolves
 * declared services through a transparent proxy, but reading an undeclared
 * service throws inside the property getter rather than returning undefined.
 * Keeping both halves in one module makes drift visible and testable.
 *
 * `agentDefaultModel` is intentionally tool-only: the tool half needs the
 * deployment default to run a model call, while the Remote half probes it
 * through `ctx.get()` so a host without that service still mounts the panel
 * (list/import/avatar keep working, model calls show a readable error).
 */

/** Host tool half (index.js). */
export const TOOL_INJECT = ["tools", "llm", "agentDefaultModel"];

/**
 * Sidebar Remote half (lib/remote.js). `llm` is required for the chat
 * operations the panel exposes; the model selection itself is optional and
 * resolved defensively in `resolveModel()`.
 */
export const REMOTE_INJECT = ["agents", "workingDirectory", "typert", "llm"];

/*
 * The WebMCP surfaces this site touches, newest first:
 *
 *   window.toolManager       the draft since 2026-12-14 (ToolManager)
 *   document.modelContext    the draft from 2026-05 to 2026-12-14
 *   navigator.modelContext   the draft before that, and what Chrome first shipped
 *
 * Everything here is optional, and deliberately so. WebMCP is not in ordinary
 * Chrome without an origin trial token, the API is still moving, and
 * components/partials/WebMcpTools is written to degrade to doing nothing rather
 * than to assume any of it exists. The types say the same thing the code does.
 */

/** What the older registerTool returns, where it returns anything at all. */
interface ModelContextToolHandle {
    unregister?: () => void;
}

interface ModelContext {
    /*
     * Two shapes have been in circulation - one taking the signal on the tool,
     * one as a second argument - and later drafts return a promise instead of
     * a handle. The site passes the signal both ways and keeps whatever comes back.
     */
    registerTool?: (tool: Record<string, unknown>, options?: { signal?: AbortSignal }) => ModelContextToolHandle | Promise<unknown> | undefined;
}

/** https://webmachinelearning.github.io/webmcp/#tool-manager-interface */
interface ToolManager {
    /* Unregistered by aborting options.signal; rejects on a duplicate or invalid tool. */
    registerTool?: (tool: Record<string, unknown>, options?: { signal?: AbortSignal }) => Promise<unknown>;
    waitForToolsUntil?: (promise: Promise<unknown>) => void;
}

interface Navigator {
    /** Absent unless the page is running with an old WebMCP build. */
    modelContext?: ModelContext;
}

interface Document {
    /** Absent unless the page is running with a 2026 WebMCP build. */
    modelContext?: ModelContext;
}

interface Window {
    /** Absent unless the page is running with a current WebMCP build. */
    toolManager?: ToolManager;
}

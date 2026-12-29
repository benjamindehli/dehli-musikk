"use client";
import type { Lang } from "lib/pageMetadata";

/*
 * Registers this site's tools with the browser via WebMCP, so an agent running
 * in the page can search the catalogue and read pages without scraping the DOM.
 *
 * https://webmachinelearning.github.io/webmcp/
 *
 * The API is an unstable draft, behind an origin trial in Chrome and absent
 * everywhere else, so everything here is defensive: feature detected, wrapped in
 * try/catch, and never on a path a visitor's page render depends on. If the
 * shape of registerTool changes under us the worst outcome must be that the
 * tools go unregistered, never a broken page.
 *
 * The entry point has moved twice, so all three are tried, newest first:
 * window.toolManager (tool described under naturalLanguageProperties, with an
 * output schema), then document.modelContext and navigator.modelContext (flat
 * tool). Only one is used, so a browser carrying two never sees the tools twice.
 *
 * The tools themselves live in helpers/webMcpTools. This component only owns
 * registering and unregistering them.
 */

import { useEffect } from "react";

import { buildTools, toolAnnotations, toolOutputSchema } from "helpers/webMcpTools";

type SiteTool = ReturnType<typeof buildTools>[number];
type Registration = ModelContextToolHandle | Promise<unknown> | undefined;

/* Keeps a rejected registration from surfacing as an unhandled rejection. */
const warnOnRejection = (registration: Registration) => {
    if (registration && typeof (registration as Promise<unknown>).then === "function") {
        (registration as Promise<unknown>).then(undefined, (error) => console.warn("WebMCP tool was not registered:", error));
    }
};

const registerWithToolManager = (toolManager: ToolManager, tools: SiteTool[], signal: AbortSignal): Registration[] => {
    const registrations = tools.map(({ name, description, inputSchema, execute }) =>
        // Aborting the signal is the only way to unregister in this draft
        toolManager.registerTool!(
            {
                name,
                naturalLanguageProperties: {
                    description,
                    inputSchema,
                    outputSchema: toolOutputSchema,
                    annotations: toolAnnotations
                },
                execute
            },
            { signal }
        )
    );
    if (typeof toolManager.waitForToolsUntil === "function") {
        // Asks agents to wait for the tool list until every registration has settled
        toolManager.waitForToolsUntil(Promise.allSettled(registrations));
    }
    return registrations;
};

const registerWithModelContext = (modelContext: ModelContext, tools: SiteTool[], signal: AbortSignal): Registration[] =>
    /*
     * These drafts have moved between carrying the AbortSignal on the
     * descriptor and taking it in an options bag, and between returning a
     * handle, a promise and nothing. Supplying both and keeping whatever comes
     * back means any of those shapes unregisters.
     */
    tools.map((tool) => modelContext.registerTool!({ ...tool, signal }, { signal }));

const WebMcpTools = ({ lang }: { lang: Lang }) => {
    useEffect(() => {
        if (typeof window === "undefined") return undefined;

        const toolManager = window.toolManager;
        const modelContext = document.modelContext || navigator.modelContext;
        const useToolManager = typeof toolManager?.registerTool === "function";
        if (!useToolManager && typeof modelContext?.registerTool !== "function") return undefined;

        const controller = new AbortController();
        let registrations: Registration[] = [];

        try {
            const tools = buildTools(lang);
            registrations = useToolManager
                ? registerWithToolManager(toolManager!, tools, controller.signal)
                : registerWithModelContext(modelContext!, tools, controller.signal);
            registrations.forEach(warnOnRejection);
        } catch (error) {
            // An unsupported signature must not take the page down with it
            console.warn("WebMCP tools were not registered:", error);
        }

        return () => {
            controller.abort();
            for (const registration of registrations) {
                try {
                    const handle = registration as ModelContextToolHandle | undefined;
                    if (typeof handle?.unregister === "function") handle.unregister();
                } catch {
                    // Already gone, or a shape that never needed unregistering
                }
            }
        };
    }, [lang]);

    return null;
};

export default WebMcpTools;

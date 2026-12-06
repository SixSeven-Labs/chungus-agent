import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { CallToolRequestSchema, ListToolsRequestSchema } from "@modelcontextprotocol/sdk/types.js";
import { resultText, type ToolResult } from "../tools/run.js";
import { inputSchema, TOOLS, type ToolSpec } from "../tools/specs.js";
export type Execute = (name: string, args: unknown) => Promise<ToolResult>;
export const MCP_SERVER_NAME = "chungus";
export function buildMcpServer(execute: Execute, listed: readonly ToolSpec[] = TOOLS): Server {
    const server = new Server({ name: MCP_SERVER_NAME, version: "0.1.0" }, { capabilities: { tools: {} } });
    server.setRequestHandler(ListToolsRequestSchema, async () => ({
        tools: listed.map((tool) => ({ name: tool.name, description: tool.description, inputSchema: inputSchema(tool) })),
    }));
    server.setRequestHandler(CallToolRequestSchema, async (request) => {
        let result: ToolResult;
        try {
            result = await execute(request.params.name, request.params.arguments);
        }
        catch (error) {
            const detail = error instanceof Error ? error.message : String(error);
            result = { text: `${request.params.name} did not go through (${detail}).`, isError: true };
        }
        return { content: [{ type: "text", text: resultText(result) }], isError: result.isError === true };
    });
    return server;
}
export async function serveOverStdio(execute: Execute, listed: readonly ToolSpec[] = TOOLS): Promise<void> {
    const server = buildMcpServer(execute, listed);
    const closed = new Promise<void>((resolve) => {
        server.onclose = () => resolve();
        process.stdin.once("end", () => resolve());
        process.stdin.once("close", () => resolve());
    });
    await server.connect(new StdioServerTransport());
    await closed;
    try {
        await server.close();
    }
    catch {
    }
}

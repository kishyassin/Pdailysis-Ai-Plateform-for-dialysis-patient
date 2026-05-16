import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { CallToolRequestSchema, ListToolsRequestSchema } from "@modelcontextprotocol/sdk/types.js";
import { toolsRegistries } from "./tools/registry.js";
import * as dotenv from "dotenv";
dotenv.config();
// -----------------------------------------------------------------------------
// SERVER INITIALIZATION
// -----------------------------------------------------------------------------
async function main() {
    const server = new Server({
        name: "pdailysis-mcp-server",
        version: "1.0.0",
    }, {
        capabilities: {
            tools: {}
        }
    });
    // -----------------------------------------------------------------------------
    // TOOL DEFINITIONS (ListTools)
    // -----------------------------------------------------------------------------
    server.setRequestHandler(ListToolsRequestSchema, async () => {
        return {
            tools: toolsRegistries.map(tool => ({
                name: tool.name,
                description: tool.description,
                inputSchema: tool.inputSchema
            }))
        };
    });
    // -----------------------------------------------------------------------------
    // TOOL EXECUTION HANDLERS (CallTool)
    // -----------------------------------------------------------------------------
    server.setRequestHandler(CallToolRequestSchema, async (request) => {
        try {
            const args = request.params.arguments || {};
            const toolName = request.params.name;
            const tool = toolsRegistries.find(t => t.name === toolName);
            if (!tool) {
                throw new Error(`Tool not found: ${toolName}`);
            }
            // Execute the tool handler dynamically
            const result = await tool.handler(args);
            return result;
        }
        catch (err) {
            // Return safely formatted errors per MCP specs length check
            return {
                content: [{
                        type: "text",
                        text: `Error executing tool '${request.params.name}': ${err.message}`
                    }],
                isError: true
            };
        }
    });
    const transport = new StdioServerTransport();
    await server.connect(transport);
    console.error("Pdailysis MCP Server (Secure) is up and listening on standard STDIO.");
}
main().catch(err => {
    console.error("Fatal error starting server:", err);
    process.exit(1);
});

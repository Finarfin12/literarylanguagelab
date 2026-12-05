// lib/mcp/tools/index.ts
import type { McpTool } from "../types";
import { aiTools } from "./ai";
import { contentTools } from "./content";
import { userTools } from "./users";

export const ALL_TOOLS: McpTool[] = [...contentTools, ...aiTools, ...userTools];

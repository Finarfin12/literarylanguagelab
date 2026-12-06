// lib/mcp/config-examples.ts
// Contoh konfigurasi klien MCP yang siap disalin. Sintaks dicek dari dokumentasi resmi pada 5 Des 2026:
//  - Claude Code: https://code.claude.com/docs/en/mcp  (claude mcp add --transport http <nama> <url> --header "...")
//  - Codex: https://developers.openai.com/codex/mcp  ([mcp_servers.<nama>] url + bearer_token_env_var)
//  - Claude Desktop: lewat jembatan mcp-remote (https://github.com/geelen/mcp-remote, bagian Custom Headers; "Authorization:${VAR}" tanpa spasi)
// Contoh OAuth (v0.6.0) dicek ke dokumentasi resmi pada 6 Des 2026:
//  - Claude Code: https://code.claude.com/docs/en/mcp  (claude mcp add --transport http <nama> <url>, lalu /mcp atau claude mcp login <nama>)
//  - Claude Desktop dan claude.ai: https://support.claude.com/en/articles/11175166 (Customize > Connectors > + Add > Add custom connector, Sign-in method: OAuth)
//  - Codex: https://developers.openai.com/codex/mcp ([mcp_servers.<nama>] url; auth bawaan oauth; codex mcp login <nama>)
//  - ChatGPT: halaman resminya tidak menjelaskan langkah OAuth, jadi tidak ada contohnya di sini.

export const TOKEN_PLACEHOLDER = "lllmcp_PASTE_YOUR_TOKEN";
export const SERVER_NAME = "lll-admin";

export interface ConfigExamples {
  claudeCode: string;
  claudeDesktop: string;
  codex: string;
  generic: string;
  curl: string;
}

export interface OAuthExamples {
  claudeCode: string;
  claudeDesktop: string;
  codex: string;
}

/** Contoh sambungan lewat OAuth: tanpa token, aplikasi AI membuka browser untuk login dan Izinkan. */
export function buildOAuthExamples(url: string): OAuthExamples {
  return {
    claudeCode: `claude mcp add --transport http ${SERVER_NAME} ${url}\n\n# lalu di Claude Code ketik /mcp, pilih ${SERVER_NAME}, dan ikuti login di browser.\n# Dari terminal: claude mcp login ${SERVER_NAME}`,
    claudeDesktop: `Customize > Connectors > + Add > Add custom connector\nURL: ${url}\nSign-in method: OAuth\n\nLalu klik Add dan login di browser. Berlaku juga untuk claude.ai.`,
    codex: `# ~/.codex/config.toml\n[mcp_servers.${SERVER_NAME}]\nurl = "${url}"\n\n# lalu jalankan:\n#   codex mcp login ${SERVER_NAME}`,
  };
}

export function buildExamples(url: string, token: string = TOKEN_PLACEHOLDER): ConfigExamples {
  return {
    claudeCode: `claude mcp add --transport http ${SERVER_NAME} ${url} --header "Authorization: Bearer ${token}"`,
    claudeDesktop: JSON.stringify(
      {
        mcpServers: {
          [SERVER_NAME]: {
            command: "npx",
            args: ["-y", "mcp-remote", url, "--header", "Authorization:${LLL_MCP_AUTH}"],
            env: { LLL_MCP_AUTH: `Bearer ${token}` },
          },
        },
      },
      null,
      2
    ),
    codex: `# ~/.codex/config.toml\n[mcp_servers.${SERVER_NAME}]\nurl = "${url}"\nbearer_token_env_var = "LLL_MCP_TOKEN"\n\n# lalu set variabel lingkungan sebelum menjalankan codex:\n#   LLL_MCP_TOKEN=${token}`,
    generic: `URL:     ${url}\nTransport: Streamable HTTP (JSON-RPC 2.0 lewat POST)\nHeader:  Authorization: Bearer ${token}\nHeader:  Content-Type: application/json\nHeader:  Accept: application/json, text/event-stream`,
    curl: `curl -s ${url} \\\n  -H "Authorization: Bearer ${token}" \\\n  -H "Content-Type: application/json" \\\n  -H "Accept: application/json, text/event-stream" \\\n  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'`,
  };
}

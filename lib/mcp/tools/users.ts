// lib/mcp/tools/users.ts
// Alat MCP kelompok Pengguna & data. Tidak ada penghapusan akun, tidak ada email/kata sandi.

import type { SupabaseClient } from "@supabase/supabase-js";
import type { JsonSchema } from "../schema";
import { ToolError, type McpTool } from "../types";
import { dbFail, isMissingSchema, likePattern, paging, pagingProps, type QueryBuilder } from "./helpers";

const uuid: JsonSchema = { type: "string", pattern: "^[0-9a-fA-F-]{36}$" };

const list_users: McpTool = {
  name: "list_users",
  description: "List user profiles: id, username, full name, role (user|admin), level, last login. No emails or passwords. Filter by role or name text.",
  write: false,
  inputSchema: { type: "object", additionalProperties: false, properties: { role: { type: "string", enum: ["user", "admin"] }, query: { type: "string", minLength: 1, maxLength: 80 }, ...pagingProps } },
  async handler(args, { supabase }) {
    const { limit, offset } = paging(args);
    let q = supabase.from("profiles").select("id, username, full_name, role, level, last_login_at, created_at", { count: "exact" });
    if (args.role) q = q.eq("role", args.role);
    if (args.query) q = q.or(`username.ilike.${likePattern(String(args.query))},full_name.ilike.${likePattern(String(args.query))}`);
    const { data, error, count } = await q.order("last_login_at", { ascending: false, nullsFirst: false }).range(offset, offset + limit - 1);
    if (error) dbFail(error, "Reading users");
    return { data: { total: count, users: data || [] } };
  },
};

const set_user_role: McpTool = {
  name: "set_user_role",
  description: "Change a user's role to 'user' or 'admin'. You cannot change your own role, and the last admin cannot be demoted.",
  write: true,
  inputSchema: { type: "object", additionalProperties: false, required: ["user_id", "role"], properties: { user_id: uuid, role: { type: "string", enum: ["user", "admin"] } } },
  async handler(args, { supabase, userId }) {
    if (args.user_id === userId) throw new ToolError("You cannot change your own role.");
    const { data: target, error } = await supabase.from("profiles").select("id, role, username").eq("id", args.user_id).maybeSingle();
    if (error) dbFail(error, "Reading user");
    if (!target) throw new ToolError("User not found.");
    if (target.role === "admin" && args.role !== "admin") {
      const { count } = await supabase.from("profiles").select("id", { count: "exact", head: true }).eq("role", "admin");
      if ((count ?? 0) <= 1) throw new ToolError("This is the last administrator and cannot be demoted.");
    }
    const { error: ue } = await supabase.from("profiles").update({ role: args.role }).eq("id", args.user_id);
    if (ue) dbFail(ue, "Changing role");
    return { data: { id: target.id, username: target.username, from: target.role, to: args.role } };
  },
};

async function countRows(supabase: SupabaseClient, table: string, filter?: (q: QueryBuilder) => QueryBuilder): Promise<number | null> {
  const base: QueryBuilder = supabase.from(table).select("*", { count: "exact", head: true });
  const { count, error } = await (filter ? filter(base) : base);
  return error ? null : count ?? 0;
}

const usage_overview: McpTool = {
  name: "usage_overview",
  description: "Quick counts: users (by role, active in last 7 days), lessons by status, texts by status, AI calls in the last 24h/7d with error counts. Values are null where a table is not available.",
  write: false,
  inputSchema: { type: "object", additionalProperties: false, properties: {} },
  async handler(_args, { supabase }) {
    const d1 = new Date(Date.now() - 86_400_000).toISOString();
    const d7 = new Date(Date.now() - 7 * 86_400_000).toISOString();
    const [users, admins, active7, lessonsPub, lessonsDraft, textsPub, textsDraft, ai24, ai7, aiErr7] = await Promise.all([
      countRows(supabase, "profiles"),
      countRows(supabase, "profiles", (q) => q.eq("role", "admin")),
      countRows(supabase, "profiles", (q) => q.gte("last_login_at", d7)),
      countRows(supabase, "study_lessons", (q) => q.eq("status", "published")),
      countRows(supabase, "study_lessons", (q) => q.eq("status", "draft")),
      countRows(supabase, "texts", (q) => q.eq("status", "published")),
      countRows(supabase, "texts", (q) => q.eq("status", "draft")),
      countRows(supabase, "ai_usage_logs", (q) => q.gte("created_at", d1).neq("status", "requested")),
      countRows(supabase, "ai_usage_logs", (q) => q.gte("created_at", d7).neq("status", "requested")),
      countRows(supabase, "ai_usage_logs", (q) => q.gte("created_at", d7).eq("status", "error")),
    ]);
    return {
      data: {
        users: { total: users, admins, active_last_7_days: active7 },
        lessons: { published: lessonsPub, draft: lessonsDraft },
        texts: { published: textsPub, draft: textsDraft },
        ai_calls: { last_24h: ai24, last_7_days: ai7, errors_last_7_days: aiErr7 },
      },
    };
  },
};

const lesson_feedback_list: McpTool = {
  name: "lesson_feedback_list",
  description: "List learner feedback on lessons (table lesson_feedback), newest first. Returns an empty list with available:false while that table does not exist yet.",
  write: false,
  inputSchema: { type: "object", additionalProperties: false, properties: { lesson_slug: { type: "string", maxLength: 120 }, ...pagingProps } },
  async handler(args, { supabase }) {
    const { limit, offset } = paging(args);
    let q = supabase.from("lesson_feedback").select("*", { count: "exact" });
    if (args.lesson_slug) q = q.eq("lesson_slug", args.lesson_slug);
    const { data, error, count } = await q.order("created_at", { ascending: false }).range(offset, offset + limit - 1);
    if (error) {
      if (isMissingSchema(error)) return { data: { available: false, total: 0, feedback: [], note: "The lesson_feedback table does not exist yet." } };
      dbFail(error, "Reading feedback");
    }
    return { data: { available: true, total: count, feedback: data || [] } };
  },
};

export const userTools: McpTool[] = [list_users, set_user_role, usage_overview, lesson_feedback_list];

// lib/mcp/tools/content.ts
// Alat MCP kelompok Konten: pelajaran, unit, grammar, teks, idiom, kosakata inti.
// Penghapusan = ubah ke draft/archived; hanya delete_text (confirm:true) yang menghapus baris.

import type { JsonSchema } from "../schema";
import { ToolError, type McpTool } from "../types";
import { CEFR_LEVELS, dbFail, likePattern, paging, pagingProps, pickDefined, selectWithFallback, STATUS_PUBLISH, wordCount } from "./helpers";

const str = (max: number, min = 0, description?: string): JsonSchema => ({ type: "string", minLength: min, maxLength: max, ...(description ? { description } : {}) });
const slug = (description = "Slug."): JsonSchema => ({ type: "string", pattern: "^[a-z0-9][a-z0-9_-]{1,120}$", description });
const uuid: JsonSchema = { type: "string", pattern: "^[0-9a-fA-F-]{36}$", description: "Row id (uuid)." };
const status: JsonSchema = { type: "string", enum: STATUS_PUBLISH };
const cefr: JsonSchema = { type: "string", enum: CEFR_LEVELS };
const cefrKind: JsonSchema = { type: ["string", "null"], enum: ["capaian", "prasyarat", "tidak_berlaku", null] };

function needFields(fields: Record<string, unknown>) {
  if (Object.keys(fields).length === 0) throw new ToolError("Provide at least one field to change.");
}

// ---------- Pelajaran ----------

const LESSON_LIST_COLS = [
  "slug, subject_slug, sort_order, title, status, cefr_kind, cefr_level, edited_at, updated_at",
  "slug, subject_slug, sort_order, title, status, edited_at, updated_at",
];

const list_lessons: McpTool = {
  name: "list_lessons",
  description: "List study lessons (no body). Filter by subject_slug, status, or title text. Use get_lesson for the full content.",
  write: false,
  inputSchema: {
    type: "object",
    additionalProperties: false,
    properties: { subject_slug: slug("Only lessons of this subject."), status, query: str(100, 1, "Title contains this text."), ...pagingProps },
  },
  async handler(args, { supabase }) {
    const { limit, offset } = paging(args);
    const { rows, count } = await selectWithFallback(supabase, "study_lessons", LESSON_LIST_COLS, (q) => {
      let b = q;
      if (args.subject_slug) b = b.eq("subject_slug", args.subject_slug);
      if (args.status) b = b.eq("status", args.status);
      if (args.query) b = b.ilike("title", likePattern(String(args.query)));
      return b.order("subject_slug").order("sort_order").range(offset, offset + limit - 1);
    });
    return { data: { total: count, lessons: rows } };
  },
};

const get_lesson: McpTool = {
  name: "get_lesson",
  description: "Get one lesson with its full content (body_md, objectives, summary_md, task, sources, CEFR fields).",
  write: false,
  inputSchema: { type: "object", additionalProperties: false, required: ["slug"], properties: { slug: slug("Lesson slug.") } },
  async handler(args, { supabase }) {
    const { data, error } = await supabase.from("study_lessons").select("*").eq("slug", args.slug).maybeSingle();
    if (error) dbFail(error, "Reading lesson");
    if (!data) throw new ToolError(`Lesson '${args.slug}' not found.`);
    return { data };
  },
};

const LESSON_FIELDS = ["title", "body_md", "objectives", "summary_md", "task", "status", "cefr_kind", "cefr_level", "cefr_label_path", "cefr_ui"];

const update_lesson: McpTool = {
  name: "update_lesson",
  description:
    "Update fields of an existing lesson (title, body_md, objectives, summary_md, task, status draft|published, cefr_kind, cefr_level, cefr_label_path, cefr_ui). Only the given fields change. Prefer status:'draft' while editing.",
  write: true,
  inputSchema: {
    type: "object",
    additionalProperties: false,
    required: ["slug"],
    properties: {
      slug: slug("Lesson slug."),
      title: str(200, 1),
      body_md: str(100_000, 0, "Lesson body in Markdown."),
      objectives: { type: "array", maxItems: 30, items: str(400, 1), description: "Learning objectives." },
      summary_md: str(20_000),
      task: { type: ["object", "null"], additionalProperties: false, properties: { prompt: str(4000, 1) }, required: ["prompt"], description: "{prompt} or null to remove." },
      status,
      cefr_kind: cefrKind,
      cefr_level: { type: ["string", "null"], maxLength: 10 },
      cefr_label_path: { type: ["string", "null"], maxLength: 200 },
      cefr_ui: { type: ["string", "null"], maxLength: 200 },
    },
  },
  async handler(args, { supabase }) {
    const fields = pickDefined(args, LESSON_FIELDS);
    needFields(fields);
    const now = new Date().toISOString();
    const { data, error } = await supabase.from("study_lessons").update({ ...fields, edited_at: now, updated_at: now }).eq("slug", args.slug).select("slug, title, status, updated_at");
    if (error) dbFail(error, "Updating lesson");
    if (!data || data.length === 0) throw new ToolError(`Lesson '${args.slug}' not found.`);
    return { data: { updated: data[0], changed_fields: Object.keys(fields) } };
  },
};

// ---------- Mata pelajaran & unit ----------

const list_subjects: McpTool = {
  name: "list_subjects",
  description: "List study subjects (stage, title, status) with their lesson counts.",
  write: false,
  inputSchema: { type: "object", additionalProperties: false, properties: { status } },
  async handler(args, { supabase }) {
    const { rows } = await selectWithFallback<{ slug: string }>(supabase, "study_subjects", ["slug, stage, title, status, sort_order, room_slug"], (q) => {
      const b = args.status ? q.eq("status", args.status) : q;
      return b.order("sort_order");
    });
    const { data: lessons } = await supabase.from("study_lessons").select("subject_slug");
    const counts = new Map<string, number>();
    for (const l of (lessons || []) as { subject_slug: string }[]) counts.set(l.subject_slug, (counts.get(l.subject_slug) || 0) + 1);
    return { data: { subjects: rows.map((s) => ({ ...s, lesson_count: counts.get(s.slug) || 0 })) } };
  },
};

const list_units: McpTool = {
  name: "list_units",
  description: "List Kursus Dasar units (slug, title, level, status, number of steps).",
  write: false,
  inputSchema: { type: "object", additionalProperties: false, properties: { status, cefr_level: { type: "string", maxLength: 4, description: "Course level A0/A1/A2." } } },
  async handler(args, { supabase }) {
    const { rows } = await selectWithFallback<{ steps?: unknown[] } & Record<string, unknown>>(
      supabase,
      "course_units",
      ["slug, title, cefr_level, sort_order, theme_id, status, steps, cefr_kind, cefr_ref_level", "slug, title, cefr_level, sort_order, theme_id, status, steps"],
      (q) => {
        let b = q;
        if (args.status) b = b.eq("status", args.status);
        if (args.cefr_level) b = b.eq("cefr_level", args.cefr_level);
        return b.order("sort_order");
      }
    );
    return { data: { units: rows.map(({ steps, ...u }) => ({ ...u, step_count: Array.isArray(steps) ? steps.length : 0 })) } };
  },
};

const update_unit: McpTool = {
  name: "update_unit",
  description: "Update a Kursus Dasar unit: title, intro_id (Indonesian intro), theme_id, status draft|published, steps (array of step objects), cefr_kind, cefr_ref_level, cefr_ui.",
  write: true,
  inputSchema: {
    type: "object",
    additionalProperties: false,
    required: ["slug"],
    properties: {
      slug: slug("Unit slug."),
      title: str(200, 1),
      intro_id: str(10_000),
      theme_id: { type: ["string", "null"], maxLength: 80 },
      status,
      steps: { type: "array", maxItems: 200, items: { type: "object" }, description: "Replaces ALL steps; read them with list_units/get first." },
      cefr_kind: cefrKind,
      cefr_ref_level: { type: ["string", "null"], maxLength: 10 },
      cefr_ui: { type: ["string", "null"], maxLength: 200 },
    },
  },
  async handler(args, { supabase }) {
    const fields = pickDefined(args, ["title", "intro_id", "theme_id", "status", "steps", "cefr_kind", "cefr_ref_level", "cefr_ui"]);
    needFields(fields);
    const { data, error } = await supabase.from("course_units").update({ ...fields, updated_at: new Date().toISOString() }).eq("slug", args.slug).select("slug, title, status");
    if (error) dbFail(error, "Updating unit");
    if (!data || data.length === 0) throw new ToolError(`Unit '${args.slug}' not found.`);
    return { data: { updated: data[0], changed_fields: Object.keys(fields) } };
  },
};

// ---------- Grammar ----------

const list_grammar_topics: McpTool = {
  name: "list_grammar_topics",
  description: "List grammar topics (slug, title, CEFR level, order). Use cefr_level to filter.",
  write: false,
  inputSchema: { type: "object", additionalProperties: false, properties: { cefr_level: cefr } },
  async handler(args, { supabase }) {
    const { rows } = await selectWithFallback(supabase, "grammar_topics", ["slug, title, cefr_level, sort_order, summary_id, examples"], (q) => {
      const b = args.cefr_level ? q.eq("cefr_level", args.cefr_level) : q;
      return b.order("sort_order");
    });
    return { data: { topics: rows } };
  },
};

const upsert_grammar_topic: McpTool = {
  name: "upsert_grammar_topic",
  description: "Create or update a grammar topic by slug. examples is a list of {en, id} sentence pairs.",
  write: true,
  inputSchema: {
    type: "object",
    additionalProperties: false,
    required: ["slug", "title", "cefr_level", "sort_order", "summary_id"],
    properties: {
      slug: slug("Topic slug."),
      title: str(200, 1),
      cefr_level: cefr,
      sort_order: { type: "integer", minimum: 0, maximum: 100_000 },
      summary_id: str(10_000, 1, "Indonesian summary."),
      examples: { type: "array", maxItems: 30, items: { type: "object", additionalProperties: false, required: ["en", "id"], properties: { en: str(500, 1), id: str(500, 1) } } },
    },
  },
  async handler(args, { supabase }) {
    const row = pickDefined(args, ["slug", "title", "cefr_level", "sort_order", "summary_id", "examples"]);
    const { error } = await supabase.from("grammar_topics").upsert(row, { onConflict: "slug" });
    if (error) dbFail(error, "Saving grammar topic");
    return { data: { saved: args.slug } };
  },
};

// ---------- Teks ----------

const TEXT_LIST_COLS = [
  "id, title, author, difficulty, cefr_level, status, source, word_count, created_at",
  "id, title, author, difficulty, word_count, created_at",
];

const list_texts: McpTool = {
  name: "list_texts",
  description: "List library texts (no content). Filter by status, cefr_level, or title/author text.",
  write: false,
  inputSchema: { type: "object", additionalProperties: false, properties: { status, cefr_level: cefr, query: str(100, 1), ...pagingProps } },
  async handler(args, { supabase }) {
    const { limit, offset } = paging(args);
    const { rows, count } = await selectWithFallback(supabase, "texts", TEXT_LIST_COLS, (q) => {
      let b = q;
      if (args.status) b = b.eq("status", args.status);
      if (args.cefr_level) b = b.eq("cefr_level", args.cefr_level);
      if (args.query) b = b.or(`title.ilike.${likePattern(String(args.query))},author.ilike.${likePattern(String(args.query))}`);
      return b.order("created_at", { ascending: false }).range(offset, offset + limit - 1);
    });
    return { data: { total: count, texts: rows } };
  },
};

const get_text: McpTool = {
  name: "get_text",
  description: "Get one library text including its full content.",
  write: false,
  inputSchema: { type: "object", additionalProperties: false, required: ["id"], properties: { id: uuid } },
  async handler(args, { supabase }) {
    const { data, error } = await supabase.from("texts").select("*").eq("id", args.id).maybeSingle();
    if (error) dbFail(error, "Reading text");
    if (!data) throw new ToolError("Text not found.");
    return { data };
  },
};

const TEXT_PROPS: Record<string, JsonSchema> = {
  title: str(300, 1),
  author: str(200, 1),
  content: str(300_000, 1, "Full text."),
  era: { type: ["string", "null"], maxLength: 80 },
  genre: { type: ["string", "null"], maxLength: 80 },
  difficulty: { type: "string", maxLength: 30 },
  cefr_level: cefr,
};

const create_text: McpTool = {
  name: "create_text",
  description: "Add a text to the library. Created as draft unless status:'published' is given. word_count is computed.",
  write: true,
  inputSchema: { type: "object", additionalProperties: false, required: ["title", "author", "content"], properties: { ...TEXT_PROPS, status } },
  async handler(args, { supabase }) {
    const row: Record<string, unknown> = {
      ...pickDefined(args, ["title", "author", "content", "era", "genre", "difficulty", "cefr_level"]),
      status: args.status ?? "draft",
      source: "admin",
      is_public: true,
      word_count: wordCount(String(args.content)),
    };
    const { data, error } = await supabase.from("texts").insert(row).select("id, title, status").single();
    if (error) dbFail(error, "Creating text");
    return { data: { created: data } };
  },
};

const update_text: McpTool = {
  name: "update_text",
  description: "Update fields of a library text (title, author, content, era, genre, difficulty, cefr_level). Use set_text_status to publish or unpublish.",
  write: true,
  inputSchema: { type: "object", additionalProperties: false, required: ["id"], properties: { id: uuid, ...TEXT_PROPS } },
  async handler(args, { supabase }) {
    const fields = pickDefined(args, ["title", "author", "content", "era", "genre", "difficulty", "cefr_level"]);
    needFields(fields);
    if (typeof fields.content === "string") fields.word_count = wordCount(fields.content);
    const { data, error } = await supabase.from("texts").update(fields).eq("id", args.id).select("id, title, status");
    if (error) dbFail(error, "Updating text");
    if (!data || data.length === 0) throw new ToolError("Text not found.");
    return { data: { updated: data[0], changed_fields: Object.keys(fields) } };
  },
};

const set_text_status: McpTool = {
  name: "set_text_status",
  description: "Publish a text or move it back to draft (this is how texts are 'removed' from view without deleting).",
  write: true,
  inputSchema: { type: "object", additionalProperties: false, required: ["id", "status"], properties: { id: uuid, status } },
  async handler(args, { supabase }) {
    const { data, error } = await supabase.from("texts").update({ status: args.status }).eq("id", args.id).select("id, title, status");
    if (error) dbFail(error, "Changing text status");
    if (!data || data.length === 0) throw new ToolError("Text not found.");
    return { data: { updated: data[0] } };
  },
};

const delete_text: McpTool = {
  name: "delete_text",
  description: "PERMANENTLY delete a library text. Requires confirm:true. Prefer set_text_status 'draft' unless the text must be gone.",
  write: true,
  inputSchema: { type: "object", additionalProperties: false, required: ["id", "confirm"], properties: { id: uuid, confirm: { type: "boolean", enum: [true], description: "Must be true." } } },
  async handler(args, { supabase }) {
    if (args.confirm !== true) throw new ToolError("delete_text needs confirm:true.");
    const { data: found, error: e1 } = await supabase.from("texts").select("id, title").eq("id", args.id).maybeSingle();
    if (e1) dbFail(e1, "Reading text");
    if (!found) throw new ToolError("Text not found.");
    const { error } = await supabase.from("texts").delete().eq("id", args.id);
    if (error) dbFail(error, "Deleting text");
    return { data: { deleted: found } };
  },
};

// ---------- Idiom (kolom kurasi dari migrasi 0031) ----------

const IDIOM_LEVELS = ["EVP", "perkiraan"];
const idiomItem: JsonSchema = {
  type: "object",
  additionalProperties: false,
  required: ["idiom", "meaning"],
  properties: {
    idiom: str(200, 2),
    meaning: str(500, 1, "English meaning."),
    meaning_id: str(500, 0, "Indonesian meaning."),
    example_sentence: str(500),
    origin: str(500),
    cefr_level: cefr,
    level_basis: { type: "string", enum: IDIOM_LEVELS },
    register: { type: "string", enum: ["informal", "netral", "formal"] },
    sources: { type: "array", maxItems: 10, items: { type: "object", additionalProperties: false, properties: { title: str(200), url: str(500) } } },
    status: { type: "string", enum: ["draft", "published", "archived"] },
  },
};
const IDIOM_FIELDS = ["meaning", "meaning_id", "example_sentence", "origin", "cefr_level", "level_basis", "register", "sources", "status"];

const list_idioms: McpTool = {
  name: "list_idioms",
  description: "List curated idioms (user_id NULL) with Indonesian meaning, CEFR level, register, sources, status. Filter by status, cefr_level, or text.",
  write: false,
  inputSchema: { type: "object", additionalProperties: false, properties: { status: { type: "string", enum: ["draft", "published", "archived"] }, cefr_level: cefr, query: str(100, 1), ...pagingProps } },
  async handler(args, { supabase }) {
    const { limit, offset } = paging(args, 200);
    const { rows, count } = await selectWithFallback(supabase, "idioms", ["*"], (q) => {
      let b = q.is("user_id", null);
      if (args.status) b = b.eq("status", args.status);
      if (args.cefr_level) b = b.eq("cefr_level", args.cefr_level);
      if (args.query) b = b.ilike("idiom", likePattern(String(args.query)));
      return b.order("idiom").range(offset, offset + limit - 1);
    });
    return { data: { total: count, idioms: rows } };
  },
};

const upsert_idioms: McpTool = {
  name: "upsert_idioms",
  description:
    "Create or update curated idioms in bulk (max 200). Matched case-insensitively on 'idiom'; only the given fields of an existing idiom change. Needs migration 0031 columns.",
  write: true,
  inputSchema: { type: "object", additionalProperties: false, required: ["idioms"], properties: { idioms: { type: "array", minItems: 1, maxItems: 200, items: idiomItem } } },
  async handler(args, { supabase }) {
    const items = args.idioms as Record<string, unknown>[];
    const seen = new Set<string>();
    for (const it of items) {
      const k = String(it.idiom).trim().toLowerCase();
      if (seen.has(k)) throw new ToolError(`Duplicate idiom in the request: "${it.idiom}".`);
      seen.add(k);
    }
    const { data: existing, error } = await supabase.from("idioms").select("id, idiom").is("user_id", null).limit(5000);
    if (error) dbFail(error, "Reading idioms");
    const byKey = new Map(((existing || []) as { id: string; idiom: string }[]).map((r) => [r.idiom.trim().toLowerCase(), r.id]));

    const inserts: Record<string, unknown>[] = [];
    let updated = 0;
    for (const it of items) {
      const id = byKey.get(String(it.idiom).trim().toLowerCase());
      const fields = pickDefined(it, IDIOM_FIELDS);
      if (id) {
        if (Object.keys(fields).length === 0) continue;
        const { error: ue } = await supabase.from("idioms").update(fields).eq("id", id);
        if (ue) dbFail(ue, `Updating idiom "${it.idiom}"`);
        updated++;
      } else {
        inserts.push({ idiom: String(it.idiom).trim(), user_id: null, ...fields });
      }
    }
    if (inserts.length > 0) {
      const { error: ie } = await supabase.from("idioms").insert(inserts);
      if (ie) dbFail(ie, "Inserting idioms");
    }
    return { data: { inserted: inserts.length, updated, total: items.length } };
  },
};

// ---------- Kosakata inti ----------

const search_core_words: McpTool = {
  name: "search_core_words",
  description: "Search core vocabulary (core_words): word prefix, CEFR estimate, frequency band range. Returns word, band, level, pos, example and Indonesian translation when present.",
  write: false,
  inputSchema: {
    type: "object",
    additionalProperties: false,
    properties: {
      query: str(60, 1, "Word starts with this."),
      cefr_estimate: { type: "string", enum: ["A0", ...CEFR_LEVELS] },
      band_min: { type: "integer", minimum: 1 },
      band_max: { type: "integer", minimum: 1 },
      limit: { type: "integer", minimum: 1, maximum: 50 },
    },
  },
  async handler(args, { supabase }) {
    const limit = Math.min(typeof args.limit === "number" ? args.limit : 25, 50);
    const { rows } = await selectWithFallback(supabase, "core_words", ["*"], (q) => {
      let b = q;
      if (args.query) b = b.ilike("word", `${String(args.query).replace(/[\\%_,()]/g, " ").trim()}%`);
      if (args.cefr_estimate) b = b.eq("cefr_estimate", args.cefr_estimate);
      if (typeof args.band_min === "number") b = b.gte("band", args.band_min);
      if (typeof args.band_max === "number") b = b.lte("band", args.band_max);
      return b.order("band").limit(limit);
    });
    return { data: { words: rows } };
  },
};

export const contentTools: McpTool[] = [
  list_lessons, get_lesson, update_lesson,
  list_subjects, list_units, update_unit,
  list_grammar_topics, upsert_grammar_topic,
  list_texts, get_text, create_text, update_text, set_text_status, delete_text,
  list_idioms, upsert_idioms,
  search_core_words,
];

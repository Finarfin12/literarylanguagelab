import { NextResponse } from "next/server";
import { requireUser, type AuthContext } from "@/lib/auth";
import { guardAIRoute } from "@/lib/ai/guard";
import { runAI } from "@/lib/ai/run";
import { featureListForAI } from "@/lib/feature-search";
import { kalaHistory, kalaPrompt, kalaPassage, kalaTitle, parseKalaContext, validateKalaMessages, type KalaContext } from "@/lib/kala-chat";
import { loadLesson } from "@/lib/study-server";
import { getStudyAccess } from "@/lib/study-access";

const uuid = (v: unknown): v is string => typeof v === "string" && /^[0-9a-f]{8}-[0-9a-f-]{27}$/i.test(v);
const missing = (error: { code?: string } | null) => !!error && ["42P01", "PGRST205"].includes(error.code || "");
async function contextFor(auth: AuthContext, raw: unknown): Promise<KalaContext | null> {
  const parsed = parseKalaContext(raw);
  if (!parsed) return null;
  const { supabase, user } = auth;
  if (parsed.kind === "pelajaran") {
    if (!(await getStudyAccess(supabase, user.id)).visible) return null;
    const { lesson } = await loadLesson(supabase, parsed.id);
    return lesson ? { key: parsed.key, title: lesson.title, summary: (lesson.summary_md || lesson.body_md).slice(0, 1500) } : null;
  }
  if (parsed.kind === "teks") {
    const external = /^(?:gutenberg[_-])(.+)$/.exec(parsed.id);
    if (external) {
      const key = `gutenberg_${external[1]}`;
      const { data } = await supabase.from("reading_sessions").select("source_title, source_author").eq("user_id", user.id).eq("source_key", key).order("last_active_at", { ascending: false }).limit(1).maybeSingle();
      if (!data) return null;
      let summary = `${data.source_title || "Bacaan"}, ${data.source_author || ""}. Isi bacaan tidak tersedia dalam konteks ini; minta pengguna menempel paragraf bila diperlukan.`;
      // Only fixed, public Gutenberg endpoints. Limit the bytes even if Range is ignored.
      if (/^\d+$/.test(external[1])) {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 3000);
        try {
          const res = await fetch(`https://www.gutenberg.org/cache/epub/${external[1]}/pg${external[1]}.txt`, { headers: { Range: "bytes=0-16383" }, signal: controller.signal });
          if (res.ok && res.body) {
            const reader = res.body.getReader(); const decoder = new TextDecoder(); let text = "";
            try { while (text.length < 16384) { const chunk = await reader.read(); if (chunk.done) break; text += decoder.decode(chunk.value, { stream: true }); } }
            finally { await reader.cancel(); }
            const start = text.search(/\*\*\* START OF (?:THE|THIS) PROJECT GUTENBERG[^\n]*\n/i);
            if (start >= 0) summary = text.slice(start).replace(/^[^\n]*\n/, "").trim().slice(0, 1500);
          }
        } catch { /* Metadata stays useful when the public text host is unavailable. */ }
        finally { clearTimeout(timeout); }
      }
      return { key: parsed.key, title: data.source_title || "Bacaan", summary };
    }
    // Uses the signed-in client: text visibility is enforced by existing RLS.
    const { data } = await supabase.from("texts").select("title, content").eq("id", parsed.id).maybeSingle();
    return data ? { key: parsed.key, title: data.title, summary: String(data.content || "").slice(0, 1500) } : null;
  }
  const { data } = await supabase.from("vocabulary").select("word, definition, context_sentence").eq("user_id", user.id).ilike("word", parsed.id.replace(/[%_\\]/g, "")).limit(1).maybeSingle();
  return { key: parsed.key, title: data?.word || parsed.id, summary: String(data ? `${data.definition || ""}\n${data.context_sentence || ""}` : parsed.id).slice(0, 1500) };
}

export async function GET(req: Request) {
  const auth = await requireUser();
  if (auth instanceof NextResponse) return auth;
  const q = new URL(req.url).searchParams;
  if (q.has("konteks")) return NextResponse.json({ context: await contextFor(auth, q.get("konteks")) });
  const id = q.get("id");
  if (id) {
    if (!uuid(id)) return NextResponse.json({ error: "Percakapan tidak valid." }, { status: 400 });
    const { data: chat } = await auth.supabase.from("kala_chats").select("id, context").eq("id", id).eq("user_id", auth.user.id).maybeSingle();
    if (!chat) return NextResponse.json({ error: "Percakapan tidak ditemukan." }, { status: 404 });
    const { data, error } = await auth.supabase.from("kala_messages").select("role, content").eq("chat_id", id).order("ordinal", { ascending: false }).limit(100);
    if (error) return NextResponse.json({ error: "Riwayat belum bisa dibuka." }, { status: 500 });
    return NextResponse.json({ messages: (data || []).reverse(), context: chat.context });
  }
  const { data, error } = await auth.supabase.from("kala_chats").select("id, title, updated_at").eq("user_id", auth.user.id).order("updated_at", { ascending: false }).limit(50);
  if (error && !missing(error)) return NextResponse.json({ error: "Riwayat belum bisa dimuat." }, { status: 500 });
  return NextResponse.json({ chats: data || [], sessionOnly: missing(error) });
}

export async function DELETE(req: Request) {
  const auth = await requireUser();
  if (auth instanceof NextResponse) return auth;
  const id = new URL(req.url).searchParams.get("id");
  if (!uuid(id)) return NextResponse.json({ error: "Percakapan tidak valid." }, { status: 400 });
  const { data, error } = await auth.supabase.from("kala_chats").delete().eq("id", id).eq("user_id", auth.user.id).select("id");
  if (error) return NextResponse.json({ error: "Percakapan belum bisa dihapus." }, { status: 500 });
  if (!data?.length) return NextResponse.json({ error: "Percakapan tidak ditemukan." }, { status: 404 });
  return NextResponse.json({ ok: true });
}

export async function POST(req: Request) {
  try {
    const auth = await guardAIRoute(req, { limitKey: "kala-chat", maxChars: 96000, maxMessages: 12 });
    if (auth instanceof NextResponse) return auth;
    let messages;
    try { messages = validateKalaMessages(auth.body.messages); }
    catch (e) { return NextResponse.json({ error: (e as Error).message }, { status: 400 }); }
    let chatId = auth.body.chatId;
    let context = await contextFor(auth, auth.body.context);
    if (chatId != null) {
      if (!uuid(chatId)) return NextResponse.json({ error: "Percakapan tidak valid." }, { status: 400 });
      const { data } = await auth.supabase.from("kala_chats").select("id, context").eq("id", chatId).eq("user_id", auth.user.id).maybeSingle();
      if (!data) return NextResponse.json({ error: "Percakapan tidak ditemukan." }, { status: 404 });
      // Reload context through permissions; a removed chip is an explicit null.
      if (auth.body.context === undefined) context = await contextFor(auth, data.context?.key);
    }
    const { data: profile } = await auth.supabase.from("profiles").select("cefr_level").eq("id", auth.user.id).maybeSingle();
    const passage = kalaPassage(context, auth.body.passage);
    const result = await runAI("kala-chat", { messages: [{ role: "system", content: kalaPrompt(profile?.cefr_level || "A1", context, featureListForAI(), passage) }, ...kalaHistory(messages)], max_tokens: 1500 }, { userId: auth.user.id });
    const reply = result.content?.trim().slice(0, 8000);
    if (!reply) return NextResponse.json({ error: "Kala belum mendapat jawaban. Coba lagi." }, { status: 502 });
    let sessionOnly = false;
    let historyError = false;
    if (!chatId) {
      const { data, error } = await auth.supabase.from("kala_chats").insert({ user_id: auth.user.id, title: kalaTitle(messages[0].content), context }).select("id").single();
      if (error) { sessionOnly = missing(error); historyError = !sessionOnly; }
      else chatId = data.id;
    }
    if (chatId) {
      const { error } = await auth.supabase.from("kala_messages").insert([
        { chat_id: chatId, ...messages[messages.length - 1] },
        { chat_id: chatId, role: "assistant", content: reply },
      ]);
      historyError = !!error;
      if (!error) {
        const { error: updateError } = await auth.supabase.from("kala_chats").update({ context, updated_at: new Date().toISOString() }).eq("id", chatId).eq("user_id", auth.user.id);
        historyError = !!updateError;
      }
    }
    return NextResponse.json({ reply, chatId: chatId || null, context, sessionOnly, historyError });
  } catch {
    return NextResponse.json({ error: "Kala belum bisa menjawab. Coba lagi sebentar." }, { status: 500 });
  }
}

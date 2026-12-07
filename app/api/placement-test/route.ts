import { generatePlacementQuestion } from "@/lib/placement";
import { createClient } from "@/utils/supabase/server";
import { getServiceClient } from "@/lib/ai/admin-client";
import { checkRateLimit } from "@/lib/rate-limit";
import { NextResponse } from "next/server";
import { evaluatePlacement, nextPlacementLevel, PLACEMENT_ORDER, publicPlacement, validPlacementQuestion, type PlacementSession } from "@/lib/placement-session";
const CEFR_LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as const;
const fail = (error: string, status: number) => NextResponse.json({error}, {status});
function dbFailure(message: string) {
  if(message.includes('placement_start_limit')) return fail('Batas tiga sesi baru per hari tercapai.',429);
  if(message.includes('placement_not_found')) return fail('Sesi tidak ditemukan.',404);
  if(message.includes('placement_expired')) return fail('Sesi kedaluwarsa. Mulai sesi baru.',410);
  if(message.includes('placement_conflict')) return fail('Sesi berubah. Muat ulang untuk melanjutkan.',409);
  if(message.includes('placement_incomplete')) return fail('Jawab seluruh soal terlebih dahulu.',409);
  return fail('Sesi belum dapat disimpan. Coba lagi.',503);
}
export async function POST(req: Request) {
 try {
  const supabase=await createClient();
  const {data:{user}}=await supabase.auth.getUser();
  if(!user) return fail('Unauthorized',401);
  let body: Record<string, unknown>;
  try { const parsed=await req.json(); if(!parsed || typeof parsed!=='object' || Array.isArray(parsed)) return fail('Permintaan tidak valid.',400); body=parsed; } catch { return fail('JSON tidak valid.',400); }
  const {action}=body;
  // Deny legacy scoring/generation payloads, rather than ignoring supplied scores.
  const allowed: Record<string,string[]>={start:['action'],resume:['action','sessionId'],next:['action','sessionId'],answer:['action','sessionId','index','option'],submit:['action','sessionId'],set_level:['action','level'],profile:['action']};
  if(typeof action!=='string' || !Object.hasOwn(allowed,action) || Object.keys(body).some(k=>!allowed[action].includes(k))) return fail('Kontrak tes berubah. Muat ulang halaman; skor klien tidak diterima.',400);
    // === SET LEVEL MANUALLY ===
    if (action === 'set_level') {
      const { level } = body;
      if (typeof level !== 'string') return fail('Invalid level',400);
      if (!CEFR_LEVELS.includes(level as typeof CEFR_LEVELS[number])) return NextResponse.json({ error: "Invalid level" }, { status: 400 });

      const service=getServiceClient();if(!service)return fail('Level belum dapat disimpan. Coba lagi.',503);
      const res=await service.rpc('placement_choose_level_v1',{p_user_id:user.id,p_level:level});
      if(res.error)return fail('Level belum dapat disimpan. Coba lagi.',503);
      if(res.data?.level!==level)return fail('Penyimpanan level belum dapat dipastikan. Muat ulang.',503);
      return NextResponse.json(res.data);
    }
  if(action==='profile') {
   const res=await supabase.from('profiles').select('cefr_level').eq('id',user.id).maybeSingle();
   if(res.error || !res.data)return fail('Level profil belum dapat dimuat.',503);
   return NextResponse.json({profileLevel:res.data.cefr_level??null});
  }

  if(action==='answer' && (typeof body.index!=='number'||!Number.isInteger(body.index)||body.index<0||body.index>=10||typeof body.option!=='string'||!/^[A-D]$/.test(body.option)))return fail('Index atau opsi tidak valid.',400);
  const service=getServiceClient();
  if(!service) return fail('Tes membutuhkan layanan sesi server.',503);
  let session: PlacementSession;
  if(action==='start') {
   const limit=await checkRateLimit(user.id,'placement-test');if(limit)return limit;
   const res=await service.rpc('placement_begin',{p_user_id:user.id});if(res.error)return dbFailure(res.error.message);session=res.data as PlacementSession;
  } else {
   if(typeof body.sessionId!=='string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(body.sessionId)) return fail('Sesi tidak valid.',400);
   const res=await service.from('placement_sessions').select('*').eq('id',body.sessionId).eq('user_id',user.id).maybeSingle();
   if(res.error)return dbFailure(res.error.message);if(!res.data)return fail('Sesi tidak ditemukan.',404);session=res.data as PlacementSession;
  }
  const response=async (saved: PlacementSession) => {
   if(!saved.result)return NextResponse.json(publicPlacement(saved));
   const profile=await supabase.from('profiles').select('cefr_level').eq('id',user.id).maybeSingle();
   if(profile.error || !profile.data)return fail('Level profil belum dapat dimuat. Muat ulang hasil.',503);
   return NextResponse.json({...publicPlacement(saved),profileLevel:profile.data.cefr_level??null});
  };
  if(session.status==='submitted'){if(action==='answer' && session.state.answers[body.index as number]!==body.option)return fail('Jawaban sudah tersimpan.',409);return response(session);}
  if(session.status!=='open'||new Date(session.expires_at).getTime()<=Date.now())return fail('Sesi kedaluwarsa. Mulai sesi baru.',410);
  // The legacy write RPC is used only for questions/answers, never for finalization.
  const write=async(state: PlacementSession['state'])=>service.rpc('placement_write',{p_user_id:user.id,p_session_id:session.id,p_version:session.version,p_state:state,p_result:null});
  if(action==='answer') {
   const {index,option}=body;
   if(!Number.isInteger(index)||typeof index!=='number'||index<0||index>=10||typeof option!=='string'||!/^[A-D]$/.test(option))return fail('Index atau opsi tidak valid.',400);
   const limit=await checkRateLimit(user.id,'placement-test');if(limit)return limit;
   const s=session.state;
   if(index<s.answers.length){if(s.answers[index]!==option)return fail('Jawaban sudah tersimpan.',409);return NextResponse.json(publicPlacement(session));}
   if(index!==s.answers.length||index!==s.questions.length-1)return fail('Urutan soal tidak valid.',409);
   const res=await write({...s,answers:[...s.answers,option]});if(res.error)return dbFailure(res.error.message);return NextResponse.json(publicPlacement(res.data as PlacementSession));
  }
  if(action==='submit') {
   if(session.state.answers.length!==10)return fail('Jawab seluruh soal terlebih dahulu.',409);
   const limit=await checkRateLimit(user.id,'placement-test');if(limit)return limit;
   const result={...evaluatePlacement(session.state),resultVersion:'placement-advisory-v1' as const};
   const res=await service.rpc('placement_submit_advisory_v1',{p_user_id:user.id,p_session_id:session.id,p_version:session.version,p_result:result});if(res.error)return dbFailure(res.error.message);return response(res.data as PlacementSession);
  }
  // Unanswered questions are reused on next/resume/start. No key is exposed by projection.
  if(session.state.questions.length>session.state.answers.length||session.state.answers.length===10||action==='resume') return NextResponse.json(publicPlacement(session));
  if(action==='next') {const limit=await checkRateLimit(user.id,'placement-test');if(limit)return limit;}
  const index=session.state.answers.length,section=PLACEMENT_ORDER[index],level=nextPlacementLevel(session.state);
  let question;
  try {question=validPlacementQuestion(await generatePlacementQuestion(section,level,user.id),section);}catch{return fail('Generator soal gagal atau format tidak valid. Coba lagi.',502);}
  const res=await write({...session.state,questions:[...session.state.questions,{...question,index,section,level}]});if(res.error)return dbFailure(res.error.message);
  return NextResponse.json(publicPlacement(res.data as PlacementSession));
 } catch(error) { console.error('Placement session error:',error);return fail('Tes belum dapat diproses. Coba lagi.',503); }
}

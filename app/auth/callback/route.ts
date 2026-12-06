import { NextResponse } from 'next/server';
import { createClient } from '@/utils/supabase/server';
import { safeNext } from '@/lib/mcp/oauth';

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');
  // Hanya path relatif milik situs (tanpa //, backslash, atau karakter kontrol); selain itu ke /tools.
  const next = safeNext(searchParams.get('next')) ?? '/tools';

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    
    if (!error) {
      return NextResponse.redirect(`${origin}${next}`);
    }
  }

  // return the user to an error page with instructions
  return NextResponse.redirect(`${origin}/login?error=Could not authenticate with Google`);
}

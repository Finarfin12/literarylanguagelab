"use client";
import Image from "next/image";
import { IconLink } from "@/components/ui/Tip";


import { useEffect, useState } from "react";
import { createClient } from "@/utils/supabase/client";
import { Users, Search, UserPlus, Loader2, GraduationCap, MessageSquare } from "lucide-react";
import Swal from 'sweetalert2';

interface PublicProfile {
  id: string;
  full_name: string;
  avatar_url: string;
  cefr_level: string;
  is_following?: boolean;
}

export default function CommunityPage() {
  const supabase = createClient();
  const [profiles, setProfiles] = useState<PublicProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [currentUser, setCurrentUser] = useState<import("@supabase/supabase-js").User | null>(null);

  useEffect(() => {
    async function fetchCommunity() {
      const { data: { user } } = await supabase.auth.getUser();
      setCurrentUser(user);

      // Fetch public profiles
      const { data: publicProfiles } = await supabase
        .from('profiles')
        .select('id, full_name, avatar_url, cefr_level')
        .eq('is_public', true)
        .neq('id', user?.id || '00000000-0000-0000-0000-000000000000'); // Exclude self

      if (publicProfiles && user) {
        // Fetch follows to see if current user follows them
        const { data: follows } = await supabase
          .from('user_follows')
          .select('following_id')
          .eq('follower_id', user.id);
        
        const followingIds = new Set(follows?.map(f => f.following_id) || []);
        
        const enhancedProfiles = publicProfiles.map(p => ({
          ...p,
          is_following: followingIds.has(p.id)
        }));
        setProfiles(enhancedProfiles);
      } else if (publicProfiles) {
        setProfiles(publicProfiles);
      }
      setLoading(false);
    }
    fetchCommunity();
  }, [supabase]);

  const handleFollowToggle = async (targetId: string, currentlyFollowing: boolean) => {
    if (!currentUser) {
      Swal.fire({ title: "Oops", text: "Silakan login untuk mengikuti pengguna lain.", icon: "warning" });
      return;
    }

    if (currentlyFollowing) {
      // Unfollow
      await supabase.from('user_follows').delete()
        .eq('follower_id', currentUser.id)
        .eq('following_id', targetId);
    } else {
      // Follow
      await supabase.from('user_follows').insert({
        follower_id: currentUser.id,
        following_id: targetId
      });
    }

    // Update local state
    setProfiles(profiles.map(p => 
      p.id === targetId ? { ...p, is_following: !currentlyFollowing } : p
    ));
  };

  const filteredProfiles = profiles.filter(p => 
    p.full_name?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center text-brand-ink animate-pulse"><Loader2 className="w-8 h-8 animate-spin" /></div>;
  }

  return (
    <div className="p-4 md:p-8 max-w-5xl mx-auto min-h-screen">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-12">
        <div>
          <h1 className="text-[28px] md:text-4xl leading-[1.15] font-serif font-medium text-foreground flex items-center gap-3">
            <Users className="w-8 h-8 text-brand-ink" />
            Jejaring Pembaca
          </h1>
          <p className="text-muted-foreground mt-2 text-lg">Temukan, ikuti, dan belajar bersama polyglot lainnya.</p>
        </div>
        
        <div className="relative max-w-xs w-full">
          <Search className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input 
            type="text" 
            placeholder="Cari pembaca..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full bg-background border border-foreground/10 rounded-control pl-10 pr-4 py-3 focus:outline-none focus:border-brand"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredProfiles.map(profile => (
          <div key={profile.id} className="bg-card border border-foreground/10 rounded-card p-6 transition-all hover:border-brand/30 flex flex-col items-center text-center">
            <div className="w-20 h-20 rounded-full bg-brand-tint border-2 border-brand/20 overflow-hidden mb-4 flex items-center justify-center">
              {profile.avatar_url ? (
                <Image unoptimized loading="eager" width={128} height={128} src={profile.avatar_url} alt="Avatar" className="w-full h-full object-cover" />
              ) : (
                <span className="text-brand-ink font-bold text-2xl uppercase">{profile.full_name?.charAt(0) || '?'}</span>
              )}
            </div>
            
            <h3 className="text-lg font-bold text-foreground mb-1">{profile.full_name || 'Anonim'}</h3>
            <div className="flex items-center gap-2 text-sm text-muted-foreground mb-6 bg-foreground/5 px-3 py-1 rounded-full">
              <GraduationCap className="w-3.5 h-3.5 text-brand-ink" /> {profile.cefr_level || 'Level belum diketahui'}
            </div>

            <div className="w-full flex gap-2">
              <button 
                onClick={() => handleFollowToggle(profile.id, !!profile.is_following)}
                className={`flex-1 py-2.5 rounded-control font-bold flex items-center justify-center gap-2 transition-all ${
                  profile.is_following 
                    ? 'bg-foreground/5 text-foreground hover:bg-danger-tint hover:text-danger' 
                    : 'bg-brand-solid text-on-brand hover:bg-brand-hover '
                }`}
              >
                {profile.is_following ? (
                  <>Unfollow</>
                ) : (
                  <><UserPlus className="w-4 h-4" /> Follow</>
                )}
              </button>
              
              <IconLink
                href={`/messages?user_id=${profile.id}`}
                className="w-12 h-11 flex items-center justify-center bg-brand-tint text-brand-ink hover:bg-brand hover:text-white rounded-control transition-all shrink-0"
                tip="Kirim Pesan"
              >
                <MessageSquare className="w-5 h-5" />
              </IconLink>
            </div>
          </div>
        ))}
        {filteredProfiles.length === 0 && (
          <div className="col-span-full text-center py-20 text-muted-foreground bg-foreground/5 rounded-card border border-dashed border-foreground/10">
            Tidak ada pembaca yang ditemukan dengan kriteria tersebut.
          </div>
        )}
      </div>
    </div>
  );
}

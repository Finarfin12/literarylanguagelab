import Kala from "@/components/illustrations/Kala";
import WavyBand from "@/components/learn/WavyBand";
import { ButtonLink } from "@/components/ui/primitives";

/** Kepala profil (R1): pita hijau bergelombang, nama serif besar, avatar inisial bertoken, Kala membaca, tombol Edit profil. */
export default function ProfileHeader({ name, since, avatarUrl }: { name: string; since: string; avatarUrl?: string | null }) {
  const initial = (name.trim()[0] ?? "?").toUpperCase();
  return (
    <WavyBand className="pt-6 md:pt-10 pb-14">
      <div className="mx-auto w-full max-w-[960px] px-4 md:px-6">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-4">
          {avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- avatar pengguna dari sumber luar
            <img src={avatarUrl} alt="" className="w-20 h-20 rounded-full border-2 border-foreground object-cover shrink-0" />
          ) : (
            <span aria-hidden="true" className="w-20 h-20 rounded-full border-2 border-foreground bg-brand-tint text-brand-ink flex items-center justify-center font-serif text-4xl shrink-0">
              {initial}
            </span>
          )}
          <div className="min-w-0 flex-1">
            <h1 className="font-serif text-[34px] md:text-[48px] font-medium leading-[1.1] text-foreground break-words">{name}</h1>
            <p className="text-muted-foreground mt-1">Bergabung sejak {since}</p>
          </div>
          <div className="hidden sm:block shrink-0"><Kala pose="membaca" size={104} /></div>
        </div>
        <div className="mt-4">
          <ButtonLink href="/settings" variant="secondary" className="min-h-[44px] px-5">Edit profil</ButtonLink>
        </div>
      </div>
    </WavyBand>
  );
}

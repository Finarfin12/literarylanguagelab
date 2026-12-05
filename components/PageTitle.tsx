/** Judul halaman (D6): serif besar, satu kalimat pengantar, lalu garis ganda tipis di bawahnya. */
export default function PageTitle({ title, children, kala, className = "" }: { title: string; children?: React.ReactNode; kala?: React.ReactNode; className?: string }) {
  return (
    <header className={`mb-6 ${className}`}>
      <div className="flex items-center gap-4">
        {kala}
        <div className="min-w-0 flex-1">
          <h1 className="font-serif text-[34px] md:text-[48px] font-medium leading-[1.1] text-foreground">{title}</h1>
          {children && <p className="text-muted-foreground mt-2 max-w-xl md:text-lg">{children}</p>}
        </div>
      </div>
      <div className="mt-4 h-[5px] border-y border-foreground/70" aria-hidden="true" />
    </header>
  );
}

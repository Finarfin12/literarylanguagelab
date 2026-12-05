import type { HTMLAttributes } from "react";

/**
 * Kartu fokus (D2, D6): satu-satunya kartu bergaris tinta 2 px di sebuah layar, untuk aksi yang paling penting.
 * Kartu lain tetap Card biasa bergaris tipis. Jangan dipakai lebih dari satu kali per layar.
 */
export default function FocusCard({ className = "", children, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={`rounded-card border-2 border-foreground bg-card p-5 md:p-6 ${className}`} {...props}>
      {children}
    </div>
  );
}

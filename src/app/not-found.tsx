import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="h-screen flex flex-col items-center justify-center bg-[#0A0C10] text-white p-6">
      <div className="relative mb-8">
        <div className="absolute -inset-12 bg-primary/20 rounded-full blur-3xl animate-pulse" />
        <h1 className="text-9xl font-black italic tracking-tighter opacity-20">404</h1>
        <div className="absolute inset-0 flex items-center justify-center">
          <p className="text-xl font-black uppercase tracking-[0.3em] text-primary">Lost in Space</p>
        </div>
      </div>
      
      <div className="text-center space-y-6 max-w-md">
        <h2 className="text-2xl font-bold tracking-tight">This page does not exist.</h2>
        <p className="text-muted-foreground text-sm leading-relaxed">
          The coordinates you entered don&apos;t match any of our platform modules. 
          Let&apos;s get you back to the home base.
        </p>
        
        <div className="pt-4">
          <Button asChild className="rounded-full px-8 font-black uppercase text-[10px] tracking-widest shadow-[0_0_20px_rgba(59,130,246,0.3)]">
            <Link href="/">Back to Dashboard</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}

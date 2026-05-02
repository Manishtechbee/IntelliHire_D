"use client";

import { useEffect, useState } from "react";
import { PanelLeftCloseIcon, PanelLeftIcon, SearchIcon } from "lucide-react";
import { usePathname } from "next/navigation";

import { Button } from "@/components/ui/button";
import { useSidebar } from "@/components/ui/sidebar";
import { cn } from "@/lib/utils";

import { DashboardCommand } from "./dashboard-command";
import { ThemeToggle } from "./theme-toggle";

export const DashboardNavbar = () => {
  const { state, toggleSidebar, isMobile } = useSidebar();
  const [commandOpen, setCommandOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setCommandOpen((open) => !open);
      }
    };

    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, []);

  // Show search bar only for specific tabs
  const showSearch = ["/meetings", "/code-editor", "/agents", "/interviews"].includes(pathname);

  // Determine if we are in the code editor to apply a dark theme to the navbar
  const isCodeEditor = pathname.startsWith("/code-editor");

  return (
    <>
      <DashboardCommand open={commandOpen} setOpen={setCommandOpen} />
      <nav className={cn(
        "flex px-4 gap-x-2 items-center py-3 border-b",
        isCodeEditor ? "bg-[#0A0C10] border-white/5 text-white" : "bg-background"
      )}>
        <Button 
          className={cn(
            "size-9",
            isCodeEditor && "bg-white/5 border-white/10 hover:bg-white/10 text-white"
          )} 
          variant="outline" 
          onClick={toggleSidebar}
        >
          {(state === "collapsed" || isMobile) 
            ?  <PanelLeftIcon className="size-4" /> 
            : <PanelLeftCloseIcon className="size-4" />
          }
        </Button>
        
        {showSearch && (
          <Button
            className={cn(
              "h-9 w-[240px] justify-start font-normal text-muted-foreground hover:text-muted-foreground animate-in slide-in-from-left-2 duration-300",
              isCodeEditor && "bg-white/5 border-white/10 hover:bg-white/10 text-white/70"
            )}
            variant="outline"
            size="sm"
            onClick={() => setCommandOpen((open) => !open)}
          >
            <SearchIcon className="size-4" />
            Search
            <kbd className={cn(
              "ml-auto pointer-events-none inline-flex h-5 select-none items-center gap-1 rounded border px-1.5 font-mono text-[10px] font-medium",
              isCodeEditor ? "bg-white/10 border-white/10 text-white/40" : "bg-muted text-muted-foreground"
            )}>
              <span className="text-xs">&#8984;</span>K
            </kbd>
          </Button>
        )}

        <div className="ml-auto flex items-center gap-2">
          <ThemeToggle className={cn(
            isCodeEditor && "bg-white/5 border-white/10 hover:bg-white/10 text-white"
          )} />
        </div>
      </nav>
    </>
  );
};

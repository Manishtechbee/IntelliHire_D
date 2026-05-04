"use client";

import { useEffect, useState, createContext, useContext, Suspense } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { cn } from "@/lib/utils";

const LoadingContext = createContext<{
  isLoading: boolean;
  setIsLoading: (loading: boolean) => void;
}>({
  isLoading: false,
  setIsLoading: () => {},
});

export const usePageLoading = () => useContext(LoadingContext);

const SearchParamsHandler = () => {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { setIsLoading } = usePageLoading();

  useEffect(() => {
    setIsLoading(false);
  }, [pathname, searchParams, setIsLoading]);

  return null;
};

export const PageLoadingProvider = ({ children }: { children: React.ReactNode }) => {
  const [isLoading, setIsLoading] = useState(false);

  // Prevent scroll when loading
  useEffect(() => {
    if (isLoading) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isLoading]);

  // Hack to catch all internal navigation clicks
  useEffect(() => {
    const handleAnchorClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      const anchor = target.closest("a");

      if (
        anchor && 
        anchor.href && 
        anchor.href.startsWith(window.location.origin) && 
        !anchor.href.includes("#") &&
        anchor.target !== "_blank" &&
        !event.ctrlKey &&
        !event.metaKey
      ) {
        // Only show loader if navigating to a different page
        if (anchor.pathname !== window.location.pathname || anchor.search !== window.location.search) {
          setIsLoading(true);
        }
      }
    };

    document.addEventListener("click", handleAnchorClick);
    return () => document.removeEventListener("click", handleAnchorClick);
  }, []);

  return (
    <LoadingContext.Provider value={{ isLoading, setIsLoading }}>
      <Suspense fallback={null}>
        <SearchParamsHandler />
      </Suspense>
      <div className={cn(
        "transition-all duration-700 ease-in-out", 
        isLoading && "blur-xl grayscale-[0.5] scale-[0.98] pointer-events-none opacity-50"
      )}>
        {children}
      </div>
      
      {isLoading && (
        <div className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-background/80 backdrop-blur-2xl animate-in fade-in duration-500">
          <div className="relative flex flex-col items-center gap-8">
            <div className="relative">
              {/* Outer Glow Ring */}
              <div className="absolute -inset-12 bg-primary/20 rounded-full blur-3xl animate-pulse" />
              
              {/* Spinning Ring */}
              <div className="size-24 rounded-full border-t-2 border-r-2 border-primary animate-spin" />
              
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="size-12 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center">
                  <div className="size-2 bg-primary rounded-full animate-ping" />
                </div>
              </div>
            </div>
            
            <div className="text-center space-y-4">
              <div className="space-y-1">
                <h2 className="text-2xl font-bold tracking-tight text-foreground">
                  IntelliHire
                </h2>
                <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-[0.3em]">
                  Elevating the Interview Experience
                </p>
              </div>
              
              <div className="w-40 h-[1px] bg-border relative overflow-hidden mx-auto">
                <div className="absolute inset-0 bg-primary w-1/2 animate-progress-loading" />
              </div>
            </div>
          </div>
        </div>
      )}
    </LoadingContext.Provider>
  );
};

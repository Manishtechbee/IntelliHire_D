"use client";
import Link from "next/link";
import { authClient } from "@/lib/auth-client";

import { Button } from "@/components/ui/button";

export const CallEnded = () => {
  const { data: session } = authClient.useSession();
  const user = session?.user as { role?: string } | undefined;
  const role = user?.role || "participant";

  return (
    <div className="flex flex-col items-center justify-center h-full bg-radial from-sidebar-accent to-sidebar">
      <div className="py-4 px-8 flex flex-1 items-center justify-center">
        <div className="flex flex-col items-center justify-center gap-y-6 bg-background rounded-lg p-10 shadow-sm">
          <div className="flex flex-col gap-y-2 text-center">
            <h6 className="text-2xl font-bold text-foreground">You have ended the call</h6>
            <p className="text-sm font-medium text-muted-foreground">The interview session has been finalized. Your recording and summary will appear in your dashboard shortly.</p>
          </div>
          <Button asChild>
            <Link href={role === "recruiter" ? "/interviews" : "/meetings"}>
              Back to {role === "recruiter" ? "Interviews" : "Meetings"}
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
};

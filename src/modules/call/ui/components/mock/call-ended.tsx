"use client";
import Link from "next/link";

import { authClient } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";

export const MockCallEnded = () => {
  const { data: session } = authClient.useSession();
  const user = session?.user as { role?: string } | undefined;
  const role = user?.role || "participant";

  return (
    <div className="flex flex-col items-center justify-center h-full bg-radial from-sidebar-accent to-sidebar">
      <div className="py-4 px-8 flex flex-1 items-center justify-center">
        <div className="flex flex-col items-center justify-center gap-y-6 bg-background rounded-lg p-10 shadow-sm">
          <div className="flex flex-col gap-y-2 text-center text-sidebar-foreground">
            <h6 className="text-lg font-medium">You have ended the call</h6>
            <p className="text-sm">Summary will appear in a few minutes.</p>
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

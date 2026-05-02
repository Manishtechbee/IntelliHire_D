"use client";

import { useRouter } from "next/navigation";
import { useSuspenseQuery } from "@tanstack/react-query";

import { useTRPC } from "@/trpc/client";
import { DataTable } from "@/components/data-table";
import { EmptyState } from "@/components/empty-state";
import { LoadingState } from "@/components/loading-state";
import { DataPagination } from "@/components/data-pagination";

import { interviewColumns } from "@/modules/meetings/ui/components/columns";
import { useMeetingsFilters } from "@/modules/meetings/hooks/use-meetings-filters";
import { authClient } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { NewInterviewDialog } from "../components/new-interview-dialog";
import { useState } from "react";

export const InterviewsView = () => {
  const trpc = useTRPC();
  const router = useRouter();
  const [filters, setFilters] = useMeetingsFilters();
  const { data: session } = authClient.useSession();
  const [openNewInterviewDialog, setOpenNewInterviewDialog] = useState(false);

  const { data } = useSuspenseQuery(trpc.meetings.getMany.queryOptions({
    ...filters,
    type: "interview",
  }));
  
  const user = session?.user as any;
  const isRecruiter = user?.role === "recruiter";

  const scheduledInterviews = data.items.filter(i => i.status === "upcoming" || i.status === "active");
  const pastInterviews = data.items.filter(i => i.status === "completed" || i.status === "cancelled");

  return (
    <div className="flex-1 pb-4 px-4 md:px-8 flex flex-col gap-y-4">
      <NewInterviewDialog 
        open={openNewInterviewDialog} 
        onOpenChange={setOpenNewInterviewDialog} 
      />
      <div className="flex flex-col gap-1 mb-4 px-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            {isRecruiter ? "Interviews" : "My Interviews"}
          </h1>
          <p className="text-muted-foreground text-sm">
            {isRecruiter 
              ? "Schedule and manage AI-led interviews for your candidates."
              : "View and join your upcoming and past interviews."}
          </p>
        </div>
        {isRecruiter && (
          <Button onClick={() => setOpenNewInterviewDialog(true)}>
            Create Interview
          </Button>
        )}
      </div>

      <div className="space-y-8">
        <section className="space-y-4">
          <div className="flex items-center justify-between border-b pb-2">
            <h2 className="text-xl font-semibold">Scheduled Interviews</h2>
          </div>
          <DataTable 
            data={scheduledInterviews} 
            columns={interviewColumns} 
            onRowClick={(row) => router.push(`/meetings/${row.id}`)}
          />
          {scheduledInterviews.length === 0 && (
            <p className="text-sm text-muted-foreground italic py-4 px-2 bg-white/5 rounded-lg">
              No scheduled interviews found.
            </p>
          )}
        </section>

        <section className="space-y-4 opacity-70 hover:opacity-100 transition-opacity">
          <div className="flex items-center justify-between border-b pb-2">
            <h2 className="text-xl font-semibold">Past Interviews</h2>
          </div>
          <DataTable 
            data={pastInterviews} 
            columns={interviewColumns} 
            onRowClick={(row) => router.push(`/meetings/${row.id}`)}
          />
          {pastInterviews.length === 0 && (
            <p className="text-sm text-muted-foreground italic py-4 px-2 bg-white/5 rounded-lg">
              No past interviews found.
            </p>
          )}
        </section>
      </div>

      <DataPagination
        page={filters.page}
        totalPages={data.totalPages}
        onPageChange={(page) => setFilters({ page })}
      />
    </div>
  );
};

export const InterviewsViewLoading = () => {
  return (
    <LoadingState
      title="Loading Interviews"
      description="Retrieving your interview history..."
    />
  );
};

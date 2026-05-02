import { Suspense } from "react";
import { ErrorBoundary } from "react-error-boundary";
import { ResumeDetailView, ResumeDetailViewLoading } from "@/modules/resumes/ui/views";

export default async function ResumeDetailPage({ 
  params 
}: { 
  params: Promise<{ id: string }> 
}) {
  const { id } = await params;

  return (
    <ErrorBoundary fallback={<div>Error loading resume</div>}>
      <Suspense fallback={<ResumeDetailViewLoading />}>
        <ResumeDetailView id={id} />
      </Suspense>
    </ErrorBoundary>
  );
}

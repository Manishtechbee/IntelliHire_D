import { ProblemDetailView } from "@/modules/code-editor/ui/views/problem-detail-view";

interface PageProps {
  params: Promise<{ id: string }>;
}

const Page = async ({ params }: PageProps) => {
  const { id } = await params;

  return <ProblemDetailView id={id} />;
};

export default Page;

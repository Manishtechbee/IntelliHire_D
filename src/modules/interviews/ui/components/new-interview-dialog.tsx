import { useRouter } from "next/navigation";

import { ResponsiveDialog } from "@/components/responsive-dialog";
import { MeetingForm } from "@/modules/meetings/ui/components/meeting-form";

interface NewInterviewDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export const NewInterviewDialog = ({
  open,
  onOpenChange,
}: NewInterviewDialogProps) => {
  const router = useRouter();

  return (
    <ResponsiveDialog
      title="New AI Interview"
      description="Create a new proctored AI-led interview"
      open={open}
      onOpenChange={onOpenChange}
    >
      <MeetingForm
        type="interview"
        onSuccess={() => {
          onOpenChange(false);
          // router.push(`/call/${id}`); // Removed redirect
        }}
        onCancel={() => onOpenChange(false)}
      />
    </ResponsiveDialog>
  );
};

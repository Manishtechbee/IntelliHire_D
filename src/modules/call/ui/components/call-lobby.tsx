"use client";
import Link from "next/link";
import { LogInIcon } from "lucide-react";
import {
  DefaultVideoPlaceholder,
  StreamVideoParticipant,
  ToggleAudioPreviewButton,
  ToggleVideoPreviewButton,
  useCallStateHooks,
  useCall,
  VideoPreview,
} from "@stream-io/video-react-sdk";

import { authClient } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { generateAvatarUri } from "@/lib/avatar";

import "@stream-io/video-react-sdk/dist/css/styles.css";
import { useEffect } from "react";

interface Props {
  isHost: boolean;
  onJoin: () => void;
};

const DisabledVideoPreview = () => {
  const { data } = authClient.useSession();

  return (
    <DefaultVideoPlaceholder
      participant={
        {
          name: data?.user.name ?? "",
          image:
            data?.user.image ??
            generateAvatarUri({
              seed: data?.user.name ?? "",
              variant: "initials",
            }),
        } as StreamVideoParticipant
      }
    />
  )
}

const AllowBrowserPermissions = () => {
  return (
    <p className="text-sm">
      Please grant your browser a permission to access your camera and
      microphone.
    </p>
  );
};

export const CallLobby = ({ isHost, onJoin }: Props) => {
  const { data: session } = authClient.useSession();
  const user = session?.user as { role?: string } | undefined;
  const role = isHost ? "recruiter" : (user?.role || "participant");
  const { useMicrophoneState, useCameraState } = useCallStateHooks();
  const { hasBrowserPermission: hasMicPermission } = useMicrophoneState();
  const { hasBrowserPermission: hasCameraPermission } = useCameraState();

  const hasBrowserMediaPermission = hasCameraPermission && hasMicPermission;

  const call = useCall();
  useEffect(() => {
    if (role === "recruiter" && call) {
      call.camera.enable().catch(() => {});
      call.microphone.enable().catch(() => {});
    }
  }, [role, call]);

  console.log("[CallLobby] Render:", { isHost, role, hasBrowserMediaPermission });

  return (
    <div className="flex flex-col items-center justify-center h-full bg-radial from-sidebar-accent to-sidebar">
      <div className="py-4 px-8 flex flex-1 items-center justify-center">
        <div className="flex flex-col items-center justify-center gap-y-6 bg-background rounded-lg p-10 shadow-sm">
          <div className="flex flex-col gap-y-2 text-center">
            <h6 className="text-xl font-bold text-foreground">Ready to join?</h6>
            <p className="text-sm text-muted-foreground font-medium">Set up your call before joining</p>
          </div>
          <VideoPreview
            DisabledVideoPreview={
              hasBrowserMediaPermission
                ? DisabledVideoPreview
                : AllowBrowserPermissions
            }
          />
          <div className="flex gap-x-2">
            <ToggleAudioPreviewButton />
            <ToggleVideoPreviewButton />
          </div>
          <div className="flex flex-col gap-y-4 w-full">
            {!hasBrowserMediaPermission && (
              <p className="text-[10px] text-red-500 font-medium text-center bg-red-50 p-2 rounded border border-red-100">
                Camera and microphone access are required to proceed.
              </p>
            )}
            <div className="flex gap-x-2 justify-between w-full">
              <Button asChild variant="ghost">
                <Link href={role === "recruiter" ? "/interviews" : "/meetings"}>
                  Cancel
                </Link>
              </Button>
              <Button
                onClick={onJoin}
                disabled={!hasBrowserMediaPermission}
                className="gap-x-2"
              >
                <LogInIcon className="size-4" />
                Join Call
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
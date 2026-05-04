"use client";

import { LoaderIcon } from "lucide-react";
import { useEffect, useState, useMemo } from "react";
import { useMutation } from "@tanstack/react-query";
import {
  Call,
  CallingState,
  StreamCall,
  StreamVideo,
  StreamVideoClient,
} from "@stream-io/video-react-sdk";
import { StreamChat, Channel as StreamChannel } from "stream-chat";

import { useTRPC } from "@/trpc/client";

import "@stream-io/video-react-sdk/dist/css/styles.css";
import "stream-chat-react/dist/css/v2/index.css";
import { CallUI } from "./call-ui";

interface Props {
  meetingId: string;
  meetingName: string;
  isHost: boolean;
  autoJoin: boolean;
  sharedStream?: MediaStream | null;
  userId: string;
  userName: string;
  userImage: string;
  participantAdmitted?: boolean;
  onJoined?: () => void;
};

export const CallConnect = ({
  meetingId,
  meetingName,
  isHost,
  autoJoin,
  sharedStream,
  userId,
  userName,
  userImage,
  participantAdmitted,
  onJoined,
}: Props) => {
  const trpc = useTRPC();
  const tokenOptions = useMemo(() => trpc.meetings.generateToken.mutationOptions(), [trpc]);
  const { mutateAsync: generateToken } = useMutation(tokenOptions);

  const [client, setClient] = useState<StreamVideoClient>();
  const [chatClient, setChatClient] = useState<StreamChat>();
  const [channel, setChannel] = useState<StreamChannel>();

  useEffect(() => {
    let _chatClient: StreamChat;
    let _videoClient: StreamVideoClient;

    const initClients = async () => {
      const apiKey = process.env.NEXT_PUBLIC_STREAM_VIDEO_API_KEY!;
      const token = await generateToken();

      // Initialize Video Client using getOrCreateInstance
      _videoClient = StreamVideoClient.getOrCreateInstance({
        apiKey,
        user: { id: userId, name: userName, image: userImage },
        token,
      });
      setClient(_videoClient);

      // Initialize Chat Client
      _chatClient = StreamChat.getInstance(apiKey);
      
      // Only connect if not already connected to avoid "Consecutive calls to connectUser"
      if (!_chatClient.userID) {
        await _chatClient.connectUser(
          { id: userId, name: userName, image: userImage },
          token
        );
      }
      setChatClient(_chatClient);

      const _channel = _chatClient.channel("messaging", meetingId);
      await _channel.watch();
      setChannel(_channel);
    };

    initClients();

    return () => {
      // Don't set state to undefined in cleanup if it might trigger unnecessary re-renders
      // but ensure connections are closed if the component truly unmounts
      const cleanup = async () => {
        if (_videoClient) {
          await _videoClient.disconnectUser();
        }
        if (_chatClient) {
          await _chatClient.disconnectUser();
        }
      };
      cleanup();
    };
  }, [userId, userName, userImage, meetingId, generateToken]);

  const [call, setCall] = useState<Call>();
  useEffect(() => {
    if (!client) return;

    const _call = client.call("default", meetingId);
    setCall(_call);

    return () => {
      if (_call.state.callingState !== CallingState.LEFT) {
        _call.leave();
        setCall(undefined);
      }
    };
  }, [client, meetingId]);

  if (!client || !call || !chatClient || !channel) {
    return (
      <div className="flex h-screen items-center justify-center bg-radial from-sidebar-accent to-sidebar">
        <LoaderIcon className="size-6 animate-spin text-white" />
      </div>
    );
  }

  return (
    <StreamVideo client={client}>
      <StreamCall call={call}>
        <CallUI 
          meetingId={meetingId} 
          meetingName={meetingName} 
          isHost={isHost}
          autoJoin={autoJoin}
          sharedStream={sharedStream}
          chatClient={chatClient} 
          channel={channel} 
          participantAdmitted={participantAdmitted}
          onJoined={onJoined} 
        />
      </StreamCall>
    </StreamVideo>
  );
};

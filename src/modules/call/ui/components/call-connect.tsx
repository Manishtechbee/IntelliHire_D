"use client";

import { LoaderIcon } from "lucide-react";
import { useEffect, useState } from "react";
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
  userId: string;
  userName: string;
  userImage: string;
};

export const CallConnect = ({
  meetingId,
  meetingName,
  userId,
  userName,
  userImage,
}: Props) => {
  const trpc = useTRPC();
  const { mutateAsync: generateToken } = useMutation(
    trpc.meetings.generateToken.mutationOptions(),
  );

  const [client, setClient] = useState<StreamVideoClient>();
  const [chatClient, setChatClient] = useState<StreamChat>();
  const [channel, setChannel] = useState<StreamChannel>();

  useEffect(() => {
    let _chatClient: StreamChat;
    
    const initClients = async () => {
      const apiKey = process.env.NEXT_PUBLIC_STREAM_VIDEO_API_KEY!;
      const token = await generateToken();

      // Initialize Video Client
      const _videoClient = new StreamVideoClient({
        apiKey,
        user: { id: userId, name: userName, image: userImage },
        token,
      });
      setClient(_videoClient);

      // Initialize Chat Client
      _chatClient = StreamChat.getInstance(apiKey);
      await _chatClient.connectUser(
        { id: userId, name: userName, image: userImage },
        token
      );
      setChatClient(_chatClient);

      const _channel = _chatClient.channel("messaging", meetingId);
      await _channel.watch();
      setChannel(_channel);
    };

    initClients();

    return () => {
      if (client) client.disconnectUser();
      if (_chatClient) _chatClient.disconnectUser();
      setClient(undefined);
      setChatClient(undefined);
      setChannel(undefined);
    };
  }, [userId, userName, userImage, meetingId]);

  const [call, setCall] = useState<Call>();
  useEffect(() => {
      if (!client) return;

      const _call = client.call("default", meetingId);
      _call.camera.enable();
      _call.microphone.enable();
      setCall(_call);

      return () => {
        if (_call.state.callingState !== CallingState.LEFT) {
          _call.leave();
          _call.endCall();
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
        <CallUI meetingName={meetingName} chatClient={chatClient} channel={channel} />
      </StreamCall>
    </StreamVideo>
  );
};

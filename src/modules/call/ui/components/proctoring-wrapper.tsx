"use client";

import { useEffect, useState, useRef } from "react";
import { AlertTriangle, LoaderIcon, VideoIcon, VideoOffIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

interface Props {
  children: React.ReactNode;
  durationMinutes?: number;
  onStreamAcquired?: (stream: MediaStream) => void;
}

export const ProctoringWrapper = ({ children, durationMinutes = 30, onStreamAcquired }: Props) => {
  const [isStarted, setIsStarted] = useState(false);
  const [timeLeft, setTimeLeft] = useState(durationMinutes * 60);
  const [violations, setViolations] = useState<string[]>([]);
  const [isInitializing, setIsInitializing] = useState(false);

  const [isFaceDetected, setIsFaceDetected] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const detectorRef = useRef<unknown>(null);

  // Initialize MediaPipe Face Detector
  const initializeProctoring = async () => {
    // 0. Request Full Screen FIRST to capture the user gesture
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      }
    } catch (fsErr) {
      console.warn("Fullscreen request failed", fsErr);
    }

    setIsInitializing(true);
    try {
      // 1. Release any existing streams to prevent hardware collision
      if (videoRef.current && videoRef.current.srcObject) {
        const tracks = (videoRef.current.srcObject as MediaStream).getTracks();
        tracks.forEach(track => track.stop());
        videoRef.current.srcObject = null;
      }

      // 2. Request Camera & Microphone Permission (with retry mechanism)
      let stream: MediaStream | null = null;
      let lastErr: unknown = null;

      for (let i = 0; i < 3; i++) {
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: { width: 1280, height: 720 },
            audio: true
          });
          if (stream) break;
        } catch (err) {
          lastErr = err;
          await new Promise(r => setTimeout(r, 1000)); // Wait 1s before retry
        }
      }

      if (!stream) {
        if ((lastErr as Error)?.name === "NotAllowedError") throw new Error("CAMERA_MIC_DENIED");
        throw new Error("HARDWARE_BUSY");
      }

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        onStreamAcquired?.(stream);
        await new Promise((resolve, reject) => {
          if (videoRef.current) {
            const timeout = setTimeout(() => reject(new Error("VIDEO_TIMEOUT")), 5000);
            videoRef.current.onloadedmetadata = () => {
              clearTimeout(timeout);
              videoRef.current?.play().then(resolve).catch(reject);
            };
          }
        });
      }

      // 3. Load MediaPipe via dynamic import
      let tasksVision: unknown;
      try {
        // @ts-expect-error - dynamic mjs import
        tasksVision = await import(/* webpackIgnore: true */ "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.35/vision_bundle.mjs");
      } catch {
        const win = window as unknown as Record<string, unknown>;
        if (!win.FilesetResolver || !win.FaceDetector) {
          await new Promise<void>((resolve, reject) => {
            const script = document.createElement("script");
            script.src = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.35/vision_bundle.js";
            script.crossOrigin = "anonymous";
            script.onload = () => resolve();
            script.onerror = () => reject(new Error("SDK_LOAD_FAILED"));
            document.head.appendChild(script);
          });
        }
        tasksVision = window;
      }

      const { FilesetResolver, FaceDetector } = tasksVision as { FilesetResolver: unknown; FaceDetector: unknown };

      // 4. Load MediaPipe Model
      const vision = await (FilesetResolver as { forVisionTasks: (s: string) => Promise<unknown> }).forVisionTasks(
        "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.35/wasm"
      );

      const faceDetector = await (FaceDetector as { createFromOptions: (v: unknown, o: unknown) => Promise<unknown> }).createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: "https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite",
          delegate: "GPU",
        },
        runningMode: "VIDEO",
      });

      detectorRef.current = faceDetector;

      setIsStarted(true);
      toast.success("Security protocols active. Session started.");
    } catch (err: unknown) {
      const error = err as Error;
      let title = "Initialization Failed";
      let desc = "An unexpected error occurred.";

      if (error.message === "CAMERA_MIC_DENIED") {
        title = "Permissions Required";
        desc = "Camera and microphone access are mandatory for proctoring.";
      } else if (error.message === "HARDWARE_BUSY") {
        title = "Hardware Busy";
        desc = "Your camera is being used by another application or still initializing. Please try again in a moment.";
      } else if (error.message === "SDK_LOAD_FAILED") {
        title = "Network Error";
        desc = "Could not load security modules. Check your connection.";
      }

      toast.error(title, { description: desc });
    } finally {
      setIsInitializing(false);
    }
  };

  // Visibility and Fullscreen Listeners
  useEffect(() => {
    if (!isStarted) return;

    const handleVisibilityChange = () => {
      if (document.hidden) {
        setViolations((prev) => [...prev, `Tab switch at ${new Date().toLocaleTimeString()}`]);
        toast.error("Warning: Tab switching is strictly prohibited!");
      }
    };

    const handleFullscreenChange = () => {
      if (!document.fullscreenElement) {
        setViolations((prev) => [...prev, `Exited fullscreen at ${new Date().toLocaleTimeString()}`]);
        toast.error("Warning: Please return to full-screen mode immediately!");
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    document.addEventListener("fullscreenchange", handleFullscreenChange);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
    };
  }, [isStarted]);

  // Face Detection Loop
  useEffect(() => {
    if (!isStarted || !detectorRef.current || !videoRef.current) return;

    let animationFrameId: number;
    let lastVideoTime = -1;

    const detectFaces = async () => {
      if (!videoRef.current || !detectorRef.current || !isStarted) return;

      const video = videoRef.current;

      try {
        if (video.readyState >= 2 && !video.paused && video.currentTime !== lastVideoTime) {
          lastVideoTime = video.currentTime;
          
          const detections = (detectorRef.current as { detectForVideo: (v: HTMLVideoElement, t: number) => { detections: unknown[] } }).detectForVideo(video, performance.now());
          const hasFace = detections && detections.detections && detections.detections.length > 0;

          if (!hasFace) {
            console.warn("[Proctoring] No face detected at", new Date().toLocaleTimeString());
            toast.error("Warning: No face detected. Please stay in view.", {
              id: "face-detection-warning",
              duration: 3000
            });
            setIsFaceDetected(false);
          } else {
            setIsFaceDetected(true);
          }
        } else if (video.paused || video.ended) {
          setIsFaceDetected(false);
        }
      } catch (err) {
        console.error("[Proctoring] Detection loop error:", err);
        setIsFaceDetected(false);
      }
      
      animationFrameId = requestAnimationFrame(detectFaces);
    };

    detectFaces();

    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, [isStarted]);

  // Timer Countdown
  useEffect(() => {
    if (!isStarted || timeLeft <= 0) return;

    const interval = setInterval(() => {
      setTimeLeft((prev) => prev - 1);
    }, 1000);

    return () => clearInterval(interval);
  }, [isStarted, timeLeft]);

  const [isCameraPaused, setIsCameraPaused] = useState(false);

  // Toggle Camera tracks to allow other apps access
  const toggleCamera = async () => {
    if (isCameraPaused) {
      // Resume
      setIsInitializing(true);
      try {
        await initializeProctoring();
        setIsCameraPaused(false);
      } catch {
        toast.error("Failed to resume camera");
      } finally {
        setIsInitializing(false);
      }
    } else {
      // Pause/Release
      if (videoRef.current?.srcObject) {
        const stream = videoRef.current.srcObject as MediaStream;
        stream.getTracks().forEach(track => track.stop());
        videoRef.current.srcObject = null;
      }
      setIsCameraPaused(true);
      setIsFaceDetected(false);
    }
  };

  // Format Time
  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s < 10 ? "0" : ""}${s}`;
  };

  if (!isStarted) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-[#0A0C10] text-white p-6">
        <div className="max-w-md w-full bg-[#11141A] border border-white/10 rounded-2xl p-8 text-center shadow-2xl">
          <AlertTriangle className="size-12 text-yellow-500 mx-auto mb-6" />
          <h1 className="text-2xl font-bold mb-4">Secure Interview Session</h1>
          <p className="text-sm text-white/60 mb-8">
            This is a proctored interview. To maintain integrity, you must grant camera/mic permissions and enter full-screen mode.
          </p>

          <div className="space-y-3 mb-8 text-left">
            <div className="flex items-center gap-3 text-xs text-white/80">
              <div className="size-1.5 rounded-full bg-primary" />
              Tab switching is prohibited
            </div>
            <div className="flex items-center gap-3 text-xs text-white/80">
              <div className="size-1.5 rounded-full bg-primary" />
              Exiting full-screen is prohibited
            </div>
            <div className="flex items-center gap-3 text-xs text-white/80">
              <div className="size-1.5 rounded-full bg-primary" />
              Camera must remain on at all times
            </div>
          </div>

          <Button
            onClick={initializeProctoring}
            disabled={isInitializing}
            className="w-full h-12 text-md font-bold bg-primary hover:bg-primary/90 rounded-xl"
          >
            {isInitializing ? (
              <><LoaderIcon className="mr-2 size-4 animate-spin" /> Initializing...</>
            ) : (
              "Enter Secure Session"
            )}
          </Button>

          <video
            ref={videoRef}
            className="hidden"
            muted
            playsInline
          />
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full h-screen bg-black overflow-hidden flex flex-col">
      {/* Proctoring HUD - Relocated to avoid covering chat/controls */}
      {/* Proctoring HUD - Full Screen Toggle */}
      <div className="absolute bottom-6 left-6 z-[100] flex flex-col gap-3 pointer-events-none">
        {violations.length > 0 && (
          <div className="bg-red-500/20 backdrop-blur-xl px-5 py-2.5 rounded-2xl border border-red-500/50 text-red-500 text-[11px] font-black uppercase tracking-[0.1em] flex items-center gap-3 shadow-2xl animate-in slide-in-from-left">
            <AlertTriangle className="size-4" />
            {violations.length} Violation{violations.length > 1 ? "s" : ""}
          </div>
        )}
        <div className={`backdrop-blur-xl px-5 py-2.5 rounded-2xl border border-white/10 text-[11px] font-black uppercase tracking-[0.1em] shadow-2xl flex items-center gap-3 animate-in slide-in-from-left ${timeLeft < 300 ? 'text-red-400 bg-red-500/10' : 'text-white/90 bg-black/60'}`}>
          <div className={`size-2 rounded-full ${isFaceDetected ? 'bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.5)]' : 'bg-red-500 animate-pulse shadow-[0_0_8px_rgba(239,68,68,0.5)]'}`} />
          Time Remaining: {formatTime(timeLeft)}
        </div>
        
        <button 
          onClick={async () => {
            try {
              if (!document.fullscreenElement) {
                await document.documentElement.requestFullscreen();
                toast.success("Full-screen mode enabled");
              } else {
                toast.info("You are already in full-screen mode");
              }
            } catch (err) {
              toast.error("Fullscreen request failed");
            }
          }}
          className="pointer-events-auto backdrop-blur-xl px-4 py-2.5 rounded-2xl border border-white/10 bg-black/60 hover:bg-white/5 transition-colors flex items-center gap-3 shadow-2xl group"
        >
          <div className={`size-2 rounded-full ${document.fullscreenElement ? 'bg-green-500' : 'bg-blue-500 animate-pulse'}`} />
          <span className="text-[10px] font-black uppercase tracking-[0.1em] text-white/90">
            {document.fullscreenElement ? "Full Screen Active" : "Go Full Screen"}
          </span>
          <VideoIcon className="size-4 text-white/40 group-hover:text-primary" />
        </button>
      </div>

      <div className="flex-1 relative z-0">
        {children}
      </div>

      {/* Hidden detection video */}
      <video
        ref={videoRef}
        className="opacity-0 pointer-events-none absolute -z-10"
        muted
        playsInline
      />
    </div>
  );
};

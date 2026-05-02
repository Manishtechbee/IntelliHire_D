"use client";

import { useEffect, useState, useRef } from "react";
import { Maximize, AlertTriangle, Play, LoaderIcon, VideoIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
// Types will be handled dynamically or as 'any' to avoid build-time module resolution issues

interface Props {
  children: React.ReactNode;
  durationMinutes?: number;
}

export const ProctoringWrapper = ({ children, durationMinutes = 30 }: Props) => {
  const [isStarted, setIsStarted] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [timeLeft, setTimeLeft] = useState(durationMinutes * 60);
  const [violations, setViolations] = useState<string[]>([]);
  const [isInitializing, setIsInitializing] = useState(false);

  const [isFaceDetected, setIsFaceDetected] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const detectorRef = useRef<any>(null);

  // Initialize MediaPipe Face Detector
  const initializeProctoring = async () => {
    setIsInitializing(true);
    try {
      // 0. Load MediaPipe via dynamic import (More reliable in Next.js than script tags)
      let tasksVision;
      try {
        // @ts-ignore
        tasksVision = await import(/* webpackIgnore: true */ "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.35/vision_bundle.mjs");
      } catch (e) {
        console.warn("Dynamic import failed, falling back to script tag", e);
        if (!(window as any).FilesetResolver || !(window as any).FaceDetector) {
          await new Promise<void>((resolve, reject) => {
            const script = document.createElement("script");
            script.src = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.35/vision_bundle.js";
            script.crossOrigin = "anonymous";
            script.onload = () => resolve();
            script.onerror = (e) => reject(new Error("Failed to load MediaPipe SDK from CDN"));
            document.head.appendChild(script);
          });
        }
        tasksVision = window as any;
      }

      const { FilesetResolver, FaceDetector } = tasksVision;
      if (!FilesetResolver || !FaceDetector) {
        throw new Error("MediaPipe components not found in bundle");
      }

      // 1. Request Camera Permission (Flexible requirements)
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: true
        });
      } catch (mediaErr) {
        console.warn("Failed to get both audio and video, trying video only", mediaErr);
        stream = await navigator.mediaDevices.getUserMedia({ video: true });
      }

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await new Promise((resolve) => {
          if (videoRef.current) {
            videoRef.current.onloadedmetadata = () => {
              videoRef.current?.play().then(resolve);
            };
          }
        });
      }

      // 2. Load MediaPipe Model
      const vision = await FilesetResolver.forVisionTasks(
        "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.35/wasm"
      );

      const faceDetector = await FaceDetector.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: "https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite",
          delegate: "GPU",
        },
        runningMode: "VIDEO",
      });

      detectorRef.current = faceDetector;

      // 3. Request Full Screen (Critical for proctoring)
      try {
        if (!document.fullscreenElement) {
          const docEl = document.documentElement;
          if (docEl.requestFullscreen) {
            await docEl.requestFullscreen();
          } else if ((docEl as any).webkitRequestFullscreen) {
            await (docEl as any).webkitRequestFullscreen();
          } else if ((docEl as any).mozRequestFullScreen) {
            await (docEl as any).mozRequestFullScreen();
          }
        }
      } catch (fsErr) {
        console.warn("Fullscreen request failed", fsErr);
        // We still proceed, but the user will be warned later by the fullscreen listener
      }

      setIsReady(true);
      setIsStarted(true);
      toast.success("Security protocols active. Interview started.");
    } catch (err: any) {
      console.error(err);
      let errorMsg = "Proctoring initialization failed.";
      if (err.name === "NotAllowedError") {
        errorMsg = "Camera/Microphone access was denied. Please enable them in your browser settings.";
      } else if (err.name === "NotFoundError") {
        errorMsg = "No camera found on this device.";
      }
      toast.error(errorMsg, {
        duration: 5000,
        description: "Please check your hardware and permissions before trying again."
      });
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
      if (videoRef.current &&
        videoRef.current.readyState >= 2 &&
        videoRef.current.currentTime !== lastVideoTime) {
        lastVideoTime = videoRef.current.currentTime;
        const detections = detectorRef.current?.detectForVideo(videoRef.current, performance.now());

        if (detections && detections.detections.length === 0) {
          setIsFaceDetected(false);
        } else {
          setIsFaceDetected(true);
        }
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

  // Format Time
  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s < 10 ? "0" : ""}${s}`;
  };

  if (!isStarted) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-[#0A0C10] text-white p-6 overflow-hidden">
        <div className="max-w-md w-full bg-[#11141A] border border-white/10 rounded-3xl p-10 text-center shadow-[0_0_50px_rgba(0,0,0,0.5)] relative overflow-hidden">
          {/* Decorative background element */}
          <div className="absolute -top-24 -right-24 size-48 bg-primary/5 rounded-full blur-3xl" />
          <div className="absolute -bottom-24 -left-24 size-48 bg-red-500/5 rounded-full blur-3xl" />

          <div className="size-20 bg-red-500/10 rounded-2xl flex items-center justify-center mx-auto mb-8 border border-red-500/20 rotate-3 transition-transform hover:rotate-0 duration-500">
            <AlertTriangle className="size-10 text-red-500" />
          </div>

          <h1 className="text-3xl font-black mb-2 tracking-tight text-white">Proctored Session</h1>
          <p className="text-white/40 mb-10 text-[10px] font-bold uppercase tracking-[0.2em]">Security Protocol Required</p>

          <div className="text-left space-y-4 mb-10">
            {[
              { icon: <Maximize className="size-4 text-blue-400" />, text: "Mandatory Full-Screen Mode", desc: "Exiting will flag a violation" },
              { icon: <AlertTriangle className="size-4 text-yellow-400" />, text: "Active Tab Monitoring", desc: "Do not switch windows or tabs" },
              { icon: <VideoIcon className="size-4 text-green-400" />, text: "Continuous Face Detection", desc: "Stay centered in the camera frame" },
            ].map((item, i) => (
              <div key={i} className="flex gap-4 p-4 rounded-2xl bg-white/5 border border-white/5 hover:border-white/10 transition-colors">
                <div className="mt-1">{item.icon}</div>
                <div>
                  <p className="text-sm font-bold text-white/90 leading-none mb-1">{item.text}</p>
                  <p className="text-[11px] text-white/40">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>

          <Button
            onClick={initializeProctoring}
            disabled={isInitializing}
            className="w-full h-14 text-lg font-black bg-primary hover:bg-primary/90 rounded-2xl shadow-xl shadow-primary/20 transition-all active:scale-95 group"
          >
            {isInitializing ? (
              <><LoaderIcon className="mr-2 size-5 animate-spin" /> Initializing...</>
            ) : (
              <><Play className="mr-2 size-5 fill-current group-hover:translate-x-1 transition-transform" /> Enter Secure Interview</>
            )}
          </Button>

          {/* Hidden video element for local stream capture */}
          <video
            ref={videoRef}
            className="opacity-0 pointer-events-none absolute -z-10"
            muted
            playsInline
          />
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full h-screen bg-black overflow-hidden flex flex-col">
      {/* Proctoring HUD */}
      <div className="absolute top-0 left-0 w-full z-[100] flex items-center justify-between p-6 bg-gradient-to-b from-black/90 to-transparent pointer-events-none">
        <div className="flex items-center gap-3 bg-black/60 backdrop-blur-xl px-5 py-2.5 rounded-2xl border border-white/10 shadow-2xl">
          <div className="size-2 rounded-full bg-red-500 animate-pulse shadow-[0_0_10px_rgba(239,68,68,0.8)]" />
          <span className="text-[11px] font-black text-white/90 uppercase tracking-[0.2em]">Proctoring Active</span>
        </div>

        <div className="flex items-center gap-4">
          {violations.length > 0 && (
            <div className="bg-red-500/20 backdrop-blur-xl px-5 py-2.5 rounded-2xl border border-red-500/50 text-red-500 text-[11px] font-black uppercase tracking-[0.1em] flex items-center gap-3 shadow-2xl animate-in zoom-in">
              <AlertTriangle className="size-4" />
              {violations.length} Violation{violations.length > 1 ? "s" : ""}
            </div>
          )}
          <div className={`backdrop-blur-xl px-5 py-2.5 rounded-2xl border border-white/10 text-[11px] font-black uppercase tracking-[0.1em] shadow-2xl ${timeLeft < 300 ? 'text-red-400 bg-red-500/10' : 'text-white/90 bg-black/60'}`}>
            Time Remaining: {formatTime(timeLeft)}
          </div>
        </div>
      </div>

      <div className="flex-1 relative z-0">
        {children}
      </div>

      {/* Candidate Face Monitor Overlay */}
      <div className="absolute bottom-6 right-6 z-[100] group">
        <div className="relative size-40 rounded-3xl overflow-hidden border-2 border-white/10 bg-black shadow-2xl transition-all group-hover:scale-105 group-hover:border-primary/50">
          <video
            ref={videoRef}
            className="w-full h-full object-cover mirror transform -scale-x-100"
            muted
            playsInline
          />
          
          {/* Scanning Line Animation */}
          <div className="absolute top-0 left-0 w-full h-[2px] bg-primary/40 shadow-[0_0_10px_#3b82f6] animate-scan pointer-events-none" />
          <style dangerouslySetInnerHTML={{ __html: `
            @keyframes scan {
              0% { top: 0; }
              100% { top: 100%; }
            }
            .animate-scan {
              animation: scan 3s linear infinite;
            }
          `}} />

          {/* Status Badge */}
          <div className="absolute bottom-2 left-2 right-2 flex justify-center">
            <div className={`px-2 py-0.5 rounded-full text-[8px] font-black uppercase tracking-widest flex items-center gap-1.5 backdrop-blur-md border ${
              isFaceDetected 
                ? "bg-green-500/20 text-green-400 border-green-500/30" 
                : "bg-red-500/20 text-red-400 border-red-500/30 animate-pulse"
            }`}>
              <div className={`size-1 rounded-full ${isFaceDetected ? "bg-green-400" : "bg-red-400"}`} />
              {isFaceDetected ? "Face Detected" : "No Face Found"}
            </div>
          </div>
          
          {/* Viewport Corners */}
          <div className="absolute top-2 left-2 size-2 border-t border-l border-white/40" />
          <div className="absolute top-2 right-2 size-2 border-t border-r border-white/40" />
          <div className="absolute bottom-2 left-2 size-2 border-b border-l border-white/40" />
          <div className="absolute bottom-2 right-2 size-2 border-b border-r border-white/40" />
        </div>
      </div>
    </div>
  );
};

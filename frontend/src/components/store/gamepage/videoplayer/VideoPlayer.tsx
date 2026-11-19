import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import Hls from "hls.js";
import classes from "./VideoPlayer.module.css";

interface VideoPlayerProps {
  isOpen: boolean;
  onClose: () => void;
  videoUrl?: string;
}

export function VideoPlayer({ isOpen, onClose, videoUrl }: VideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };

    if (isOpen) {
      window.addEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "hidden";
    }

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "unset";
    };
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen || !videoUrl || !videoRef.current) return;

    const video = videoRef.current;
    let hls: Hls | null = null;

    const secureUrl = videoUrl.replace(/^http:/, "https:");

    if (secureUrl.includes(".m3u8")) {
      if (Hls.isSupported()) {
        hls = new Hls();
        hls.loadSource(secureUrl);
        hls.attachMedia(video);
        hls.on(Hls.Events.MANIFEST_PARSED, () => {
          video.play().catch(() => {});
        });
      } else if (video.canPlayType("application/vnd.apple.mpegurl")) {
        video.src = secureUrl;
        video.play().catch(() => {});
      }
    } else {
      video.src = secureUrl;
      video.play().catch(() => {});
    }

    return () => {
      if (hls) {
        hls.destroy();
      }
    };
  }, [isOpen, videoUrl]);

  if (!isOpen || !videoUrl) return null;

  return createPortal(
    <div className={classes.overlay} onClick={onClose}>
      <div className={classes.header}>
        <button onClick={onClose} className={classes.closeButton}>
          <span className={classes.closeText}>FECHAR (ESC)</span>
          <span className={classes.closeIcon}>✕</span>
        </button>
      </div>

      <div
        className={classes.videoContainer}
        onClick={(e) => e.stopPropagation()}
      >
        <video ref={videoRef} controls className={classes.videoElement}>
          Seu navegador não suporta a reprodução deste vídeo.
        </video>
      </div>
    </div>,
    document.body,
  );
}

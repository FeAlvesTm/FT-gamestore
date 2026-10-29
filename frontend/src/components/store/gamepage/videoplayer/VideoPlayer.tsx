import { useEffect, useRef } from "react";
import Hls from "hls.js";
import classes from "./VideoPlayer.module.css";

interface VideoPlayerProps {
  isOpen: boolean;
  onClose: () => void;
  videoUrl?: string; // URL hls_h264 (.m3u8) vinda da API da Steam
}

export function VideoPlayer({ isOpen, onClose, videoUrl }: VideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);

  // 1. Gerenciamento do modal (tecla ESC e trava de scroll no fundo)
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

  // 2. Inicialização e ciclo de vida do player HLS (.m3u8)
  useEffect(() => {
    if (!isOpen || !videoUrl || !videoRef.current) return;

    const video = videoRef.current;
    let hls: Hls | null = null;

    // Normalização para HTTPS (evita bloqueio de Mixed Content no navegador)
    const secureUrl = videoUrl.replace(/^http:/, "https:");

    if (secureUrl.includes(".m3u8")) {
      // Chrome, Firefox, Edge: inicializa o hls.js
      if (Hls.isSupported()) {
        hls = new Hls();
        hls.loadSource(secureUrl);
        hls.attachMedia(video);
        hls.on(Hls.Events.MANIFEST_PARSED, () => {
          video.play().catch(() => {});
        });
      }
      // Safari: suporte nativo ao protocolo HLS
      else if (video.canPlayType("application/vnd.apple.mpegurl")) {
        video.src = secureUrl;
        video.play().catch(() => {});
      }
    } else {
      // Fallback para arquivos .mp4 diretos
      video.src = secureUrl;
      video.play().catch(() => {});
    }

    // Limpeza de memória ao fechar o modal ou trocar de vídeo
    return () => {
      if (hls) {
        hls.destroy();
      }
    };
  }, [isOpen, videoUrl]);

  if (!isOpen || !videoUrl) return null;

  return (
    <div className={classes.overlay} onClick={onClose}>
      {/* Barra Superior */}
      <div className={classes.header}>
        <button onClick={onClose} className={classes.closeButton}>
          <span className={classes.closeText}>FECHAR (ESC)</span>
          <span className={classes.closeIcon}>✕</span>
        </button>
      </div>

      {/* Moldura do Vídeo Nativo */}
      <div
        className={classes.videoContainer}
        onClick={(e) => e.stopPropagation()}
      >
        <video ref={videoRef} controls className={classes.videoElement}>
          Seu navegador não suporta a reprodução deste vídeo.
        </video>
      </div>
    </div>
  );
}

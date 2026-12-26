'use client';

import { useEffect, useRef, useState } from 'react';
import { getTheme, type ThemeId } from '@/lib/timer/themes';

export type ThemeBackgroundProps = {
  themeId: ThemeId;
  paused: boolean;
  className?: string;
};

export function ThemeBackground({ themeId, paused, className }: ThemeBackgroundProps) {
  const theme = getTheme(themeId);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const [videoFailed, setVideoFailed] = useState(false);
  const [posterFailed, setPosterFailed] = useState(false);
  const [useFallbackMp4, setUseFallbackMp4] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  const activeVideoSrc =
    theme.webmSrc && !useFallbackMp4 ? theme.webmSrc : theme.videoSrc;
  const hasVideo = Boolean(activeVideoSrc);
  const canRenderVideo = hasVideo && !reducedMotion && !videoFailed;

  useEffect(() => {
    setVideoFailed(false);
    setPosterFailed(false);
    setUseFallbackMp4(false);
  }, [themeId]);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const syncMotion = () => setReducedMotion(mq.matches);
    syncMotion();
    mq.addEventListener('change', syncMotion);
    return () => mq.removeEventListener('change', syncMotion);
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !canRenderVideo) return;

    const syncPlayback = () => {
      if (paused || document.hidden) {
        video.pause();
      } else {
        video.play().catch(() => {});
      }
    };

    video.addEventListener('loadeddata', syncPlayback);
    document.addEventListener('visibilitychange', syncPlayback);
    syncPlayback();

    return () => {
      video.removeEventListener('loadeddata', syncPlayback);
      document.removeEventListener('visibilitychange', syncPlayback);
    };
  }, [paused, canRenderVideo, themeId]);

  const showPoster =
    Boolean(theme.posterSrc) &&
    !posterFailed &&
    (!hasVideo || reducedMotion || videoFailed);
  const showScrim = canRenderVideo || showPoster;

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none fixed inset-0 z-0 overflow-hidden ${
        showScrim ? 'bg-black' : 'bg-background'
      } ${className ?? ''}`}
    >
      {canRenderVideo ? (
        <video
          key={`${themeId}-${activeVideoSrc}`}
          ref={videoRef}
          src={activeVideoSrc}
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
          poster={theme.posterSrc}
          onError={(e) => {
            if (theme.webmSrc && !useFallbackMp4 && theme.videoSrc) {
              setUseFallbackMp4(true);
              return;
            }
            console.error('Theme video error:', activeVideoSrc, e.currentTarget.error);
            setVideoFailed(true);
          }}
          className="h-full w-full object-cover"
        />
      ) : (
        showPoster && (
          <img
            src={theme.posterSrc}
            alt=""
            onError={() => setPosterFailed(true)}
            className="h-full w-full object-cover"
          />
        )
      )}

      {showScrim && <div className="absolute inset-0 bg-black/40" />}
    </div>
  );
}
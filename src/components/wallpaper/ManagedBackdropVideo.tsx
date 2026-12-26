import { type CSSProperties, useEffect, useRef } from 'react';

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

/**
 * Energy-aware background video element that automatically pauses on hidden tabs,
 * respects `prefers-reduced-motion: reduce`, and applies configurable playback rate.
 */
export function ManagedBackdropVideo({
  src,
  className,
  style,
  playbackRate = 1,
}: {
  src: string;
  className: string;
  style?: CSSProperties;
  playbackRate?: number;
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const reducedMotion = prefersReducedMotion();

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const clampedRate = Math.max(0.25, Math.min(2, playbackRate));
    video.playbackRate = clampedRate;
  }, [playbackRate]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !src) return;

    // Explicitly enforce muted DOM property so Chromium autoplay policy never blocks playback.
    video.defaultMuted = true;
    video.muted = true;

    const syncPlayback = () => {
      if (prefersReducedMotion() || document.hidden) {
        video.pause();
      } else {
        void video.play().catch(() => {});
      }
    };

    syncPlayback();
    video.addEventListener('loadeddata', syncPlayback);
    video.addEventListener('canplay', syncPlayback);
    document.addEventListener('visibilitychange', syncPlayback);
    return () => {
      video.removeEventListener('loadeddata', syncPlayback);
      video.removeEventListener('canplay', syncPlayback);
      document.removeEventListener('visibilitychange', syncPlayback);
    };
  }, [src]);

  return (
    <video
      ref={videoRef}
      src={src}
      autoPlay={!reducedMotion}
      loop
      muted
      playsInline
      preload={reducedMotion ? 'metadata' : 'auto'}
      className={className}
      style={style}
    />
  );
}

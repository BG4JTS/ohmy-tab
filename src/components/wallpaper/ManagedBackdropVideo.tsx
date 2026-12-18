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
    if (!video) return;

    const syncPlayback = () => {
      if (prefersReducedMotion() || document.hidden) {
        video.pause();
      } else {
        void video.play().catch(() => {});
      }
    };

    syncPlayback();
    document.addEventListener('visibilitychange', syncPlayback);
    return () => {
      document.removeEventListener('visibilitychange', syncPlayback);
    };
  }, []);

  return (
    <video
      ref={videoRef}
      src={src}
      autoPlay={!reducedMotion}
      loop
      muted
      playsInline
      className={className}
      style={style}
    />
  );
}

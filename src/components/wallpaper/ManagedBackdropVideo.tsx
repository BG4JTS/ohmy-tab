import { type CSSProperties, useEffect, useRef } from 'react';

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

/**
 * Energy-aware background video element that automatically pauses on hidden tabs
 * and respects `prefers-reduced-motion: reduce`.
 */
export function ManagedBackdropVideo({
  src,
  className,
  style,
}: {
  src: string;
  className: string;
  style?: CSSProperties;
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const reducedMotion = prefersReducedMotion();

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

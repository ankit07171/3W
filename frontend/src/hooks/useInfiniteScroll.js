import { useEffect, useRef } from 'react';

export default function useInfiniteScroll(onHit, enabled, watch) {
  const ref = useRef(null);
  const callback = useRef(onHit);
  callback.current = onHit;

  useEffect(() => {
    const el = ref.current;
    if (!enabled || !el) return undefined;
    const observer = new IntersectionObserver(([entry]) => entry.isIntersecting && callback.current(), {
      rootMargin: '400px',
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [enabled, watch]);

  return ref;
}

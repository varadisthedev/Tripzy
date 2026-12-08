import { useEffect, useRef, useState } from "react";

/**
 * Renders its children only once the wrapper is within `rootMargin` of the
 * viewport. Used to keep heavy below-the-fold sections, and the vendor chunks
 * they pull in, out of the initial load.
 */
export default function LazyMount({
  children,
  minHeight = 0,
  rootMargin = "600px 0px",
}) {
  const ref = useRef(null);
  const [mounted, setMounted] = useState(
    () => typeof IntersectionObserver === "undefined"
  );

  useEffect(() => {
    if (mounted) return undefined;
    const el = ref.current;
    if (!el) return undefined;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setMounted(true);
        observer.disconnect();
      },
      { rootMargin }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [mounted, rootMargin]);

  return (
    <div ref={ref} style={mounted ? undefined : { minHeight }}>
      {mounted ? children : null}
    </div>
  );
}

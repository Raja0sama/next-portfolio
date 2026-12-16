import { useEffect, useState } from "react";

// Turns true the first time the element crosses the threshold and stays true.
export function useInView(element: Element | null, threshold: number): boolean {
  const [inView, setInView] = useState(false);

  useEffect(() => {
    if (!element || inView) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) setInView(true);
      },
      { threshold }
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [element, inView, threshold]);

  return inView;
}

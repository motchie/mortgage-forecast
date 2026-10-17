import { useEffect, useId, useRef, useState, type ReactNode } from "react";

export function ScrollableTable({ label, className = "", children }: { label: string; className?: string; children: ReactNode }) {
  const hintId = useId();
  const container = useRef<HTMLDivElement>(null);
  const [isScrollable, setIsScrollable] = useState(false);

  useEffect(() => {
    const measure = () => {
      const element = container.current;
      setIsScrollable(Boolean(element && element.scrollWidth > element.clientWidth + 1));
    };
    measure();
    window.addEventListener("resize", measure);
    const observer = typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(measure);
    if (container.current) {
      observer?.observe(container.current);
      const table = container.current.querySelector("table");
      if (table) observer?.observe(table);
    }
    return () => {
      window.removeEventListener("resize", measure);
      observer?.disconnect();
    };
  }, [children]);

  return <>
    {isScrollable && <p className="scroll-hint" id={hintId}>この表は横方向にスクロールできます。</p>}
    <div
      ref={container}
      className={`table-scroll ${className}`.trim()}
      tabIndex={isScrollable ? 0 : undefined}
      role={isScrollable ? "region" : undefined}
      aria-label={isScrollable ? label : undefined}
      aria-describedby={isScrollable ? hintId : undefined}
    >
      {children}
    </div>
  </>;
}

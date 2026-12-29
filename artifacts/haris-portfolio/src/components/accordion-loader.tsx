import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

const ACCORDION_LOADER_BLOCKS = ["█", "▓", "▒"] as const;

type AccordionLoaderProps = React.ComponentProps<"span"> & {
  blocks?: readonly string[];
  track?: string;
  trackLength?: number;
  fullWidth?: boolean;
};

function AccordionLoader({
  className,
  blocks = ACCORDION_LOADER_BLOCKS,
  track = "░",
  trackLength = 16,
  fullWidth = false,
  style,
  ...props
}: AccordionLoaderProps) {
  const wrapperRef = useRef<HTMLSpanElement | null>(null);
  const measureRef = useRef<HTMLSpanElement | null>(null);
  const [autoCols, setAutoCols] = useState<number>(Math.max(2, Math.floor(trackLength)));
  const [measured, setMeasured] = useState<boolean>(!fullWidth);

  useEffect(() => {
    if (!fullWidth) {
      setMeasured(true);
      return;
    }
    const el = wrapperRef.current;
    const m = measureRef.current;
    if (!el || !m) return;
    const compute = () => {
      const parentW = el.parentElement?.clientWidth ?? el.clientWidth;
      const charW = m.getBoundingClientRect().width / 10;
      if (parentW > 0 && charW > 0) {
        setAutoCols(Math.max(8, Math.floor(parentW / charW)));
        setMeasured(true);
      }
    };
    compute();
    const ro = new ResizeObserver(compute);
    ro.observe(el.parentElement ?? el);
    return () => ro.disconnect();
  }, [fullWidth]);

  const columns = fullWidth ? autoCols : Math.max(2, Math.floor(trackLength));
  const glyphs = ACCORDION_LOADER_BLOCKS.map(
    (_, index) => blocks[index] ?? ACCORDION_LOADER_BLOCKS[index],
  );

  return (
    <>
      <style>{`
        @keyframes loading-ui-accordion-loader {
          0%,
          100% {
            transform: translateX(0);
          }

          50% {
            transform: translateX(var(--loader-x));
          }
        }
      `}</style>
      <span
        ref={wrapperRef}
        role="status"
        className={cn(
          "accordion-loader-mono relative inline-flex h-[1em] items-center overflow-hidden font-mono text-xl leading-none text-current select-none",
          fullWidth ? "w-full justify-start" : "w-[var(--loader-width)]",
          className,
        )}
        style={
          {
            "--loader-width": `${columns}ch`,
            "--loader-x": `${Math.max(1, columns - 1)}ch`,
            ...style,
          } as React.CSSProperties
        }
        {...props}
      >
        {/* Invisible 10-glyph ruler so fullWidth calculates exact monospace column count */}
        <span
          ref={measureRef}
          aria-hidden="true"
          className="pointer-events-none invisible absolute whitespace-nowrap"
        >
          {track.repeat(10)}
        </span>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 whitespace-nowrap overflow-hidden"
        >
          {track.repeat(columns)}
        </span>
        {measured && (
          <span key={`glyph-group-${columns}`} className="pointer-events-none absolute inset-0">
            {glyphs.map((glyph, index) => (
              <span
                key={`${glyph}-${index}`}
                aria-hidden="true"
                className={cn(
                  "pointer-events-none absolute top-0 left-0 flex h-full w-[1ch] items-center justify-center text-center",
                  ["z-30", "z-20", "z-10"][index],
                )}
                style={{
                  animation:
                    "loading-ui-accordion-loader var(--duration, 2.8s) ease-in-out infinite",
                  animationDelay: `calc(var(--delay, 0.04s) * ${index})`,
                  backgroundColor: "var(--mask-color, var(--background))",
                }}
              >
                {glyph}
              </span>
            ))}
          </span>
        )}
        <span className="sr-only">Loading</span>
      </span>
    </>
  );
}

export { AccordionLoader };

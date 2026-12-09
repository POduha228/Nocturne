import { useEffect, useRef } from "react";
import { mountAbyss } from "./abyssScene";

export function AbyssBackground({ animated }: { animated: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    let dispose: (() => void) | undefined;
    let color = "";
    const update = () => {
      const next = getComputedStyle(canvas).color;
      if (color === next) return;
      color = next;
      dispose?.();
      dispose = mountAbyss(canvas, { animated, color });
    };
    const observer = new MutationObserver(update);
    observer.observe(document.documentElement, { attributes: true });
    if (canvas.parentElement) observer.observe(canvas.parentElement, { attributes: true });
    const motionTheme = window.matchMedia("(prefers-color-scheme: dark)");
    motionTheme.addEventListener("change", update);
    update();
    return () => {
      observer.disconnect();
      motionTheme.removeEventListener("change", update);
      dispose?.();
    };
  }, [animated]);
  return <canvas ref={ref} className="chat-pane-art-scene" />;
}

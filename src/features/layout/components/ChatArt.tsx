import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { useChatArtPreference } from "../hooks/useChatArtPreference";
import { readChatArtImage, STORED_CHAT_ART_IMAGE } from "../hooks/chatArtImageStorage";
import { AbyssBackground } from "./AbyssBackground";
import source from "./chat-background.txt?raw";

const rows = source.split(/\r?\n/);
const columns = Math.max(...rows.map((row) => row.length));
const figure = { column: 130, row: 37 };

function artwork(width: number, height: number, customText: string) {
  if (customText) return customText;
  const left = figure.column - Math.floor(width / 2);
  const top = figure.row - Math.floor(height / 2);
  return Array.from({ length: height }, (_, y) => {
    const row = top + y;
    return Array.from({ length: width }, (_, x) => {
      const column = left + x;
      if (row >= 0 && row < rows.length && column >= 0 && column < columns) {
        return rows[row][column] ?? " ";
      }
      // Extend the edge texture with lighter marks so the figure remains the focal point.
      const sampleRow = row < 0 ? -row % 12 : row >= rows.length
        ? rows.length - 1 - ((row - rows.length) % 12) : row;
      const sampleColumn = column < 0 ? -column % 22 : column >= columns
        ? columns - 1 - ((column - columns) % 22) : column;
      const mark = rows[sampleRow][sampleColumn];
      if (!mark || mark === " ") return " ";
      return ".::-"[Math.abs(column * 13 + row * 17) % 4];
    }).join("");
  }).join("\n");
}

export function ChatArt() {
  const { scale, brightness, effect, syncColors, foreground, background, artText: savedText, artImage: savedImage, preset,
    offsetX, offsetY, rotation } = useChatArtPreference();
  const visible = brightness > 0;
  const abyss = preset === "abyss" || preset === "abyss-still";
  const artText = preset === "custom" ? savedText : "";
  const artImage = preset === "custom" ? savedImage : "";
  const activeEffect = preset === "classic" || abyss ? "none" : effect;
  const element = useRef<HTMLDivElement>(null);
  const [frame, setFrame] = useState({ fontSize: 12, text: "" });
  const [storedImageUrl, setStoredImageUrl] = useState("");
  useEffect(() => {
    if (artImage !== STORED_CHAT_ART_IMAGE) return;
    let active = true;
    let url = "";
    let revision = 0;
    const refresh = async () => {
      const current = ++revision;
      try {
        const image = await readChatArtImage();
        if (!active || current !== revision) return;
        if (url) URL.revokeObjectURL(url);
        url = image ? URL.createObjectURL(image) : "";
        setStoredImageUrl(url);
      } catch {
        if (active && current === revision) setStoredImageUrl("");
      }
    };
    void refresh();
    window.addEventListener(STORED_CHAT_ART_IMAGE, refresh);
    return () => {
      active = false;
      if (url) URL.revokeObjectURL(url);
      setStoredImageUrl("");
      window.removeEventListener(STORED_CHAT_ART_IMAGE, refresh);
    };
  }, [artImage]);
  const imageUrl = artImage === STORED_CHAT_ART_IMAGE ? storedImageUrl : artImage;
  const [altered, setAltered] = useState("");

  useEffect(() => {
    setAltered("");
    if (!visible || artImage || !frame.text || (activeEffect !== "matrix" && activeEffect !== "phantom")) return;
    const effect = activeEffect;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const lines = frame.text.split("\n");
    const width = Math.max(...lines.map((line) => line.length));
    const symbols = "01+*#@%";
    let tick = 0;
    const update = () => {
      if (motion.matches || document.hidden) {
        setAltered("");
        return;
      }
      const step = tick++;
      if (effect === "phantom" && step % 8 >= 2) {
        setAltered("");
        return;
      }
      const output = lines.map((line) => [...line]);
      const count = effect === "matrix" ? 9 : 26;
      for (let index = 0; index < count; index++) {
        const x = effect === "matrix" ? (index * 47 + 13) % width : Math.floor(Math.random() * width);
        const y = effect === "matrix" ? (step + index * 19) % (lines.length + 7) : Math.floor(Math.random() * lines.length);
        const trail = effect === "matrix" ? 6 : 1;
        for (let offset = 0; offset < trail; offset++) {
          const row = output[y - offset];
          if (row && x < row.length && (effect === "matrix" || row[x] !== " ")) {
            row[x] = symbols[Math.floor(Math.random() * symbols.length)];
          }
        }
      }
      setAltered(output.map((row) => row.join("")).join("\n"));
    };
    update();
    const timer = window.setInterval(update, effect === "matrix" ? 180 : 420);
    motion.addEventListener("change", update);
    return () => {
      window.clearInterval(timer);
      motion.removeEventListener("change", update);
    };
  }, [artImage, activeEffect, frame.text, visible]);

  useLayoutEffect(() => {
    const node = element.current;
    if (!node || !visible || abyss || artImage) return;
    const context = document.createElement("canvas").getContext("2d");
    const update = () => {
      const { clientWidth: width, clientHeight: height } = node;
      if (!width || !height) return;
      const fontSize = Math.min(12, width / 78, height / 56) * scale / 100;
      if (context) context.font = `${fontSize}px ${getComputedStyle(node).fontFamily}`;
      const characterWidth = context?.measureText("M").width || fontSize * 0.6;
      const columnCount = Math.ceil(width / characterWidth) + 2;
      const rowCount = Math.ceil(height / (fontSize * 1.06)) + 2;
      setFrame({ fontSize, text: artwork(columnCount, rowCount, artText) });
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(node);
    return () => observer.disconnect();
  }, [visible, scale, artText, artImage, abyss]);

  if (!visible && syncColors) return null;
  return (
    <div ref={element} className="chat-pane-art" aria-hidden="true" data-effect={activeEffect} data-art-visible={visible}
      style={{
        "--chat-art-opacity": brightness / 100,
        "--chat-art-foreground": syncColors ? undefined : foreground,
        "--chat-art-x": `${50 + offsetX}%`,
        "--chat-art-y": `${50 + offsetY}%`,
        "--chat-art-rotation": `${rotation}deg`,
        "--chat-art-image-scale": scale / 100,
        backgroundColor: syncColors ? undefined : background,
      } as CSSProperties}>
      {visible && (abyss ? <AbyssBackground animated={preset === "abyss"} /> : artImage
        ? (imageUrl && <img className="chat-pane-art-image" src={imageUrl} alt="" draggable={false} />)
        : <pre style={{ fontSize: frame.fontSize }}>{altered || frame.text}</pre>)}
    </div>
  );
}

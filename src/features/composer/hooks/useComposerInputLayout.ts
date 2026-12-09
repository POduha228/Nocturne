import { useEffect, useState, type RefObject } from "react";

type UseComposerInputLayoutArgs = {
  isExpanded: boolean;
  text: string;
  textareaRef: RefObject<HTMLTextAreaElement | null>;
};

export function useComposerInputLayout({
  isExpanded,
  text,
  textareaRef,
}: UseComposerInputLayoutArgs) {
  const [isPhoneLayout, setIsPhoneLayout] = useState(false);
  const [isPhoneTallInput, setIsPhoneTallInput] = useState(false);
  const [hasMultilineDraft, setHasMultilineDraft] = useState(false);
  const [textareaWidth, setTextareaWidth] = useState(0);

  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(([entry]) => setTextareaWidth(entry.contentRect.width));
    observer.observe(textarea);
    return () => observer.disconnect();
  }, [textareaRef]);

  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) {
      return;
    }
    const appRoot = textarea.closest(".app");
    if (!(appRoot instanceof HTMLElement)) {
      setIsPhoneLayout(false);
      return;
    }

    const syncLayout = () => {
      const nextIsPhoneLayout = appRoot.classList.contains("layout-phone");
      setIsPhoneLayout((prev) => (prev === nextIsPhoneLayout ? prev : nextIsPhoneLayout));
    };

    syncLayout();
    const observer = new MutationObserver((records) => {
      if (records.some((record) => record.attributeName === "class")) {
        syncLayout();
      }
    });
    observer.observe(appRoot, { attributes: true, attributeFilter: ["class"] });
    return () => {
      observer.disconnect();
    };
  }, [textareaRef]);

  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) {
      return;
    }
    const computedStyle = window.getComputedStyle(textarea);
    const collapsedHeight = Number.parseFloat(computedStyle.getPropertyValue("--composer-collapsed-textarea-height"));
    const desktopMinHeight = Number.isFinite(collapsedHeight) ? collapsedHeight : 60;
    const minTextareaHeight = isExpanded ? (isPhoneLayout ? 152 : 180) : isPhoneLayout ? 52 : desktopMinHeight;
    const maxTextareaHeight = isExpanded ? (isPhoneLayout ? 280 : 320) : isPhoneLayout ? 168 : 120;
    const lineHeight = Number.parseFloat(computedStyle.lineHeight) || 20;
    const padding = (Number.parseFloat(computedStyle.paddingTop) || 0) +
      (Number.parseFloat(computedStyle.paddingBottom) || 0);

    // Measure the draft before restoring the editor's minimum height.
    textarea.style.height = "0px";
    textarea.style.minHeight = "0px";
    textarea.style.maxHeight = "0px";
    const draftHeight = textarea.scrollHeight;
    setHasMultilineDraft(Boolean(text) && draftHeight > padding + lineHeight + 1);

    textarea.style.minHeight = `${minTextareaHeight}px`;
    textarea.style.maxHeight = `${maxTextareaHeight}px`;
    const nextHeight = Math.min(Math.max(draftHeight, minTextareaHeight), maxTextareaHeight);
    textarea.style.height = `${nextHeight}px`;
    textarea.style.overflowY = textarea.scrollHeight > maxTextareaHeight ? "auto" : "hidden";

    if (!isPhoneLayout) {
      setIsPhoneTallInput((prev) => (prev ? false : prev));
      return;
    }

    const contentHeight = Math.max(0, nextHeight - padding);
    const estimatedLineCount = contentHeight / lineHeight;
    const nextIsPhoneTallInput = estimatedLineCount > 2.25;
    setIsPhoneTallInput((prev) => (prev === nextIsPhoneTallInput ? prev : nextIsPhoneTallInput));
  }, [isExpanded, isPhoneLayout, text, textareaRef, textareaWidth]);

  return { isPhoneLayout, isPhoneTallInput, hasMultilineDraft };
}

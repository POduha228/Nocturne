import { useEffect, useRef } from "react";
import { Check, ChevronDown, Eye, ShieldCheck, ShieldOff } from "lucide-react";
import { useUiTranslation } from "@/i18n/uiLanguage";
import type { AccessMode } from "../../../types";
import { useMenuController } from "../../app/hooks/useMenuController";
import { MenuTrigger, PopoverMenuItem, PopoverSurface } from "../../design-system/components/popover/PopoverPrimitives";

const accessOptions = [
  { value: "read-only", label: "Read only", icon: Eye },
  { value: "current", label: "On-Request", icon: ShieldCheck },
  { value: "full-access", label: "Full access", icon: ShieldOff },
] as const;

type Props = {
  accessMode: AccessMode;
  disabled: boolean;
  onSelectAccessMode: (mode: AccessMode) => void;
};

export function ComposerAccessMenu({ accessMode, disabled, onSelectAccessMode }: Props) {
  const translate = useUiTranslation();
  const menu = useMenuController();
  const listRef = useRef<HTMLDivElement>(null);
  const selected = accessOptions.find((option) => option.value === accessMode) ?? accessOptions[1];
  const menuLabel = translate("Agent access");
  const selectedLabel = translate(selected.label);

  useEffect(() => {
    if (menu.isOpen) {
      listRef.current?.querySelector<HTMLButtonElement>('[aria-checked="true"]')?.focus();
    }
  }, [menu.isOpen]);

  function closeAndRestoreFocus() {
    menu.close();
    menu.containerRef.current?.querySelector<HTMLButtonElement>(".composer-access-trigger")?.focus();
  }

  return (
    <div className="composer-access-menu" ref={menu.containerRef}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          menu.close();
        }
      }}
    >
      <MenuTrigger
        isOpen={menu.isOpen}
        className="composer-access-trigger"
        disabled={disabled}
        onClick={menu.toggle}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            menu.open();
          }
        }}
        aria-label={`${menuLabel}: ${selectedLabel}`}
      >
        <selected.icon size={14} aria-hidden />
        <span>{selectedLabel}</span>
        <ChevronDown className="composer-access-chevron" size={13} aria-hidden />
      </MenuTrigger>
      {menu.isOpen && (
        <PopoverSurface
          ref={listRef}
          className="composer-access-popover"
          role="menu"
          aria-label={menuLabel}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              event.stopPropagation();
              closeAndRestoreFocus();
              return;
            }
            if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) {
              return;
            }
            event.preventDefault();
            const options = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="menuitemradio"]'));
            const index = options.findIndex((option) => option === document.activeElement);
            const lastIndex = options.length - 1;
            if (event.key === "Home") options[0]?.focus();
            else if (event.key === "End") options[lastIndex]?.focus();
            else {
              const step = event.key === "ArrowDown" ? 1 : -1;
              options[(index + step + options.length) % options.length]?.focus();
            }
          }}
        >
          {accessOptions.map(({ value, label, icon: Icon }) => (
            <PopoverMenuItem
              key={value}
              role="menuitemradio"
              aria-checked={accessMode === value}
              active={accessMode === value}
              tabIndex={-1}
              icon={<Icon />}
              disabled={disabled}
              onClick={() => {
                closeAndRestoreFocus();
                onSelectAccessMode(value);
              }}
            >
              <span>{translate(label)}</span>
              {accessMode === value && <Check size={14} aria-hidden />}
            </PopoverMenuItem>
          ))}
        </PopoverSurface>
      )}
    </div>
  );
}

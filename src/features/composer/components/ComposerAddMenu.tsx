import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Blocks, ChevronRight, FolderOpen, ImagePlus, Lightbulb, Paperclip, Plus, Puzzle } from "lucide-react";
import { useUiTranslation } from "@/i18n/uiLanguage";
import type { AppOption } from "../../../types";
import { useMenuController } from "../../app/hooks/useMenuController";
import { MenuTrigger, PopoverMenuItem, PopoverSurface } from "../../design-system/components/popover/PopoverPrimitives";

type Props = {
  disabled: boolean;
  onPickPaths?: (directory: boolean) => void;
  onPickImages?: () => void;
  onPlan?: () => void;
  planEnabled?: boolean;
  skills: { name: string; description?: string }[];
  onSelectSkill: (name: string) => void;
  apps?: AppOption[];
  onSelectApp?: (app: AppOption) => void;
};

type MenuPage = "main" | "attachments" | "skills";

export function ComposerAddMenu({
  disabled,
  onPickPaths,
  onPickImages,
  onPlan,
  planEnabled = false,
  skills,
  onSelectSkill,
  apps = [],
  onSelectApp,
}: Props) {
  const translate = useUiTranslation();
  const menu = useMenuController();
  const popupRef = useRef<HTMLDivElement>(null);
  const [page, setPage] = useState<MenuPage>("main");
  const [query, setQuery] = useState("");
  const label = translate("Add to message");
  const attachmentsLabel = translate(onPickPaths ? "Files and folders" : "Add image");
  const matchingSkills = page === "skills"
    ? skills.filter(({ name }) => name.toLowerCase().includes(query.trim().toLowerCase()))
    : [];

  useEffect(() => {
    if (menu.isOpen) {
      popupRef.current?.querySelector<HTMLElement>(page === "skills" ? "input" : "button")?.focus();
    }
  }, [menu.isOpen, page]);

  function choose(action: () => void) {
    menu.close();
    action();
  }

  return (
    <div className="composer-add-menu" ref={menu.containerRef}>
      <MenuTrigger
        isOpen={menu.isOpen}
        popupRole="dialog"
        className="composer-attach"
        disabled={disabled}
        onClick={() => {
          setPage("main");
          setQuery("");
          menu.toggle();
        }}
        aria-label={label}
        title={label}
      >
        <Plus size={16} aria-hidden />
      </MenuTrigger>
      {menu.isOpen && (
        <PopoverSurface
          key={page}
          ref={popupRef}
          className="composer-add-popover"
          role="dialog"
          aria-label={label}
          onKeyDown={(event) => {
            if (event.key === "Escape" && page !== "main") {
              event.stopPropagation();
              setPage("main");
            }
          }}
        >
          {page !== "main" && (
            <PopoverMenuItem
              icon={<ArrowLeft />}
              onClick={() => setPage("main")}
            >
              {translate("Back")}
            </PopoverMenuItem>
          )}
          {page === "main" && (
            <>
              <div className="composer-add-heading">{translate("Add")}</div>
              {(onPickPaths || onPickImages) && (
                <PopoverMenuItem
                  icon={<Paperclip />}
                  onClick={() => {
                    if (onPickPaths) {
                      setPage("attachments");
                    } else if (onPickImages) {
                      choose(onPickImages);
                    }
                  }}
                >
                  {attachmentsLabel}
                  {onPickPaths && <ChevronRight className="composer-add-chevron" size={14} aria-hidden />}
                </PopoverMenuItem>
              )}
              {onPlan && (
                <PopoverMenuItem icon={<Lightbulb />} aria-pressed={planEnabled} onClick={() => choose(onPlan)}>
                  <span className="composer-add-name">{translate("Plan mode")}</span>
                  <span className="composer-add-description">
                    {translate(planEnabled ? "Planning mode is on" : "Plan the steps before making changes")}
                  </span>
                </PopoverMenuItem>
              )}
              {skills.length > 0 && (
                <PopoverMenuItem icon={<Puzzle />} onClick={() => setPage("skills")}>
                  {translate("Skills")}
                  <ChevronRight className="composer-add-chevron" size={14} aria-hidden />
                </PopoverMenuItem>
              )}
              {onSelectApp && apps.length > 0 && (
                <>
                  <div className="composer-add-heading">{translate("Apps")}</div>
                  {apps.map((app) => (
                    <PopoverMenuItem
                      key={app.id}
                      icon={<Blocks className="composer-add-app-icon" />}
                      title={app.description}
                      onClick={() => choose(() => onSelectApp(app))}
                    >
                      <span className="composer-add-name">{app.name}</span>
                      {app.description && <span className="composer-add-description">{app.description}</span>}
                    </PopoverMenuItem>
                  ))}
                </>
              )}
            </>
          )}
          {page === "attachments" && onPickPaths && (
            <>
              <div className="composer-add-heading">{attachmentsLabel}</div>
              <PopoverMenuItem icon={<Paperclip />} onClick={() => choose(() => onPickPaths(false))}>
                {translate("Add files")}
              </PopoverMenuItem>
              <PopoverMenuItem icon={<FolderOpen />} onClick={() => choose(() => onPickPaths(true))}>
                {translate("Add folders")}
              </PopoverMenuItem>
              {onPickImages && (
                <PopoverMenuItem icon={<ImagePlus />} onClick={() => choose(onPickImages)}>
                  {translate("Add image")}
                </PopoverMenuItem>
              )}
            </>
          )}
          {page === "skills" && (
            <>
              <input
                type="search"
                className="composer-add-search"
                aria-label={translate("Search skills")}
                placeholder={translate("Search skills")}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
              {matchingSkills.length === 0 && (
                <div className="composer-add-heading">{translate("No matching skills")}</div>
              )}
              {matchingSkills.map(({ name, description }) => (
                <PopoverMenuItem key={name} icon={<Puzzle />} title={description} onClick={() => choose(() => onSelectSkill(name))}>
                  <span className="composer-add-name">{name}</span>
                  {description && <span className="composer-add-description">{description}</span>}
                </PopoverMenuItem>
              ))}
            </>
          )}
        </PopoverSurface>
      )}
    </div>
  );
}

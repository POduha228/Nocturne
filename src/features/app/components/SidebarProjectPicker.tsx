import { createPortal } from "react-dom";
import type { Ref } from "react";
import Folder from "lucide-react/dist/esm/icons/folder";
import type { WorkspaceInfo } from "../../../types";
import {
  PopoverMenuItem,
  PopoverSurface,
} from "../../design-system/components/popover/PopoverPrimitives";
import type { SidebarOverlayMenuAnchor } from "./sidebarTypes";

type SidebarProjectPickerProps = {
  anchor: SidebarOverlayMenuAnchor | null;
  menuRef: Ref<HTMLDivElement>;
  projects: WorkspaceInfo[];
  onSelect: (workspace: WorkspaceInfo) => void;
};

export function SidebarProjectPicker({ anchor, menuRef, projects, onSelect }: SidebarProjectPickerProps) {
  if (!anchor) {
    return null;
  }
  return createPortal(
    <PopoverSurface
      className="workspace-add-menu all-threads-add-menu desktop-project-picker"
      ref={menuRef}
      style={{ top: anchor.top, left: anchor.left, width: anchor.width }}
    >
      {projects.map((workspace) => (
        <PopoverMenuItem
          key={workspace.id}
          className="workspace-add-option"
          onClick={() => onSelect(workspace)}
          icon={<Folder aria-hidden />}
        >
          {workspace.name}
        </PopoverMenuItem>
      ))}
    </PopoverSurface>,
    document.body,
  );
}

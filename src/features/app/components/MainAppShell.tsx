import { lazy, Suspense, type CSSProperties, type ComponentProps, type RefObject } from "react";
import { AppLayout } from "@app/components/AppLayout";
import { DesktopWindowMenu } from "@app/components/DesktopWindowMenu";
import { AppModals } from "@app/components/AppModals";
import type { AppModalsProps } from "@app/components/AppModals";
import {
  TitlebarExpandControls,
} from "@/features/layout/components/SidebarToggleControls";
import { WindowCaptionControls } from "@/features/layout/components/WindowCaptionControls";
import { MobileServerSetupWizard } from "@/features/mobile/components/MobileServerSetupWizard";
import { useUiTranslation } from "@/i18n/uiLanguage";
import { useStartupScreen } from "@app/bootstrap/useStartupScreen";

const GitHubPanelData = lazy(() =>
  import("@/features/git/components/GitHubPanelData").then((module) => ({
    default: module.GitHubPanelData,
  })),
);

type MainAppShellProps = {
  appClassName: string;
  isResizing: boolean;
  appStyle: CSSProperties;
  appRef: RefObject<HTMLDivElement | null>;
  sidebarToggleProps: ComponentProps<typeof TitlebarExpandControls>;
  shouldLoadGitHubPanelData: boolean;
  gitHubPanelDataProps: {
    activeWorkspace: ComponentProps<typeof GitHubPanelData>["activeWorkspace"];
    gitPanelMode: ComponentProps<typeof GitHubPanelData>["gitPanelMode"];
    shouldLoadDiffs: ComponentProps<typeof GitHubPanelData>["shouldLoadDiffs"];
    diffSource: ComponentProps<typeof GitHubPanelData>["diffSource"];
    selectedPullRequestNumber: ComponentProps<typeof GitHubPanelData>["selectedPullRequestNumber"];
    onIssuesChange: ComponentProps<typeof GitHubPanelData>["onIssuesChange"];
    onPullRequestsChange: ComponentProps<typeof GitHubPanelData>["onPullRequestsChange"];
    onPullRequestDiffsChange: ComponentProps<typeof GitHubPanelData>["onPullRequestDiffsChange"];
    onPullRequestCommentsChange: ComponentProps<typeof GitHubPanelData>["onPullRequestCommentsChange"];
  };
  appLayoutProps: ComponentProps<typeof AppLayout>;
  appModalsProps: AppModalsProps;
  showMobileSetupWizard: boolean;
  mobileSetupWizardProps: ComponentProps<typeof MobileServerSetupWizard>;
  startupPending?: boolean;
  windowMenuActions?: Omit<ComponentProps<typeof DesktopWindowMenu>, "sidebar">;
};

export function MainAppShell({
  appClassName,
  isResizing,
  appStyle,
  appRef,
  sidebarToggleProps,
  shouldLoadGitHubPanelData,
  gitHubPanelDataProps,
  appLayoutProps,
  appModalsProps,
  showMobileSetupWizard,
  mobileSetupWizardProps,
  startupPending = false,
  windowMenuActions,
}: MainAppShellProps) {
  const translate = useUiTranslation();
  const startup = useStartupScreen(startupPending);
  const showWindowMenu = appClassName.split(" ").includes("is-windows") &&
    !sidebarToggleProps.isCompact && windowMenuActions;
  return (
    <div className={`${appClassName}${isResizing ? " is-resizing" : ""}${startup.revealing ? " is-startup-revealing" : ""}`} style={appStyle} ref={appRef}>
      <div className="drag-strip" id="titlebar" />
      <WindowCaptionControls />
      {!startup.loading && (
        <>
          {showWindowMenu
            ? <DesktopWindowMenu {...showWindowMenu} sidebar={sidebarToggleProps} />
            : <TitlebarExpandControls {...sidebarToggleProps} />}
          {shouldLoadGitHubPanelData && (
            <Suspense fallback={null}>
              <GitHubPanelData {...gitHubPanelDataProps} />
            </Suspense>
          )}
          <AppLayout {...appLayoutProps} />
          <AppModals {...appModalsProps} />
          {showMobileSetupWizard && <MobileServerSetupWizard {...mobileSetupWizardProps} />}
        </>
      )}
      {(startup.loading || startup.revealing) && (
        <div
          className={`startup-screen${startup.revealing ? " is-revealing" : ""}`}
          role={startup.loading ? "status" : undefined}
          aria-hidden={startup.revealing || undefined}
          onAnimationEnd={(event) => {
            if (startup.revealing && event.target === event.currentTarget) startup.finishReveal();
          }}
        >
          <div className="startup-brand">
            <span className="startup-spinner" aria-hidden="true" />
            <strong>Nocturne</strong>
            <span>{translate("Preparing projects and recent messages…")}</span>
          </div>
        </div>
      )}
    </div>
  );
}

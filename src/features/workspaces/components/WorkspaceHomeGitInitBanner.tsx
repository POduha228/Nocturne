import { useUiTranslation } from "@/i18n/uiLanguage";
type WorkspaceHomeGitInitBannerProps = {
  isLoading: boolean;
  onInitGitRepo: () => void | Promise<void>;
};

export function WorkspaceHomeGitInitBanner({
  isLoading,
  onInitGitRepo,
}: WorkspaceHomeGitInitBannerProps) {
  const translateUi = useUiTranslation();
  return (
    <div className="workspace-home-git-banner" role="region" aria-label={translateUi("Git setup")}>
      <div className="workspace-home-git-banner-title">
        {translateUi("Git is not initialized for this project.")}
      </div>
      <div className="workspace-home-git-banner-actions">
        <button
          type="button"
          className="primary"
          onClick={() => void onInitGitRepo()}
          disabled={isLoading}
        >
          {isLoading ? "Initializing..." : translateUi("Initialize Git")}
        </button>
      </div>
    </div>
  );
}


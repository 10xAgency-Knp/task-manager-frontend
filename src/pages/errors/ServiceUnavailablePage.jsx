/**
 * 503 Service Unavailable / Maintenance Page Component
 *
 * Split Dual Cogs Maintenance View for 10X TASK MANAGER.
 */
import { usePageHeader } from "../../hooks/useHead.js";
import { navigateToView } from "../../routes/navigation.js";

export function ServiceUnavailablePage({ isStandalone = false }) {
  usePageHeader("Service Temporarily Unavailable", "503 • MAINTENANCE");

  const handleReturnToApp = () => {
    if (isStandalone) {
      window.location.href = "/";
    } else {
      navigateToView("dashboard");
    }
  };

  const handleGoBack = () => {
    if (window.history.length > 1) {
      window.history.back();
    } else {
      handleReturnToApp();
    }
  };

  return (
    <div className="maint-backdrop">
      <div className="maint-card">
        <div className="maint-stage" aria-hidden="true">
          <div className="maint-cogs">
            <span className="material-symbols-outlined maint-cog-lg">settings</span>
            <span className="material-symbols-outlined maint-cog-sm">settings</span>
          </div>
        </div>

        <div className="maint-content">
          <div className="maint-badges">
            <span className="maint-brand-badge">10X TASK MANAGER</span>
            <span className="maint-status-badge">
              <span className="material-symbols-outlined" style={{ fontSize: 15 }}>wifi_off</span>
              503 &bull; MAINTENANCE
            </span>
          </div>

          <h1 className="maint-heading">Service Temporarily Unavailable</h1>
          <p className="maint-sub">Service Unavailable</p>

          <div className="maint-actions">
            <button type="button" className="maint-btn-primary" onClick={handleReturnToApp}>
              <span className="material-symbols-outlined" style={{ fontSize: 18 }}>home</span>
              Return to App
            </button>
            <button type="button" className="maint-btn-secondary" onClick={handleGoBack}>
              <span className="material-symbols-outlined" style={{ fontSize: 18 }}>arrow_back</span>
              Go Back
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

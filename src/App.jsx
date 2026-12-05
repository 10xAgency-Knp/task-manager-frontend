/**
 * Application Root Component
 *
 * Directs between authentication screens (Login, Forgot Password, Reset Password, Force Password Change)
 * and the authenticated CRM Workspace Shell Layout. Renders global overlays (modals and toasts).
 */
import { useEffect } from "react";
import { Outlet, useLocation, useMatches } from "react-router-dom";
import { useAppStore } from "./store/appStore.js";
import { boot, Login, Forgot, Reset, ForceChange } from "./pages/Auth.jsx";
import { Overlays } from "./layouts/Shell.jsx";
import { initNotificationAudioUnlock } from "./services/notificationSound.js";

const AUTHENTICATION_SCREENS = {
  login: Login,
  forgot: Forgot,
  reset: Reset,
  force: ForceChange
};

export default function App() {
  const store = useAppStore();

  useEffect(() => {
    boot();
    initNotificationAudioUnlock();
  }, []);

  const location = useLocation();
  const viewParam = location.pathname.slice(1).split("/")[0];
  const knownPrefixes = [
    "dashboard", "mytasks", "byme", "alltasks", "teamtasks", "board", "calendar",
    "projects", "deals", "reports", "members", "notifications", "settings",
    "permissions", "audit", "pwresets", "recycle",
    "task", "project", "user", "people", "login", "admin", ""
  ];
  const isUnknownPath = Boolean(viewParam && !knownPrefixes.includes(viewParam));

  const isDirectErrorPath = [
    "/404", "/not-found",
    "/403", "/access-denied", "/forbidden",
    "/500", "/server-error",
    "/503", "/offline", "/service-unavailable"
  ].includes(location.pathname) || isUnknownPath;

  let activeScreenElement;

  if (store.currentScreen === "maintenance") {
    activeScreenElement = (
      <div className="loader">
        <div className="brand-pill">10X Agency CRM</div>
        <div style={{ maxWidth: 420, textAlign: "center", padding: "24px 20px" }}>
          <h2 style={{ margin: "0 0 8px", fontSize: 20 }}>System Under Maintenance</h2>
          <p className="muted" style={{ margin: "0 0 18px", fontSize: 13.5 }}>
            The server is currently down for maintenance. Please try again shortly.
          </p>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => window.location.reload()}
          >
            Retry
          </button>
        </div>
      </div>
    );
  } else if (store.currentScreen === "boot") {
    activeScreenElement = (
      <div className="loader">
        <div className="brand-pill">10X Agency CRM</div>
        <div className="card-stack">
          <div className="stack-item"><span className="stack-dot" /><span className="stack-line" /></div>
          <div className="stack-item"><span className="stack-dot" /><span className="stack-line" /></div>
          <div className="stack-item"><span className="stack-dot" /><span className="stack-line" /></div>
        </div>
        <div className="loader-text">Syncing your workspace...</div>
      </div>
    );
  } else if (store.currentScreen === "app" && store.currentUser) {
    activeScreenElement = <Outlet />;
  } else if (isDirectErrorPath) {
    activeScreenElement = <Outlet />;
  } else if (AUTHENTICATION_SCREENS[store.currentScreen]) {
    const ScreenComponent = AUTHENTICATION_SCREENS[store.currentScreen];
    activeScreenElement = <ScreenComponent />;
  } else {
    activeScreenElement = (
      <div className="loader">
        <div className="brand-pill">10X Agency CRM</div>
        <div className="card-stack">
          <div className="stack-item"><span className="stack-dot" /><span className="stack-line" /></div>
          <div className="stack-item"><span className="stack-dot" /><span className="stack-line" /></div>
          <div className="stack-item"><span className="stack-dot" /><span className="stack-line" /></div>
        </div>
        <div className="loader-text">Syncing your workspace...</div>
      </div>
    );
  }

  const isBooting = store.currentScreen === "boot" || (!store.currentScreen && !store.currentUser);

  return (
    <>
      {isBooting && <div className="top-progress-bar" />}
      {activeScreenElement}
      <Overlays />
    </>
  );
}

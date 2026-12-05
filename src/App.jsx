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
      <div
        style={{
          minHeight: "100vh",
          background: "#f8fafc",
          display: "grid",
          placeItems: "center",
          padding: 24,
          color: "#0f172a"
        }}
      >
        <style>{`
          @keyframes maintSpinCW { to { transform: rotate(360deg); } }
          @keyframes maintSpinCCW { to { transform: rotate(-360deg); } }
        `}</style>
        <div
          style={{
            width: "100%",
            maxWidth: 440,
            background: "#ffffff",
            border: "1px solid #e2e8f0",
            borderRadius: 16,
            padding: "36px 28px",
            textAlign: "center",
            boxShadow: "0 8px 24px rgba(15, 23, 42, 0.06)"
          }}
        >
          <div
            aria-hidden="true"
            style={{
              width: 110,
              height: 92,
              margin: "0 auto 18px",
              borderRadius: 16,
              background: "#eff6ff",
              border: "1px solid #dbeafe",
              position: "relative"
            }}
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="#072863"
              strokeWidth="1.8"
              style={{
                position: "absolute",
                left: 10,
                top: 8,
                width: 56,
                height: 56,
                animation: "maintSpinCW 7s linear infinite"
              }}
            >
              <circle cx="12" cy="12" r="3" />
              <path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9c.26.6.77 1.02 1.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z" />
            </svg>
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="#2563eb"
              strokeWidth="1.8"
              style={{
                position: "absolute",
                right: 12,
                bottom: 8,
                width: 38,
                height: 38,
                animation: "maintSpinCCW 5s linear infinite"
              }}
            >
              <circle cx="12" cy="12" r="3" />
              <path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9c.26.6.77 1.02 1.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z" />
            </svg>
          </div>
          <div style={{ marginBottom: 12 }}>
            <span
              style={{
                fontSize: 11,
                fontWeight: 800,
                color: "#072863",
                background: "#eff6ff",
                padding: "4px 10px",
                borderRadius: 999
              }}
            >
              10X TASK MANAGER &bull; 503
            </span>
          </div>
          <h1 style={{ margin: "0 0 8px", fontSize: 22, fontWeight: 800, color: "#0f172a" }}>
            Service Temporarily Unavailable
          </h1>
          <p style={{ margin: "0 0 22px", fontSize: 14, color: "#64748b" }}>
            We&apos;re performing scheduled maintenance. Please refresh in a moment.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            style={{
              background: "#072863",
              color: "#ffffff",
              border: "none",
              borderRadius: 10,
              padding: "10px 22px",
              fontSize: 13.5,
              fontWeight: 600,
              cursor: "pointer"
            }}
          >
            Refresh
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

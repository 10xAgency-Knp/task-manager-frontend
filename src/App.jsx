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
          background: "linear-gradient(135deg, #052259 0%, #0b3b8c 58%, #175c6e 100%)",
          display: "grid",
          placeItems: "center",
          padding: 24,
          color: "#0f172a"
        }}
      >
        <style>{`
          @keyframes maintSpinCW { to { transform: rotate(360deg); } }
          @keyframes maintSpinCCW { to { transform: rotate(-360deg); } }
          .maint-card-react {
            width: 100%; max-width: 820px; background: #ffffff; border-radius: 20px;
            box-shadow: 0 24px 60px rgba(5, 34, 89, 0.35); padding: 28px;
            display: grid; grid-template-columns: 280px 1fr; gap: 28px; align-items: center;
          }
          @media (max-width: 720px) {
            .maint-card-react { grid-template-columns: 1fr; padding: 20px; gap: 20px; }
          }
        `}</style>
        <div className="maint-card-react">
          <div
            aria-hidden="true"
            style={{
              background: "#eff6ff",
              border: "1px solid #dbeafe",
              borderRadius: 16,
              height: 230,
              display: "grid",
              placeItems: "center"
            }}
          >
            <div style={{ position: "relative", width: 130, height: 110 }}>
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="#072863"
                strokeWidth="1.8"
                style={{
                  position: "absolute",
                  left: 6,
                  top: 8,
                  width: 74,
                  height: 74,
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
                  right: 8,
                  bottom: 6,
                  width: 50,
                  height: 50,
                  animation: "maintSpinCCW 5s linear infinite"
                }}
              >
                <circle cx="12" cy="12" r="3" />
                <path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9c.26.6.77 1.02 1.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z" />
              </svg>
            </div>
          </div>
          <div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 14 }}>
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 800,
                  letterSpacing: "0.06em",
                  color: "#072863",
                  background: "#eff6ff",
                  border: "1px solid #dbeafe",
                  padding: "5px 10px",
                  borderRadius: 999
                }}
              >
                10X TASK MANAGER
              </span>
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 5,
                  fontSize: 11,
                  fontWeight: 700,
                  color: "#b45309",
                  background: "#fef3c7",
                  border: "1px solid #fde68a",
                  padding: "5px 10px",
                  borderRadius: 999
                }}
              >
                503 &bull; MAINTENANCE
              </span>
            </div>
            <h1 style={{ margin: "0 0 8px", fontSize: 24, fontWeight: 800, color: "#0f172a", lineHeight: 1.25 }}>
              Service Temporarily Unavailable
            </h1>
            <p style={{ margin: "0 0 22px", fontSize: 14.5, color: "#64748b" }}>
              Service Unavailable
            </p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
              <button
                type="button"
                onClick={() => window.location.reload()}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 7,
                  background: "#072863",
                  color: "#ffffff",
                  border: "none",
                  borderRadius: 10,
                  padding: "10px 18px",
                  fontSize: 13.5,
                  fontWeight: 600,
                  cursor: "pointer"
                }}
              >
                Refresh
              </button>
            </div>
          </div>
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

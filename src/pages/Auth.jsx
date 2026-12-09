/**
 * Authentication & Session Management
 *
 * Handles:
 * 1. Application bootstrapping (`boot`) and session restoration
 * 2. Entering the CRM workspace (`enterWorkspace`) & background polling activation
 * 3. User sign out (`signOut`, `promptSignOutConfirmation`)
 * 4. User login screen (`Login`)
 * 5. Forgot password request form (`Forgot`)
 * 6. Token-based password reset screen (`Reset`)
 * 7. Mandatory first-time password change screen (`ForceChange`)
 */

import {useEffect, useRef, useState} from "react";
import {appStore, setStoreState, showErrorToast, showToast} from "../store/appStore.js";
import {API, CONFIG, sessionClear, sessionSet} from "../services/api.js";
import {httpClient} from "../services/httpApi.js";
import {Icon} from "../components/Icon.jsx";
import {formatMMSS, validatePasswordStrength} from "../utils/helpers.js";
import {applyLoad, startPoll, stopPoll} from "../services/sync.js";
import {PUSH} from "../services/push.js";
import {closeModal, confirmBox} from "../components/Modal.jsx";
import {getFirstAllowedView, isViewAllowed, navigate, navigateToView, VIEWS} from "../routes/navigation.js";

// ============================================================================
// STARTUP & SESSION LIFECYCLE
// ============================================================================

/**
 * Boots the application on first page load:
 * - Checks for password reset tokens in URL query params.
 * - Restores existing session if available.
 * - Determines whether to show the login screen, force-change screen, or CRM shell.
 */
export async function boot() {
    document.title = CONFIG.APP_NAME;

    // Check if user followed a password reset link (?reset=TOKEN)
    const resetTokenFromUrl = new URLSearchParams(location.search).get("reset");
    if (resetTokenFromUrl) {
        // Strip the one-time token from address bar and history to prevent credential leaks
        history.replaceState(null, "", location.pathname);
        return setStoreState({
            screen: "reset",
            resetToken: resetTokenFromUrl
        });
    }

    try {
        const sessionResponse = await API.call("session", {}, {quietAuth: true});
        if (appStore.currentScreen === "maintenance") return;
        if (!sessionResponse.authed) {
            await httpClient.get("/auth/me", {quietAuth: true}).catch(() => {
            });
            if (appStore.currentScreen === "maintenance") return;
            return setStoreState({screen: "login"});
        }

        sessionSet();
        appStore.currentUser = sessionResponse.user;

        // Check if user must immediately change a temporary password
        if (Number(sessionResponse.mustChange) === 1) {
            return setStoreState({screen: "force"});
        }

        await enterApp();
    } catch (err) {
        if (!err.silent) {
            setStoreState({
                screen: "login",
                authMsg: err.message,
                authGood: false
            });
        }
    }
}

/**
 * Loads the latest database snapshot, syncs state, and opens the main application workspace.
 */
async function enterApp() {
    const loadResponse = await API.load();
    applyLoad(loadResponse.data);

    if (Number(appStore.database.me && appStore.database.me.mustChange) === 1) {
        return setStoreState({screen: "force"});
    }

    // Never restore another person's draft modal if switching users
    if (
        appStore.activeModal &&
        appStore.activeModal.owner !== undefined &&
        appStore.activeModal.owner !== (appStore.currentUser && appStore.currentUser.id)
    ) {
        appStore.activeModal = null;
    }

    const currentPath = typeof window !== "undefined" ? window.location.pathname : "";
    const isAtRootOrLogin = !currentPath || currentPath === "/" || currentPath === "/login";

    if (isAtRootOrLogin) {
        const targetView = getFirstAllowedView();
        setStoreState({
            currentView: targetView,
            currentScreen: "app",
            screen: "app",
            authMsg: "",
            head: null
        });
        navigateToView(targetView, null, {replace: true});
    } else {
        const candidateView = currentPath.replace(/^\/+/, "").split("/")[0];
        const initialView =
            VIEWS[candidateView] && isViewAllowed(candidateView)
                ? candidateView
                : appStore.currentView;

        setStoreState({
            currentView: initialView,
            currentScreen: "app",
            screen: "app",
            authMsg: "",
            head: null
        });
    }

    startPoll();
}

/**
 * Signs out the current user, terminates push subscriptions, and clears state.
 */
export async function signOut() {
    stopPoll();
    try {
        await API.logout(PUSH.endpoint);
    } catch (err) {
        // Already signed out or connection dropped; proceed with local sign out
    }

    PUSH.active = false;
    PUSH.endpoint = "";
    sessionClear();

    setStoreState({
        currentUser: null,
        focusedItem: null,
        reports: null,
        currentView: "dashboard",
        currentScreen: "login",
        screen: "login",
        authMsg: "",
        activeModal: null,
        modalStack: []
    });

    navigate("/login", {replace: true});
}

/**
 * Prompts confirmation dialog before signing out.
 */
export function askSignOut() {
    confirmBox(
        "Sign out?",
        <p>You will be signed out of {CONFIG.APP_NAME} on this device.</p>,
        "Sign out",
        async () => {
            closeModal(true);
            await signOut();
        },
        {kind: "primary"}
    );
}

// ============================================================================
// AUTHENTICATION UI WRAPPERS & PRIMITIVES
// ============================================================================

/**
 * Centered auth card container with brand logo.
 */
function AuthShell({children}) {
    return (
        <div className="login-wrap">
            <div className="login-card">
                <div className="login-logo-plate">
                    <img className="login-logo" src={CONFIG.LOGO} alt={CONFIG.ORG}/>
                </div>
                {children}
            </div>
        </div>
    );
}

/**
 * Inline alert box for error or success notifications in auth screens.
 */
function AlertBox({msg, good}) {
    useEffect(() => {
        if (!msg || good) return;
        if (typeof showErrorToast === "function") {
            showErrorToast(msg);
        }
        if (appStore.authMsg === msg) {
            setStoreState({authMsg: ""});
        }
    }, [msg, good]);

    if (!msg || !good) return null;
    return (
        <div className="alert-box good">
            <Icon name="check"/>
            <span>{msg}</span>
        </div>
    );
}

/**
 * Full-width action button with loading spinner state and clean disabled lockout styling.
 */
function FullWidthButton({
                             id,
                             iconName,
                             label,
                             isBusy,
                             busyLabel,
                             disabled,
                             isLocked,
                             lockoutSeconds = 0,
                             totalLockoutSeconds = 300,
                             onClick
                         }) {
    const isDisabled = disabled !== undefined ? disabled : isBusy;
    const percentElapsed = isLocked && lockoutSeconds > 0
        ? Math.max(0, Math.min(100, ((totalLockoutSeconds - lockoutSeconds) / totalLockoutSeconds) * 100))
        : 0;

    return (
        <button
            className={`btn btn-block ${isLocked ? "btn-locked" : "btn-primary"}`}
            id={id}
            type="button"
            disabled={isDisabled}
            aria-disabled={isDisabled}
            onClick={isDisabled ? undefined : onClick}
        >
            {isLocked && (
                <div
                    className="btn-locked-progress"
                    style={{width: `${percentElapsed}%`}}
                />
            )}
            <span className={isLocked ? "btn-locked-content" : undefined}>
        <Icon name={isBusy ? "refresh" : iconName}/> {isBusy ? busyLabel : label}
      </span>
        </button>
    );
}

// ============================================================================
// SIGN IN / LOGIN SCREEN
// ============================================================================

export function Login() {
    const [email, setEmail] = useState(() => {
        return appStore.lastEmail || localStorage.getItem("login_lockout_email") || "";
    });
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [lockoutSeconds, setLockoutSeconds] = useState(0);
    const [totalLockoutSeconds, setTotalLockoutSeconds] = useState(300);

    const passwordInputRef = useRef(null);
    const emailInputRef = useRef(null);
    const lastLockoutNotifiedRef = useRef(false);

    useEffect(() => {
        if (!appStore.authMsg || appStore.authGood) return;
        const timer = setTimeout(() => {
            appStore.authMsg = "";
            emitStoreChange();
        }, 5000);
        return () => clearTimeout(timer);
    }, [appStore.authMsg, appStore.authGood]);

    // Synchronize lockout countdown from localStorage so it persists across refreshes
    const checkLockout = (activeEmail = email) => {
        try {
            const normalizedEmail = (activeEmail || "").trim().toLowerCase();
            // Look for a lockout specifically stored for this email
            let storedUntil = normalizedEmail ? localStorage.getItem(`login_lockout_${normalizedEmail}`) : null;
            let targetEmail = normalizedEmail;

            // Fallback to last locked email if no email is entered yet
            if (!storedUntil && !normalizedEmail) {
                targetEmail = localStorage.getItem("last_locked_email") || localStorage.getItem("login_lockout_email") || "";
                if (targetEmail) {
                    storedUntil = localStorage.getItem(`login_lockout_${targetEmail}`) || localStorage.getItem("login_lockout_until");
                }
            }

            if (storedUntil) {
                const targetTime = Number(storedUntil);
                const remaining = Math.ceil((targetTime - Date.now()) / 1000);
                if (remaining > 0) {
                    setLockoutSeconds(remaining);
                    const storedTotal = Number(localStorage.getItem(`login_lockout_total_${targetEmail}`)) || 300;
                    setTotalLockoutSeconds(storedTotal);
                    if (!lastLockoutNotifiedRef.current) {
                        lastLockoutNotifiedRef.current = true;
                        showErrorToast("Too many failed login attempts. Please wait for the lockout period to end.");
                    }
                    return remaining;
                } else {
                    if (targetEmail) {
                        localStorage.removeItem(`login_lockout_${targetEmail}`);
                        localStorage.removeItem(`login_lockout_total_${targetEmail}`);
                    }
                    localStorage.removeItem("login_lockout_until");
                    localStorage.removeItem("login_lockout_email");
                    localStorage.removeItem("last_locked_email");
                    setLockoutSeconds(0);
                    if (lastLockoutNotifiedRef.current) {
                        lastLockoutNotifiedRef.current = false;
                        showToast("Lockout expired. You may now attempt to sign in again.", "ok");
                    }
                }
            } else {
                setLockoutSeconds(0);
                if (appStore.authMsg && appStore.authMsg.includes("Too many failed login attempts")) {
                    setStoreState({authMsg: "", authGood: false});
                }
            }
        } catch (e) {
            // ignore localStorage access error
        }
        return 0;
    };

    useEffect(() => {
        checkLockout();
        const interval = setInterval(() => checkLockout(), 1000);
        return () => clearInterval(interval);
    }, [email]);

    useEffect(() => {
        if (emailInputRef.current) {
            emailInputRef.current.focus();
        }
    }, []);

    const handleLoginSubmit = async () => {
        if (lockoutSeconds > 0 || isSubmitting) {
            return;
        }

        const trimmedEmail = email.trim();
        if (!trimmedEmail || !password) {
            return showToast("Please enter both email and password.", "err");
        }

        setIsSubmitting(true);
        try {
            const response = await API.login(trimmedEmail, password);
            sessionSet();

            // Clear any lockout state only for this authenticated email
            try {
                const normalized = trimmedEmail.toLowerCase();
                localStorage.removeItem(`login_lockout_${normalized}`);
                localStorage.removeItem(`login_lockout_total_${normalized}`);
                if (localStorage.getItem("last_locked_email") === normalized) {
                    localStorage.removeItem("last_locked_email");
                }
                if (localStorage.getItem("login_lockout_email") === normalized) {
                    localStorage.removeItem("login_lockout_email");
                    localStorage.removeItem("login_lockout_until");
                }
            } catch (e) {
            }

            Object.assign(appStore, {
                currentUser: response.user,
                currentView: getFirstAllowedView(),
                focusedItem: null,
                reports: null,
                lastEmail: ""
            });
            appStore.taskFilters.activeTab = "all";

            if (Number(response.mustChange) === 1) {
                return setStoreState({screen: "force"});
            }

            await enterApp();
        } catch (err) {
            setIsSubmitting(false);

            if (err.status === 429 || (err.message && err.message.toLowerCase().includes("too many"))) {
                const retryAfter = err.retryAfter || 300;
                const targetMs = err.blockedUntil || Date.now() + retryAfter * 1000;
                const normalized = trimmedEmail.toLowerCase();
                try {
                    localStorage.setItem(`login_lockout_${normalized}`, String(targetMs));
                    localStorage.setItem(`login_lockout_total_${normalized}`, String(retryAfter));
                    localStorage.setItem("last_locked_email", normalized);
                    localStorage.setItem("login_lockout_until", String(targetMs));
                    localStorage.setItem("login_lockout_email", normalized);
                } catch (e) {
                }
                setLockoutSeconds(retryAfter);
                setTotalLockoutSeconds(retryAfter);
                setStoreState({
                    authMsg: "Too many failed login attempts. Please wait for the lockout period to end.",
                    authGood: false,
                });
                return;
            }

            if (
                err.status === 403 &&
                (err.code === "ACCOUNT_INACTIVE" ||
                    (err.message && (err.message.toLowerCase().includes("deactivated") || err.message.toLowerCase().includes("inactive"))))
            ) {
                appStore.lastEmail = trimmedEmail;
                setStoreState({
                    authMsg: err.message || "Your account has been deactivated. Please contact an administrator.",
                    authGood: false,
                });
                return;
            }

            if (err.silent) return;

            appStore.lastEmail = trimmedEmail;
            setStoreState({
                authMsg: err.message,
                authGood: false
            });
        }
    };

    return (
        <div
            style={{
                minHeight: "100vh",
                background: "#AFCBFA",
                display: "grid",
                placeItems: "center",
                padding: 24,
                position: "relative",
                overflow: "hidden"
            }}
        >
            <style>{`
        @keyframes authDrift {
          0%, 100% { transform: translateY(0px) rotate(0deg); }
          50% { transform: translateY(-10px) rotate(6deg); }
        }
        @keyframes svgFloat {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-5px); }
        }
        @keyframes keyUnlock {
          0%, 100% { transform: translateX(0px) rotate(0deg); }
          40% { transform: translateX(6px) rotate(-12deg); }
          70% { transform: translateX(6px) rotate(8deg); }
        }
        .login-split-card {
          position: relative;
          z-index: 10;
          width: 100%;
          max-width: 750px;
          background: #ffffff;
          border-radius: 18px;
          box-shadow: 0 24px 60px rgba(15, 23, 42, 0.16);
          overflow: hidden;
          display: grid;
          grid-template-columns: 350px 1fr;
          align-items: stretch;
        }
        @media (max-width: 780px) {
          .login-split-card { grid-template-columns: 1fr; }
          .login-visual-pane { display: none !important; }
        }
        @media (prefers-reduced-motion: reduce) {
          .auth-drift-el, .svg-float-el, .bar-grow-el {
            animation: none !important;
          }
        }
      `}</style>

            {/* Floating authentication icons across the page */}
            <div aria-hidden="true" style={{position: "fixed", inset: 0, pointerEvents: "none", overflow: "hidden"}}>
                <svg className="auth-drift-el" style={{
                    position: "absolute",
                    top: "8%",
                    left: "6%",
                    width: 26,
                    height: 26,
                    color: "rgba(7, 40, 99, 0.24)",
                    animation: "authDrift 5s ease-in-out infinite"
                }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <rect x="3" y="11" width="18" height="11" rx="2"/>
                    <path d="M7 11V7a5 5 0 0110 0v4"/>
                </svg>
                <svg className="auth-drift-el" style={{
                    position: "absolute",
                    top: "12%",
                    right: "8%",
                    width: 28,
                    height: 28,
                    color: "rgba(7, 40, 99, 0.24)",
                    animation: "authDrift 6.2s ease-in-out infinite"
                }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
                    <path d="M9 12l2 2 4-4"/>
                </svg>
                <svg className="auth-drift-el" style={{
                    position: "absolute",
                    top: "48%",
                    left: "4%",
                    width: 24,
                    height: 24,
                    color: "rgba(22, 163, 74, 0.3)",
                    animation: "authDrift 5.8s ease-in-out infinite"
                }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <circle cx="7.5" cy="15.5" r="5.5"/>
                    <path d="M21 2l-9.6 9.6M15.5 7.5l3 3"/>
                </svg>
                <svg className="auth-drift-el" style={{
                    position: "absolute",
                    bottom: "10%",
                    left: "11%",
                    width: 24,
                    height: 24,
                    color: "rgba(7, 40, 99, 0.22)",
                    animation: "authDrift 5.4s ease-in-out infinite"
                }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M16 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/>
                    <circle cx="8.5" cy="7" r="4"/>
                    <polyline points="17 11 19 13 23 9"/>
                </svg>
                <svg className="auth-drift-el" style={{
                    position: "absolute",
                    top: "52%",
                    right: "4%",
                    width: 24,
                    height: 24,
                    color: "rgba(7, 40, 99, 0.22)",
                    animation: "authDrift 6.5s ease-in-out infinite"
                }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <rect x="3" y="11" width="18" height="11" rx="2"/>
                    <path d="M7 11V7a5 5 0 019.9-1"/>
                </svg>
                <svg className="auth-drift-el" style={{
                    position: "absolute",
                    bottom: "12%",
                    right: "9%",
                    width: 24,
                    height: 24,
                    color: "rgba(7, 40, 99, 0.24)",
                    animation: "authDrift 4.8s ease-in-out infinite"
                }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/>
                    <circle cx="12" cy="7" r="4"/>
                </svg>
            </div>

            <div className="login-split-card">
                {/* Left Column: Brand + Login Form */}
                <div style={{
                    background: "#ffffff",
                    padding: "30px 28px",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "center"
                }}>
                    <div style={{marginBottom: 18}}>
                        <img src="/assets/img/logo.png" alt="10X Agency"
                             style={{height: 34, width: "auto", display: "block"}}/>
                        <div style={{
                            fontSize: 11,
                            fontWeight: 700,
                            letterSpacing: "0.14em",
                            color: "#64748b",
                            marginTop: 6
                        }}>
                            TASK MANAGEMENT SUITE
                        </div>
                    </div>

                    <AlertBox msg={appStore.authMsg} good={appStore.authGood}/>

                    <label className="f" style={{marginTop: 18}}>
                        <span>Email address</span>
                        <input
                            className="i"
                            id="liEmail"
                            ref={emailInputRef}
                            type="email"
                            placeholder="you@the10xagency.in"
                            autoComplete="username"
                            value={email}
                            disabled={isSubmitting}
                            onChange={(e) => {
                                setEmail(e.target.value);
                                checkLockout(e.target.value);
                            }}
                            onKeyDown={(e) => {
                                if (e.key === "Enter" && passwordInputRef.current) {
                                    passwordInputRef.current.focus();
                                }
                            }}
                        />
                    </label>

                    <label className="f" style={{marginTop: 14}}>
                        <span>Password</span>
                        <div style={{position: "relative"}}>
                            <input
                                className="i"
                                id="liPass"
                                ref={passwordInputRef}
                                type={showPassword ? "text" : "password"}
                                placeholder="Your password"
                                autoComplete="current-password"
                                value={password}
                                disabled={lockoutSeconds > 0}
                                style={{paddingRight: 58}}
                                onChange={(e) => setPassword(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === "Enter") handleLoginSubmit();
                                }}
                            />
                            <button
                                type="button"
                                aria-label={showPassword ? "Hide password" : "Show password"}
                                title={showPassword ? "Hide password" : "Show password"}
                                onClick={() => setShowPassword((prev) => !prev)}
                                style={{
                                    position: "absolute",
                                    right: 8,
                                    top: "50%",
                                    transform: "translateY(-50%)",
                                    background: "transparent",
                                    border: "none",
                                    padding: 4,
                                    display: "grid",
                                    placeItems: "center",
                                    color: "#475569",
                                    cursor: "pointer",
                                    transition: "color 0.2s ease, transform 0.2s ease"
                                }}
                            >
                                <svg
                                    width="18"
                                    height="18"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    style={{
                                        transition: "transform 0.22s ease, opacity 0.22s ease",
                                        transform: showPassword ? "scale(1.08)" : "scale(1)"
                                    }}
                                >
                                    {showPassword ? (
                                        <>
                                            <path
                                                d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/>
                                            <path
                                                d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/>
                                            <line x1="1" y1="1" x2="23" y2="23"/>
                                        </>
                                    ) : (
                                        <>
                                            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
                                            <circle cx="12" cy="12" r="3"/>
                                        </>
                                    )}
                                </svg>
                            </button>
                        </div>
                    </label>

                    <div style={{display: "flex", justifyContent: "flex-end", marginTop: 9}}>
                        <button
                            type="button"
                            className="link"
                            id="toForgot"
                            disabled={lockoutSeconds > 0}
                            title={lockoutSeconds > 0 ? "Please wait for the lockout timer to finish" : undefined}
                            style={{
                                fontSize: 12.4, ...(lockoutSeconds > 0 ? {
                                    opacity: 0.5,
                                    cursor: "not-allowed",
                                    pointerEvents: "none"
                                } : {})
                            }}
                            onClick={() => {
                                if (lockoutSeconds > 0) return;
                                setStoreState({screen: "forgot", authMsg: "", authGood: false});
                            }}
                        >
                            Forgot password?
                        </button>
                    </div>

                    <FullWidthButton
                        id="liBtn"
                        iconName="lock"
                        label={lockoutSeconds > 0 ? `Try again in ${formatMMSS(lockoutSeconds)}` : "Sign in"}
                        disabled={isSubmitting || lockoutSeconds > 0}
                        isLocked={lockoutSeconds > 0}
                        lockoutSeconds={lockoutSeconds}
                        totalLockoutSeconds={totalLockoutSeconds}
                        isBusy={isSubmitting}
                        busyLabel={lockoutSeconds > 0 ? `Try again in ${formatMMSS(lockoutSeconds)}` : "Signing in..."}
                        onClick={handleLoginSubmit}
                    />
                </div>

                {/* Right Column: Exact Animated Login, Sign Up & Website Security SVG */}
                <div
                    className="login-visual-pane"
                    style={{
                        background: "linear-gradient(90deg, #ffffff 0%, #EEF4FF 14%, #E0ECFC 60%, #CFE0FB 100%)",
                        padding: 0,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center"
                    }}
                >
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 540 540" width="100%" height="100%"
                         preserveAspectRatio="xMidYMid meet" role="img"
                         aria-labelledby="sec-panel-title sec-panel-desc">
                        {/*<title id="sec-panel-title">Animated Login, Sign Up and Website Security Visual Panel</title>*/}
                        <desc id="sec-panel-desc">Animated vector illustration with clearly visible floating login,
                            sign-up, and website security articles around a central analytics and progress board, with
                            no dashed circle and no sparkle icons.
                        </desc>

                        <defs>
                            <linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                                <stop offset="0%" stopColor="#FFFFFF"/>
                                <stop offset="14%" stopColor="#EEF4FF"/>
                                <stop offset="60%" stopColor="#E0ECFC"/>
                                <stop offset="100%" stopColor="#CFE0FB"/>
                            </linearGradient>

                            <linearGradient id="cardGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                                <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.97"/>
                                <stop offset="100%" stopColor="#F8FAFC" stopOpacity="0.93"/>
                            </linearGradient>

                            <linearGradient id="navyGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                                <stop offset="0%" stopColor="#1E3A8A"/>
                                <stop offset="100%" stopColor="#0F2537"/>
                            </linearGradient>

                            <linearGradient id="emeraldGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                                <stop offset="0%" stopColor="#34D399"/>
                                <stop offset="100%" stopColor="#059669"/>
                            </linearGradient>

                            <linearGradient id="areaGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                                <stop offset="0%" stopColor="#10B981" stopOpacity="0.32"/>
                                <stop offset="100%" stopColor="#10B981" stopOpacity="0.02"/>
                            </linearGradient>

                            <linearGradient id="violetGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                                <stop offset="0%" stopColor="#C4B5FD"/>
                                <stop offset="100%" stopColor="#7C3AED"/>
                            </linearGradient>

                            <linearGradient id="amberGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                                <stop offset="0%" stopColor="#FDE68A"/>
                                <stop offset="100%" stopColor="#F59E0B"/>
                            </linearGradient>

                            <filter id="cardShadow" x="-15%" y="-15%" width="130%" height="130%">
                                <feDropShadow dx="0" dy="14" stdDeviation="16" floodColor="#0F2537"
                                              floodOpacity="0.11"/>
                            </filter>

                            <filter id="floatArtShadow" x="-30%" y="-30%" width="160%" height="160%">
                                <feDropShadow dx="0" dy="8" stdDeviation="8" floodColor="#0F2537" floodOpacity="0.16"/>
                            </filter>

                            <g id="art-login-card">
                                <rect x="-34" y="-23" width="68" height="46" rx="11" fill="#FFFFFF" stroke="#93C5FD"
                                      strokeWidth="1.6"/>
                                <circle cx="-19" cy="-10" r="6" fill="#EFF6FF"/>
                                <circle cx="-19" cy="-11.5" r="2.3" fill="#2563EB"/>
                                <path d="M -23.5 -6 Q -19 -9 -14.5 -6" fill="none" stroke="#2563EB" strokeWidth="1.6"
                                      strokeLinecap="round"/>
                                <rect x="-9" y="-12" width="32" height="4" rx="2" fill="#0F2537" opacity="0.8"/>
                                <rect x="-24" y="1" width="48" height="6.5" rx="3.25" fill="#F8FAFC" stroke="#CBD5E1"
                                      strokeWidth="1"/>
                                <rect x="-24" y="11" width="28" height="6.5" rx="3.25" fill="#2563EB"/>
                            </g>

                            <g id="art-security-shield">
                                <circle cx="0" cy="0" r="22" fill="#FFFFFF" stroke="#93C5FD" strokeWidth="1.6"/>
                                <path
                                    d="M 0 -11 L 9.5 -6.8 V 1.5 C 9.5 7.5 5.4 11.8 0 13.5 C -5.4 11.8 -9.5 7.5 -9.5 1.5 V -6.8 Z"
                                    fill="url(#navyGrad)"/>
                                <rect x="-4" y="-1.5" width="8" height="6.5" rx="1.6" fill="#34D399"/>
                                <path d="M -2.2 -1.5 V -4 A 2.2 2.2 0 0 1 2.2 -4 V -1.5" fill="none" stroke="#34D399"
                                      strokeWidth="1.6" strokeLinecap="round"/>
                            </g>

                            <g id="art-key-pill">
                                <rect x="-28" y="-16" width="56" height="32" rx="16" fill="url(#navyGrad)"
                                      stroke="#60A5FA" strokeWidth="1.2"/>
                                <circle cx="-11" cy="0" r="5.5" fill="none" stroke="#34D399" strokeWidth="2.1"/>
                                <path d="M -5.5 0 H 14 M 8.5 0 V 5 M 13 0 V 4.5" stroke="#34D399" strokeWidth="2.1"
                                      strokeLinecap="round"/>
                            </g>

                            <g id="art-signup-user">
                                <rect x="-30" y="-18" width="60" height="36" rx="11" fill="#FFFFFF" stroke="#A5B4FC"
                                      strokeWidth="1.6"/>
                                <circle cx="-13" cy="-2" r="4.5" fill="#4F46E5"/>
                                <path d="M -19.5 7.5 Q -13 3 -6.5 7.5" fill="none" stroke="#4F46E5" strokeWidth="1.7"
                                      strokeLinecap="round"/>
                                <circle cx="11" cy="0" r="8.5" fill="#ECFDF5"/>
                                <path d="M 7 0 H 15 M 11 -4 V 4" stroke="#059669" strokeWidth="2.2"
                                      strokeLinecap="round"/>
                            </g>

                            <g id="art-verified-lock">
                                <circle cx="0" cy="0" r="20" fill="#FFFFFF" stroke="#6EE7B7" strokeWidth="1.6"/>
                                <path
                                    d="M 0 -10.5 L 8.8 -6.6 V 1.2 C 8.8 6.8 5 10.6 0 12.2 C -5 10.6 -8.8 6.8 -8.8 1.2 V -6.6 Z"
                                    fill="#10B981"/>
                                <path d="M -4 0.5 L -1.2 3.3 L 4.5 -2.8" stroke="#FFFFFF" strokeWidth="2.2"
                                      strokeLinecap="round" strokeLinejoin="round" fill="none"/>
                            </g>
                        </defs>

                        <style>{`
              @keyframes driftA {
                0%, 100% { transform: translate(0px, 0px) rotate(0deg); }
                50% { transform: translate(5px, -11px) rotate(4deg); }
              }
              @keyframes driftB {
                0%, 100% { transform: translate(0px, 0px) rotate(0deg); }
                50% { transform: translate(-6px, 10px) rotate(-5deg); }
              }
              @keyframes driftC {
                0%, 100% { transform: translate(0px, 0px) rotate(-3deg); }
                50% { transform: translate(6px, -9px) rotate(4deg); }
              }
              @keyframes pulseDot {
                0%, 100% { opacity: 0.6; transform: scale(0.94); }
                50% { opacity: 1; transform: scale(1.08); }
              }
              @keyframes barRise1 {
                0%, 100% { transform: scaleY(0.86); }
                50% { transform: scaleY(1.03); }
              }
              @keyframes barRise2 {
                0%, 100% { transform: scaleY(0.92); }
                50% { transform: scaleY(1.06); }
              }

              .art-anim-a { animation: driftA 5.6s ease-in-out infinite; transform-box: fill-box; transform-origin: center; }
              .art-anim-b { animation: driftB 6.6s ease-in-out infinite; transform-box: fill-box; transform-origin: center; }
              .art-anim-c { animation: driftC 7.2s ease-in-out infinite; transform-box: fill-box; transform-origin: center; }
              .dot-pulse  { animation: pulseDot 3.4s ease-in-out infinite; transform-box: fill-box; transform-origin: center; }
              .bar-a { animation: barRise1 4.4s ease-in-out infinite; transform-box: fill-box; transform-origin: bottom; }
              .bar-b { animation: barRise2 5.2s ease-in-out infinite; transform-box: fill-box; transform-origin: bottom; }

              @media (prefers-reduced-motion: reduce) {
                .art-anim-a, .art-anim-b, .art-anim-c, .dot-pulse, .bar-a, .bar-b {
                  animation: none !important;
                }
              }
            `}</style>

                        <rect width="540" height="540" rx="0" fill="url(#bgGrad)" stroke="none"/>

                        <g transform="translate(55, 65) scale(1.38)">

                            <rect x="20" y="20" width="88" height="10" rx="5" fill="#0F2537" opacity="0.85"/>
                            <rect x="20" y="36" width="136" height="7" rx="3.5" fill="#94A3B8" opacity="0.65"/>
                            <rect x="230" y="20" width="62" height="24" rx="12" fill="#ECFDF5"/>
                            <circle cx="244" cy="32" r="4" fill="#10B981" className="dot-pulse"/>
                            <rect x="254" y="29" width="28" height="6" rx="3" fill="#059669"/>

                            <g transform="translate(20, 66)">
                                <line x1="0" y1="0" x2="272" y2="0" stroke="#F1F5F9" strokeWidth="1"/>
                                <line x1="0" y1="35" x2="272" y2="35" stroke="#F1F5F9" strokeWidth="1"/>
                                <line x1="0" y1="70" x2="272" y2="70" stroke="#F1F5F9" strokeWidth="1"/>
                                <line x1="0" y1="105" x2="272" y2="105" stroke="#E2E8F0" strokeWidth="1.5"/>

                                <rect x="12" y="74" width="24" height="31" rx="6" fill="#DBEAFE" className="bar-a"/>
                                <rect x="54" y="60" width="24" height="45" rx="6" fill="#BFDBFE" className="bar-b"/>
                                <rect x="96" y="46" width="24" height="59" rx="6" fill="#93C5FD" className="bar-a"/>
                                <rect x="138" y="32" width="24" height="73" rx="6" fill="#60A5FA" className="bar-b"/>
                                <rect x="180" y="18" width="24" height="87" rx="6" fill="#3B82F6" className="bar-a"/>
                                <rect x="222" y="8" width="24" height="97" rx="6" fill="url(#emeraldGrad)"
                                      className="bar-b"/>

                                <path d="M 24 72 C 64 58, 100 44, 150 30 C 192 18, 220 11, 234 6 L 234 105 L 24 105 Z"
                                      fill="url(#areaGrad)"/>
                                <path d="M 24 72 C 64 58, 100 44, 150 30 C 192 18, 220 11, 234 6" fill="none"
                                      stroke="#059669" strokeWidth="2.6" strokeLinecap="round"/>
                                <circle cx="234" cy="6" r="5.5" fill="#FFFFFF" stroke="#059669" strokeWidth="2.5"
                                        className="dot-pulse"/>
                            </g>

                            <g transform="translate(20, 190)">
                                <rect x="0" y="0" width="130" height="40" rx="12" fill="#F8FAFC" stroke="#E2E8F0"
                                      strokeWidth="1"/>
                                <circle cx="19" cy="20" r="7.5" fill="#2563EB" opacity="0.16"/>
                                <circle cx="19" cy="20" r="3.8" fill="#2563EB"/>
                                <rect x="34" y="12" width="52" height="5.5" rx="2.75" fill="#0F2537" opacity="0.8"/>
                                <rect x="34" y="22.5" width="78" height="4.5" rx="2.25" fill="#CBD5E1"/>

                                <rect x="142" y="0" width="130" height="40" rx="12" fill="#F8FAFC" stroke="#E2E8F0"
                                      strokeWidth="1"/>
                                <circle cx="161" cy="20" r="7.5" fill="#10B981" opacity="0.18"/>
                                <circle cx="161" cy="20" r="3.8" fill="#10B981"/>
                                <rect x="176" y="12" width="56" height="5.5" rx="2.75" fill="#0F2537" opacity="0.8"/>
                                <rect x="176" y="22.5" width="76" height="4.5" rx="2.25" fill="#CBD5E1"/>
                            </g>

                            <g transform="translate(20, 242)">
                                <rect x="0" y="0" width="272" height="42" rx="12" fill="url(#navyGrad)"/>
                                <circle cx="23" cy="21" r="8.5" fill="#38BDF8" className="dot-pulse"
                                        style={{animationDelay: "0s"}}/>
                                <circle cx="40" cy="21" r="8.5" fill="url(#amberGrad)" className="dot-pulse"
                                        style={{animationDelay: "0.4s"}}/>
                                <circle cx="57" cy="21" r="8.5" fill="url(#violetGrad)" className="dot-pulse"
                                        style={{animationDelay: "0.8s"}}/>
                                <circle cx="74" cy="21" r="8.5" fill="#34D399" className="dot-pulse"
                                        style={{animationDelay: "1.2s"}}/>

                                <rect x="98" y="14" width="102" height="5" rx="2.5" fill="#93C5FD" opacity="0.65"
                                      className="dot-pulse"/>
                                <rect x="98" y="24" width="72" height="5" rx="2.5" fill="#FFFFFF" opacity="0.35"
                                      className="dot-pulse" style={{animationDelay: "0.6s"}}/>

                                <rect x="220" y="13" width="36" height="16" rx="8" fill="#10B981" opacity="0.24"/>
                                <circle cx="238" cy="21" r="4" fill="#34D399" className="dot-pulse"/>
                            </g>
                        </g>
                    </svg>
                </div>
            </div>
        </div>
    );
}

// ============================================================================
// FORGOT PASSWORD REQUEST SCREEN
// ============================================================================

export function Forgot() {
    const [email, setEmail] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleForgotSubmit = async () => {
        const trimmedEmail = email.trim();
        if (!trimmedEmail) {
            return showToast("Please enter your email.", "err");
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
            return showToast("Please enter a valid email address.", "err");
        }

        setIsSubmitting(true);
        try {
            const response = await API.forgot(trimmedEmail);
            setStoreState({
                authMsg: response.message || "Your password reset request has been received.",
                authGood: response.sent !== false
            });
            setEmail("");
        } catch (err) {
            showErrorToast(err);
        }
        setIsSubmitting(false);
    };

    return (
        <div
            style={{
                minHeight: "100vh",
                background: "#AFCBFA",
                display: "grid",
                placeItems: "center",
                padding: 24,
                position: "relative",
                overflow: "hidden"
            }}
        >
            <style>{`
        @keyframes authDrift {
          0%, 100% { transform: translateY(0px) rotate(0deg); }
          50% { transform: translateY(-10px) rotate(6deg); }
        }
        @keyframes svgFloat {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-5px); }
        }
        .login-split-card {
          position: relative;
          z-index: 10;
          width: 100%;
          max-width: 820px;
          background: #ffffff;
          border-radius: 18px;
          box-shadow: 0 24px 60px rgba(15, 23, 42, 0.16);
          overflow: hidden;
          display: grid;
          grid-template-columns: 350px 1fr;
          align-items: stretch;
        }
        @media (max-width: 780px) {
          .login-split-card { grid-template-columns: 1fr; }
          .login-visual-pane { display: none !important; }
        }
        @media (prefers-reduced-motion: reduce) {
          .auth-drift-el, .svg-float-el { animation: none !important; }
        }
      `}</style>

            {/* Floating authentication icons */}
            <div aria-hidden="true" style={{position: "fixed", inset: 0, pointerEvents: "none", overflow: "hidden"}}>
                <svg className="auth-drift-el" style={{
                    position: "absolute",
                    top: "8%",
                    left: "6%",
                    width: 26,
                    height: 26,
                    color: "rgba(7, 40, 99, 0.24)",
                    animation: "authDrift 5s ease-in-out infinite"
                }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <rect x="3" y="11" width="18" height="11" rx="2"/>
                    <path d="M7 11V7a5 5 0 0110 0v4"/>
                </svg>
                <svg className="auth-drift-el" style={{
                    position: "absolute",
                    top: "14%",
                    right: "8%",
                    width: 26,
                    height: 26,
                    color: "rgba(7, 40, 99, 0.24)",
                    animation: "authDrift 6s ease-in-out infinite"
                }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
                    <polyline points="22,6 12,13 2,6"/>
                </svg>
                <svg className="auth-drift-el" style={{
                    position: "absolute",
                    bottom: "12%",
                    left: "10%",
                    width: 24,
                    height: 24,
                    color: "rgba(22, 163, 74, 0.3)",
                    animation: "authDrift 5.6s ease-in-out infinite"
                }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <circle cx="7.5" cy="15.5" r="5.5"/>
                    <path d="M21 2l-9.6 9.6M15.5 7.5l3 3"/>
                </svg>
            </div>

            <div className="login-split-card">
                <div style={{
                    background: "#ffffff",
                    padding: "30px 28px",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "center"
                }}>
                    <div style={{marginBottom: 14}}>
                        <img src="/assets/img/logo.png" alt="10X Agency"
                             style={{height: 34, width: "auto", display: "block"}}/>
                        <div style={{
                            fontSize: 11,
                            fontWeight: 700,
                            letterSpacing: "0.14em",
                            color: "#64748b",
                            marginTop: 6
                        }}>
                            TASK MANAGEMENT SUITE
                        </div>
                    </div>

                    <div className="login-title" style={{fontSize: 20, textAlign: "left"}}>Reset your password</div>
                    <AlertBox msg={appStore.authMsg} good={appStore.authGood}/>

                    <div style={{fontSize: 12.6, color: "var(--text2)", lineHeight: 1.6, marginTop: 14}}>
                        Enter your registered email. Admins and Managers receive a direct password reset link. For
                        employees, the request is sent to the Admin.
                    </div>

                    <label className="f" style={{marginTop: 16}}>
                        <span>Email address</span>
                        <input
                            className="i"
                            id="fEmail"
                            type="email"
                            placeholder="you@the10xagency.in"
                            autoComplete="email"
                            value={email}
                            autoFocus
                            onChange={(e) => setEmail(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === "Enter") handleForgotSubmit();
                            }}
                        />
                    </label>

                    <FullWidthButton
                        id="fBtn"
                        iconName="mail"
                        label="Send reset link"
                        isBusy={isSubmitting}
                        busyLabel="Sending..."
                        onClick={handleForgotSubmit}
                    />

                    <div className="login-hint">
                        <button
                            type="button"
                            className="link"
                            id="toLogin"
                            onClick={() => setStoreState({screen: "login", authMsg: "", authGood: false})}
                        >
                            Back to sign in
                        </button>
                    </div>
                </div>

                {/* Right Column: Animated Forgot Password / Email Reset SVG */}
                <div
                    className="login-visual-pane"
                    style={{
                        background: "linear-gradient(90deg, #ffffff 0%, #EEF4FF 14%, #E0ECFC 60%, #CFE0FB 100%)",
                        padding: 0,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center"
                    }}
                >
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 620 560" width="100%" height="100%" role="img"
                         aria-labelledby="auth-key-svg-title auth-key-svg-desc">
                        {/*<title id="auth-key-svg-title">Corrected Animated Login Key &amp; Security Scene</title>*/}
                        <desc id="auth-key-svg-desc">Animated vector illustration with a clean yellow keyhole, fully
                            visible alert triangle on the left, all keys anchored onto the keyring, and a clearly
                            readable raised arm and hand resting on top of the character&apos;s head.
                        </desc>

                        <defs>
                            <style>{`
                .ink { stroke: #111827; stroke-width: 3.4; stroke-linecap: round; stroke-linejoin: round; }
                .ink-thin { stroke: #111827; stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round; }
                .crease { stroke: #F8FAFC; stroke-width: 2; stroke-linecap: round; fill: none; }
                .q-mark { font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif; font-weight: 800; fill: #60A5FA; }
                @keyframes floatWarn { 0%, 100% { transform: translate(0px, 0px) rotate(-8deg); } 50% { transform: translate(-2px, -6px) rotate(-10deg); } }
                @keyframes swayKeys { 0%, 100% { transform: rotate(0deg); } 50% { transform: rotate(3.5deg); } }
                @keyframes danglingRed { 0%, 100% { transform: rotate(0deg); } 50% { transform: rotate(-6deg); } }
                @keyframes danglingYellow { 0%, 100% { transform: rotate(0deg); } 50% { transform: rotate(5deg); } }
                @keyframes danglingPink { 0%, 100% { transform: rotate(0deg); } 50% { transform: rotate(7deg); } }
                @keyframes cursorBlink { 0%, 49% { opacity: 1; } 50%, 100% { opacity: 0.12; } }
                @keyframes qFloatA { 0%, 100% { transform: translate(0px, 0px) rotate(-12deg); opacity: 0.85; } 50% { transform: translate(-2px, -8px) rotate(-15deg); opacity: 1; } }
                @keyframes qFloatB { 0%, 100% { transform: translate(0px, 0px) rotate(14deg); opacity: 0.72; } 50% { transform: translate(2px, -7px) rotate(17deg); opacity: 1; } }
                @keyframes avatarPulse { 0%, 100% { transform: scale(1); } 50% { transform: scale(1.04); } }
                .anim-warn { animation: floatWarn 4.2s ease-in-out infinite; transform-box: view-box; transform-origin: 96px 203px; }
                .anim-keyring { animation: swayKeys 3.6s ease-in-out infinite; transform-box: view-box; transform-origin: 282px 238px; }
                .anim-key-red { animation: danglingRed 2.9s ease-in-out infinite; transform-box: view-box; transform-origin: 268px 256px; }
                .anim-key-yellow { animation: danglingYellow 3.2s ease-in-out infinite; transform-box: view-box; transform-origin: 282px 260px; }
                .anim-key-pink { animation: danglingPink 2.8s ease-in-out infinite; transform-box: view-box; transform-origin: 295px 256px; }
                .anim-cursor { animation: cursorBlink 1.1s steps(1, end) infinite; }
                .anim-q1 { animation: qFloatA 4.6s ease-in-out infinite; transform-box: view-box; transform-origin: 382px 74px; }
                .anim-q2 { animation: qFloatB 5.2s ease-in-out infinite; transform-box: view-box; transform-origin: 440px 94px; }
                .anim-avatar { animation: avatarPulse 4.8s ease-in-out infinite; transform-box: view-box; transform-origin: 232px 410px; }
                @media (prefers-reduced-motion: reduce) {
                  .anim-warn, .anim-keyring, .anim-key-red, .anim-key-yellow, .anim-key-pink, .anim-cursor, .anim-q1, .anim-q2, .anim-avatar { animation: none !important; }
                }
              `}</style>
                        </defs>

                        <rect width="620" height="560" fill="transparent" stroke="none"/>

                        <text x="366" y="92" fontSize="56" stroke="none" className="q-mark anim-q1">?</text>
                        <text x="428" y="110" fontSize="44" stroke="none" className="q-mark anim-q2">?</text>

                        <g>
                            <rect x="148" y="112" width="194" height="266" rx="46" fill="#E8EEF7" stroke="none"/>
                            <rect x="138" y="102" width="194" height="266" rx="46" fill="#FFFFFF" className="ink"/>
                            <g>
                                <path
                                    d="M 239 133 A 34 34 0 1 0 221 193 L 213 237 L 265 237 L 257 193 A 34 34 0 0 0 239 133 Z"
                                    fill="#111827" stroke="none"/>
                                <path
                                    d="M 232 128 A 34 34 0 1 0 214 188 L 206 232 L 258 232 L 250 188 A 34 34 0 0 0 232 128 Z"
                                    fill="#FACC15" className="ink"/>
                                <path d="M 211 145 A 23 23 0 0 1 245 139" fill="none" stroke="#FEF08A" strokeWidth="4"
                                      strokeLinecap="round"/>
                            </g>
                            <rect x="168" y="256" width="134" height="44" rx="22" fill="#EEF2F8" className="ink"/>
                            <circle cx="193" cy="278" r="5.2" fill="#111827" stroke="none"/>
                            <circle cx="211" cy="278" r="5.2" fill="#111827" stroke="none"/>
                            <circle cx="229" cy="278" r="5.2" fill="#111827" stroke="none"/>
                            <circle cx="247" cy="278" r="5.2" fill="#111827" stroke="none"/>
                            <line x1="261" y1="286" x2="279" y2="286" className="ink anim-cursor"/>
                        </g>

                        <g className="anim-warn">
                            <path d="M 96 156 L 140 230 C 145 239 139 250 128 250 L 62 250 C 51 250 45 239 50 230 Z"
                                  fill="#FFFFFF" className="ink"/>
                            <rect x="91" y="180" width="10" height="31" rx="5" fill="#EF4444" stroke="none"/>
                            <circle cx="96" cy="222" r="5.5" fill="#EF4444" stroke="none"/>
                        </g>

                        <g className="anim-avatar">
                            <circle cx="232" cy="410" r="24" fill="#FFFFFF" className="ink"/>
                            <path d="M 211 423 A 24 24 0 0 0 253 423 A 22 22 0 0 0 211 423 Z" fill="#2563EB"
                                  className="ink"/>
                            <circle cx="232" cy="405" r="7.5" fill="#2563EB" className="ink"/>
                        </g>

                        <g fill="#FFFFFF" className="ink-thin">
                            <path
                                d="M 156 498 C 149 486 155 470 165 472 C 168 456 183 454 189 468 C 196 452 213 456 215 474 C 226 468 239 478 235 492 C 245 486 256 492 253 498 Z"/>
                            <path d="M 176 498 L 173 476 M 195 498 L 198 468 M 216 498 L 221 480" fill="none"/>
                        </g>

                        <g id="character-with-keys">
                            <path d="M 466 258 L 540 384 L 504 406 L 432 282 Z" fill="#111827" className="ink"/>
                            <line x1="470" y1="308" x2="496" y2="352" className="crease"/>
                            <line x1="502" y1="364" x2="514" y2="384" className="crease"/>
                            <path d="M 422 268 L 416 424 L 372 422 L 382 264 Z" fill="#182232" className="ink"/>
                            <line x1="400" y1="300" x2="397" y2="362" className="crease"/>
                            <line x1="396" y1="378" x2="394" y2="404" className="crease"/>

                            <g>
                                <path
                                    d="M 372 422 L 416 424 L 416 442 L 370 442 L 326 438 C 320 437 320 429 328 426 L 372 414 Z"
                                    fill="#10B981" className="ink"/>
                                <path d="M 322 434 L 416 436 L 416 444 L 322 442 Z" fill="#111827" stroke="none"/>
                                <line x1="352" y1="421" x2="362" y2="424" className="ink-thin"/>
                                <line x1="344" y1="425" x2="355" y2="428" className="ink-thin"/>
                            </g>

                            <g>
                                <path
                                    d="M 506 404 L 542 384 L 552 402 L 520 422 L 492 452 C 487 457 480 453 482 444 L 496 408 Z"
                                    fill="#10B981" className="ink"/>
                                <path d="M 485 451 L 551 398 L 556 404 L 489 456 Z" fill="#111827" stroke="none"/>
                                <line x1="504" y1="414" x2="512" y2="421" className="ink-thin"/>
                                <line x1="498" y1="421" x2="506" y2="428" className="ink-thin"/>
                            </g>

                            <path d="M 410 178 L 474 154 L 496 184 L 470 204 L 480 262 L 382 276 L 386 202 L 372 192 Z"
                                  fill="#10B981" className="ink"/>
                            <path d="M 410 178 C 416 198 442 194 450 164" fill="none" className="ink"/>
                            <line x1="472" y1="176" x2="484" y2="191" className="crease"/>
                            <line x1="394" y1="194" x2="392" y2="212" className="crease"/>

                            <path d="M 410 152 L 412 182 L 442 176 L 436 148 Z" fill="#FDBA9B" className="ink"/>
                            <path d="M 411 168 C 420 170 430 165 436 158" fill="none" className="ink"/>

                            <path
                                d="M 376 134 C 374 156 390 172 412 170 C 430 168 440 152 440 132 C 440 114 424 104 404 106 C 386 108 378 118 376 134 Z"
                                fill="#FDBA9B" className="ink"/>

                            <circle cx="434" cy="140" r="8" fill="#FDBA9B" className="ink"/>
                            <path d="M 433 137 C 436 137 437 141 434 143" fill="none" className="ink-thin"/>
                            <circle cx="396" cy="142" r="2.6" fill="#111827" stroke="none"/>
                            <circle cx="412" cy="140" r="2.6" fill="#111827" stroke="none"/>
                            <path d="M 404 141 L 403 151 L 407 152" fill="none" className="ink-thin"/>
                            <path d="M 392 134 Q 397 131 401 134" fill="none" className="ink-thin"/>
                            <path d="M 409 133 Q 413 130 418 133" fill="none" className="ink-thin"/>
                            <path d="M 408 159 Q 414 156 419 159" fill="none" className="ink-thin"/>

                            <path
                                d="M 376 134 C 362 134 358 116 368 107 C 376 100 388 104 392 108 C 392 96 406 90 416 97 C 422 102 424 110 424 110 C 436 108 446 118 444 132 C 442 138 436 138 434 134 C 432 124 422 120 413 123 C 402 126 390 124 382 118 C 380 124 380 130 376 134 Z"
                                fill="#111827" className="ink"/>
                            <path d="M 378 112 Q 390 117 404 114" fill="none" stroke="#94A3B8" strokeWidth="2"
                                  strokeLinecap="round"/>

                            <g>
                                <path
                                    d="M 472 174 L 516 118 C 524 108 515 95 502 100 L 456 122 L 466 144 L 494 126 L 462 162 Z"
                                    fill="#FDBA9B" className="ink"/>
                                <path d="M 436 118 C 432 111 440 105 446 110 L 464 118 L 468 138 L 446 132 Z"
                                      fill="#FDBA9B" className="ink"/>
                                <path d="M 442 108 C 442 101 450 100 452 107 L 455 115" fill="none" className="ink"/>
                                <path d="M 450 108 C 451 101 459 102 460 109 L 462 117" fill="none" className="ink"/>
                                <path d="M 458 111 C 460 105 467 107 467 114 L 467 122" fill="none" className="ink"/>
                            </g>

                            <path d="M 384 196 L 316 232 L 326 254 L 394 226 Z" fill="#FDBA9B" className="ink"/>

                            <g fill="#FDBA9B" className="ink">
                                <path d="M 304 222 C 296 224 295 236 303 240 L 324 252 L 332 234 Z"/>
                                <path d="M 308 240 L 322 251" fill="none"/>
                                <path d="M 304 246 L 316 255" fill="none"/>
                            </g>

                            <g className="anim-keyring">
                                <circle cx="282" cy="238" r="22" fill="none" stroke="#111827" strokeWidth="4.5"/>
                                <g>
                                    <path
                                        d="M 262 230 L 226 220 L 228 212 L 221 210 L 219 218 L 212 216 L 214 208 L 207 206 L 203 222 L 260 238 Z"
                                        fill="#3B82F6" className="ink"/>
                                    <circle cx="271" cy="235" r="11" fill="none" stroke="#111827" strokeWidth="5.2"/>
                                    <circle cx="271" cy="235" r="11" fill="none" stroke="#3B82F6" strokeWidth="3"/>
                                </g>
                                <g className="anim-key-red">
                                    <path
                                        d="M 265 262 L 257 290 L 249 288 L 247 294 L 255 296 L 253 302 L 245 300 L 243 306 L 257 310 L 270 263 Z"
                                        fill="#EF4444" className="ink-thin"/>
                                    <circle cx="268" cy="256" r="6.5" fill="none" stroke="#111827" strokeWidth="2.6"/>
                                    <circle cx="268" cy="256" r="6.5" fill="none" stroke="#EF4444" strokeWidth="1.4"/>
                                </g>
                                <g className="anim-key-yellow">
                                    <path
                                        d="M 280 266 L 278 296 L 271 296 L 271 302 L 278 302 L 278 308 L 271 308 L 271 314 L 284 314 L 285 266 Z"
                                        fill="#FACC15" className="ink-thin"/>
                                    <circle cx="282" cy="260" r="6.5" fill="none" stroke="#111827" strokeWidth="2.6"/>
                                    <circle cx="282" cy="260" r="6.5" fill="none" stroke="#FACC15" strokeWidth="1.4"/>
                                </g>
                                <g className="anim-key-pink">
                                    <path
                                        d="M 297 262 L 308 288 L 314 285 L 317 291 L 310 294 L 313 300 L 319 297 L 322 303 L 309 308 L 292 263 Z"
                                        fill="#F472B6" className="ink-thin"/>
                                    <circle cx="295" cy="256" r="6.5" fill="none" stroke="#111827" strokeWidth="2.6"/>
                                    <circle cx="295" cy="256" r="6.5" fill="none" stroke="#F472B6" strokeWidth="1.4"/>
                                </g>
                                <path d="M 262 232 A 22 22 0 0 1 303 234" fill="none" stroke="#111827" strokeWidth="4.5"
                                      strokeLinecap="round"/>
                            </g>
                        </g>
                    </svg>
                </div>
            </div>
        </div>
    );
}

// ============================================================================
// RESET PASSWORD (VIA DIRECT EMAIL LINK)
// ============================================================================

export function Reset() {
    const [recipientUser, setRecipientUser] = useState(null);
    const [invalidTokenError, setInvalidTokenError] = useState("");
    const [statusMessage, setStatusMessage] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);

    useEffect(() => {
        API.checkReset(appStore.resetToken).then(
            (user) => setRecipientUser(user),
            (err) => setInvalidTokenError(err.message)
        );
    }, []);

    const navigateToScreen = (targetScreen) => {
        setStoreState({
            resetToken: null,
            screen: targetScreen,
            authMsg: "",
            authGood: false
        });
    };

    if (invalidTokenError) {
        return (
            <AuthShell>
                <div className="login-title">This link does not work</div>
                <AlertBox msg={invalidTokenError}/>
                <FullWidthButton id="againBtn" iconName="mail" label="Request a new link"
                                 onClick={() => navigateToScreen("forgot")}/>
                <div className="login-hint">
                    <button type="button" className="link" id="toLogin" onClick={() => navigateToScreen("login")}>
                        Back to sign in
                    </button>
                </div>
            </AuthShell>
        );
    }

    if (!recipientUser) {
        return (
            <AuthShell>
                <div className="login-title">Set a new password</div>
                <div className="login-sub">Almost done</div>
                <div style={{display: "flex", justifyContent: "center", padding: "24px 0"}}>
                    <div className="spinner"/>
                </div>
            </AuthShell>
        );
    }

    const handleResetSubmit = async () => {
        const passwordError = validatePasswordStrength(newPassword);
        if (passwordError) {
            return setStatusMessage(passwordError);
        }
        if (newPassword !== confirmPassword) {
            return setStatusMessage("The two passwords do not match.");
        }

        setIsSubmitting(true);
        try {
            await API.resetPassword(appStore.resetToken, newPassword);
            setStoreState({
                resetToken: null,
                screen: "login",
                authMsg: "Your password has been set. Please sign in with the new password.",
                authGood: true
            });
        } catch (err) {
            setIsSubmitting(false);
            setStatusMessage(err.message);
        }
    };

    return (
        <AuthShell>
            <div className="login-title">Set a new password</div>
            <div className="login-sub">{recipientUser.email || ""}</div>
            <AlertBox msg={statusMessage}/>

            <div style={{fontSize: 12.5, color: "var(--text2)", marginTop: 18, lineHeight: 1.6}}>
                Hi <b>{recipientUser.name}</b>, please choose a new password.
            </div>

            <label className="f" style={{marginTop: 14}}>
                <span>New password</span>
                <input
                    className="i"
                    id="rP1"
                    type="password"
                    placeholder="Min 10 chars, 1 capital, 1 number"
                    autoComplete="new-password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                />
            </label>

            <label className="f" style={{marginTop: 12}}>
                <span>Confirm password</span>
                <input
                    className="i"
                    id="rP2"
                    type="password"
                    placeholder="Type the same password again"
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                />
            </label>

            <FullWidthButton
                id="rBtn"
                iconName="key"
                label="Set password"
                isBusy={isSubmitting}
                busyLabel="Saving..."
                onClick={handleResetSubmit}
            />
        </AuthShell>
    );
}

// ============================================================================
// FORCED PASSWORD CHANGE (FIRST-TIME LOGIN WITH TEMPORARY PASSWORD)
// ============================================================================

export function ForceChange() {
    const [currentPassword, setCurrentPassword] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);

    useEffect(() => {
        stopPoll();
    }, []);

    const handleForceChangeSubmit = async () => {
        const passwordError = validatePasswordStrength(newPassword);
        if (passwordError) {
            return showToast(passwordError, "err");
        }
        if (newPassword !== confirmPassword) {
            return showToast("The two passwords do not match.", "err");
        }

        setIsSubmitting(true);
        try {
            await API.changePassword(currentPassword, newPassword, confirmPassword);
            showToast("Password saved");
            await enterApp();
        } catch (err) {
            setIsSubmitting(false);
            showErrorToast(err);
        }
    };

    return (
        <AuthShell>
            <div className="login-title">Set your own password</div>
            <div className="login-sub">One required step</div>

            <div style={{fontSize: 12.7, color: "var(--text2)", lineHeight: 1.65, marginTop: 20}}>
                Your admin gave you a temporary password. Please replace it with your own password to continue.
            </div>

            <label className="f" style={{marginTop: 16}}>
                <span>Current password</span>
                <input
                    className="i"
                    id="cOld"
                    type="password"
                    placeholder="The temporary password"
                    autoComplete="current-password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                />
            </label>

            <label className="f" style={{marginTop: 12}}>
                <span>New password</span>
                <input
                    className="i"
                    id="cNew"
                    type="password"
                    placeholder="Min 10 chars, 1 capital, 1 number, a symbol helps"
                    autoComplete="new-password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                />
            </label>

            <label className="f" style={{marginTop: 12}}>
                <span>Confirm new password</span>
                <input
                    className="i"
                    id="cNew2"
                    type="password"
                    placeholder="Type the same password again"
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                />
            </label>

            <FullWidthButton
                id="cBtn"
                iconName="key"
                label="Save and continue"
                isBusy={isSubmitting}
                busyLabel="Saving..."
                onClick={handleForceChangeSubmit}
            />

            <div className="login-hint">
                <button type="button" className="link" id="cOut" onClick={askSignOut}>
                    Sign out
                </button>
            </div>
        </AuthShell>
    );
}

// Backward compatibility exports
export {
    Login as LoginPage,
    Forgot as ForgotPasswordPage,
    Reset as ResetPasswordPage,
    ForceChange as ForceChangePasswordPage,
    enterApp as enterWorkspace,
    askSignOut as promptSignOutConfirmation
};

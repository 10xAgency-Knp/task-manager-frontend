import Echo from "laravel-echo";
import Pusher from "pusher-js";
import { getAuthToken } from "../services/httpApi.js";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8001/api";

window.Pusher = Pusher;

let echoInstance = null;
let lastToken = null;

export function getEcho() {
  const key = import.meta.env.VITE_PUSHER_APP_KEY;
  const token = getAuthToken() || "";
  if (!key || !token) return null;

  if (echoInstance && lastToken === token) return echoInstance;
  if (echoInstance && lastToken !== token) {
    echoInstance.disconnect();
    echoInstance = null;
  }
  lastToken = token;

  const baseOrigin = String(API_BASE_URL || "").replace(/\/api\/?$/, "");
  const authEndpoint = `${baseOrigin}/api/broadcasting/auth`;

  echoInstance = new Echo({
    broadcaster: "pusher",
    key,
    cluster: import.meta.env.VITE_PUSHER_APP_CLUSTER || "ap2",
    forceTLS: true,
    authEndpoint,
    auth: {
      headers: {
        Authorization: `Bearer ${getAuthToken() || ""}`,
        Accept: "application/json"
      }
    }
  });

  return echoInstance;
}

export function resetEcho() {
  if (echoInstance) {
    echoInstance.disconnect();
    echoInstance = null;
  }
}

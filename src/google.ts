import type { defaults, Look } from "../config";
import { api } from "./util";

export type Draft = {
  page: string;
  resume: string;
  gift: typeof defaults;
  message: string;
  sender: string;
  name: string;
  look: Look;
  claim: string;
  member: number;
};
const key = "majlis:google-return";
type Pending = {
  path: string;
  state: string;
  expires: number;
  draft?: Draft;
  error?: string;
};
export const sameTab = location.origin === "https://majlisjzl.vercel.app";

function read(): Pending | undefined {
  try {
    const p = JSON.parse(sessionStorage.getItem(key) || "null");
    if (
      p?.expires > Date.now() &&
      typeof p.state === "string" &&
      /^\/(?:m\/[0-9a-f]{32}|store|how|privacy)?$/.test(p.path)
    )
      return p;
    sessionStorage.removeItem(key);
  } catch {}
}
export async function startGoogle(client: string, draft?: Draft) {
  const state = crypto.randomUUID();
  const { nonce } = await api("nonce", {});
  const pending: Pending = {
    path: location.pathname,
    state,
    draft,
    expires: Date.now() + 600000,
  };
  try {
    sessionStorage.setItem(key, JSON.stringify(pending));
  } catch {
    throw Error("اسمح بتخزين بيانات الموقع في المتصفح وجرّب مرة ثانية");
  }
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.search = new URLSearchParams({
    client_id: client,
    redirect_uri: location.origin + "/api/google",
    response_type: "id_token",
    scope: "openid email",
    nonce,
    state,
    prompt: "select_account",
  }).toString();
  location.assign(url.href);
}

export async function finishGoogle() {
  const result = new URLSearchParams(location.hash.slice(1));
  history.replaceState(null, "", "/api/google");
  const pending = read();
  if (!pending || result.get("state") !== pending.state) {
    location.replace("/#signin-expired");
    return;
  }
  const credential = result.get("id_token");
  try {
    if (!credential) throw Error("ما اكتمل تسجيل الدخول. جرّب مرة ثانية.");
    await api("login", { credential });
  } catch (e) {
    pending.error = (e as Error).message;
  }
  // Carry the short-lived draft only in the initiating tab. No token is persisted.
  pending.state = crypto.randomUUID();
  sessionStorage.setItem(key, JSON.stringify(pending));
  location.replace(pending.path + "#continue=" + pending.state);
}
export function resumeGoogle() {
  if (location.hash === "#signin-expired") {
    history.replaceState(null, "", location.pathname);
    return {
      error: "انتهت مهلة تسجيل الدخول. جرّب مرة ثانية.",
      draft: undefined,
    };
  }
  if (!location.hash.startsWith("#continue=")) return;
  const state = location.hash.slice(10);
  history.replaceState(null, "", location.pathname);
  const p = read();
  if (p?.state !== state || p.path !== location.pathname) return;
  sessionStorage.removeItem(key);
  return p;
}

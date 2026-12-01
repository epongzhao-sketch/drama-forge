import type { CookieOptions } from "hono/utils/cookie";

export function isLocalhost(headers: Headers): boolean {
  const host = headers.get("host") || "";
  return host.startsWith("localhost:") || host.startsWith("127.0.0.1:");
}

export function getSessionCookieOptions(headers: Headers): CookieOptions {
  const localhost = isLocalhost(headers);

  return {
    httpOnly: true,
    path: "/",
    // Lax 即可：OAuth 回跳是顶层导航 GET（Lax 放行），tRPC/上传全是同站 fetch。
    // None 只在需要跨站 iframe 内携带会话时才必要——当前无此场景，收紧减少 CSRF 面。
    sameSite: "Lax",
    secure: !localhost,
  };
}

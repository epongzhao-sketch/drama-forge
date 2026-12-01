export const Session = {
  cookieName: "kimi_sid",
  maxAgeMs: 365 * 24 * 60 * 60 * 1000,
} as const;

/** OAuth 登录起点的 CSRF 防护：state 随机 nonce 写短寿命 httpOnly cookie，回调强制比对 */
export const OAuth = {
  stateCookieName: "df_oauth_state",
  stateMaxAgeS: 600,
} as const;

export const ErrorMessages = {
  unauthenticated: "Authentication required",
  insufficientRole: "Insufficient permissions",
} as const;

export const Paths = {
  login: "/login",
  oauthCallback: "/api/oauth/callback",
} as const;

import jwt from "jsonwebtoken";

export const getCookieName = () => process.env.COOKIE_NAME || "lumio_token";

const getJwtSecret = () => {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.trim().length < 16) {
    throw new Error("JWT_SECRET must be defined in server/.env (at least 16 characters)");
  }
  return secret;
};

const parseExpiresInToMs = (value = "7d") => {
  const raw = String(value).trim();
  const match = raw.match(/^(\d+)([smhd])$/i);
  if (!match) {
    const asNumber = Number(raw);
    return Number.isFinite(asNumber) && asNumber > 0
      ? asNumber * 1000
      : 7 * 24 * 60 * 60 * 1000;
  }

  const amount = Number(match[1]);
  const unit = match[2].toLowerCase();
  const multipliers = {
    s: 1000,
    m: 60 * 1000,
    h: 60 * 60 * 1000,
    d: 24 * 60 * 60 * 1000,
  };
  return amount * multipliers[unit];
};

export const signAuthToken = (userId) => {
  const expiresIn = process.env.JWT_EXPIRES_IN || "7d";
  return jwt.sign({ id: userId.toString() }, getJwtSecret(), { expiresIn });
};

export const verifyAuthToken = (token) => jwt.verify(token, getJwtSecret());

export const getAuthCookieOptions = () => {
  const isProduction = process.env.NODE_ENV === "production";
  const maxAge = parseExpiresInToMs(process.env.JWT_EXPIRES_IN || "7d");

  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? "none" : "lax",
    maxAge,
    path: "/",
  };
};

export const setAuthCookie = (res, token) => {
  res.cookie(getCookieName(), token, getAuthCookieOptions());
};

export const clearAuthCookie = (res) => {
  const { maxAge: _maxAge, ...baseOptions } = getAuthCookieOptions();
  res.clearCookie(getCookieName(), baseOptions);
};

export const extractTokenFromRequest = (req) => {
  const cookieToken = req.cookies?.[getCookieName()];
  if (cookieToken && typeof cookieToken === "string") {
    return cookieToken;
  }

  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    const bearer = authHeader.slice(7).trim();
    if (bearer) return bearer;
  }

  return null;
};

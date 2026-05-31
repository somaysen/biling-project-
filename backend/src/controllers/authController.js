import { loginUser, logoutUser, refreshUserSession, registerUser } from "../services/authService.js";
import config from "../config/environment.js";

function parseDurationToMs(value) {
    if (typeof value === "number") {
        return value;
    }

    const match = String(value).trim().match(/^(\d+)(ms|s|m|h|d)?$/i);
    if (!match) {
        return 15 * 60 * 1000;
    }

    const amount = Number(match[1]);
    const unit = (match[2] || "ms").toLowerCase();
    const unitMap = {
        ms: 1,
        s: 1000,
        m: 60 * 1000,
        h: 60 * 60 * 1000,
        d: 24 * 60 * 60 * 1000
    };

    return amount * unitMap[unit];
}

function buildRequestMeta(req) {
    return {
        userAgent: req.headers["user-agent"] || "",
        ipAddress: req.ip || req.socket?.remoteAddress || ""
    };
}

function getCookieOptions() {
    const isProduction = config.NODE_ENV === "production";

    return {
        accessToken: {
            httpOnly: true,
            sameSite: "lax",
            secure: isProduction,
            maxAge: parseDurationToMs(config.JWT_EXPIRES_IN)
        },
        sessionToken: {
            httpOnly: true,
            signed: true,
            sameSite: "lax",
            secure: isProduction,
            maxAge: config.SESSION_EXPIRES_IN_DAYS * 24 * 60 * 60 * 1000
        }
    };
}

function setAuthCookies(res, authPayload) {
    const cookieOptions = getCookieOptions();

    res.cookie("accessToken", authPayload.accessToken, cookieOptions.accessToken);
    res.cookie("sessionToken", authPayload.sessionToken, cookieOptions.sessionToken);
}

function clearAuthCookies(res) {
    const cookieOptions = getCookieOptions();

    res.clearCookie("accessToken", {
        httpOnly: true,
        sameSite: cookieOptions.accessToken.sameSite,
        secure: cookieOptions.accessToken.secure
    });
    res.clearCookie("sessionToken", {
        httpOnly: true,
        signed: true,
        sameSite: cookieOptions.sessionToken.sameSite,
        secure: cookieOptions.sessionToken.secure
    });
}

async function register(req, res, next) {
    const result = await registerUser(req.body, buildRequestMeta(req));
    setAuthCookies(res, result);
    return res.status(201).json(result);
}

async function login(req, res, next) {
    const result = await loginUser(req.body, buildRequestMeta(req));
    setAuthCookies(res, result);
    return res.status(200).json(result);
}

async function refreshSession(req, res, next) {
    const sessionToken = req.headers["x-session-token"] || req.signedCookies?.sessionToken || req.cookies?.sessionToken;
    const result = await refreshUserSession(sessionToken);
    setAuthCookies(res, result);
    return res.status(200).json(result);
}

async function logout(req, res, next) {
    const sessionToken = req.headers["x-session-token"] || req.signedCookies?.sessionToken || req.cookies?.sessionToken;
    await logoutUser(sessionToken);
    clearAuthCookies(res);
    return res.status(200).json({ message: "Logged out successfully" });
}

export { login, logout, refreshSession, register };

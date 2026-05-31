import crypto from "crypto";
import jwt from "jsonwebtoken";
import User from "../models/userModel.js";
import Session from "../models/sessionModel.js";
import Role from "../models/roleModel.js";
import config from "../config/environment.js";
import { AppError } from "../utils/appError.js";

function createAccessToken(user, sessionId) {
    return jwt.sign(
        {
            sub: user._id.toString(),
            sessionId,
            roleId: user.role._id.toString(),
            roleName: user.role.name,
            email: user.email
        },
        config.JWT_SECRET,
        { expiresIn: config.JWT_EXPIRES_IN }
    );
}

function createSessionToken() {
    return crypto.randomBytes(48).toString("hex");
}

function getSessionExpiryDate() {
    return new Date(Date.now() + config.SESSION_EXPIRES_IN_DAYS * 24 * 60 * 60 * 1000);
}

async function createUserSession(user, meta = {}) {
    const rawSessionToken = createSessionToken();
    const session = await Session.create({
        userId: user._id,
        tokenHash: Session.hashToken(rawSessionToken),
        userAgent: meta.userAgent || "",
        ipAddress: meta.ipAddress || "",
        expiresAt: getSessionExpiryDate()
    });

    const accessToken = createAccessToken(user, session._id.toString());

    return {
        accessToken,
        sessionToken: rawSessionToken,
        session: {
            id: session._id,
            expiresAt: session.expiresAt
        }
    };
}

function normalizeUserPayload(user) {
    return {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role
            ? {
                id: user.role._id,
                name: user.role.name
            }
            : null,
        lastLoginAt: user.lastLoginAt
    };
}

async function registerUser(payload, meta) {
    const { name, email, password, roleId } = payload;

    if (!name || !email || !password) {
        throw new AppError("Name, email and password are required", 400);
    }

    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
        throw new AppError("User already exists", 409);
    }

    const role = await resolveRole({ roleId, defaultName: "User" });

    const user = await User.create({
        name,
        email,
        password,
        roleId: role._id
    });

    await user.populate("roleId");
    user.role = user.roleId;

    const auth = await createUserSession(user, meta);

    return {
        ...auth,
        user: normalizeUserPayload(user)
    };
}

async function loginUser(payload, meta) {
    const { email, password } = payload;

    if (!email || !password) {
        throw new AppError("Email and password are required", 400);
    }

    const user = await User.findOne({ email: email.toLowerCase(), isActive: true })
        .select("+password")
        .populate("roleId");
    if (!user || !user.comparePassword(password)) {
        throw new AppError("Invalid email or password", 401);
    }

    user.lastLoginAt = new Date();
    await user.save();
    user.role = user.roleId;

    const auth = await createUserSession(user, meta);

    return {
        ...auth,
        user: normalizeUserPayload(user)
    };
}

async function refreshUserSession(sessionToken) {
    if (!sessionToken) {
        throw new AppError("Session token is required", 401);
    }

    const session = await Session.findOne({
        tokenHash: Session.hashToken(sessionToken),
        isRevoked: false,
        expiresAt: { $gt: new Date() }
    });

    if (!session) {
        throw new AppError("Session is invalid or expired", 401);
    }

    const user = await User.findById(session.userId).populate("roleId");
    if (!user || !user.isActive) {
        throw new AppError("User not found or inactive", 401);
    }

    session.lastUsedAt = new Date();
    session.expiresAt = getSessionExpiryDate();
    await session.save();
    user.role = user.roleId;

    return {
        accessToken: createAccessToken(user, session._id.toString()),
        sessionToken,
        session: {
            id: session._id,
            expiresAt: session.expiresAt
        },
        user: normalizeUserPayload(user)
    };
}

async function logoutUser(sessionToken) {
    if (!sessionToken) {
        throw new AppError("Session token is required", 400);
    }

    const session = await Session.findOne({
        tokenHash: Session.hashToken(sessionToken),
        isRevoked: false
    });

    if (!session) {
        throw new AppError("Session not found", 404);
    }

    session.isRevoked = true;
    await session.save();
}

async function resolveRole({ roleId, defaultName }) {
    if (roleId) {
        const role = await Role.findById(roleId);
        if (!role) {
            throw new AppError("Invalid role id provided", 400);
        }
        return role;
    }

    const role = await Role.findOne({ name: defaultName });
    if (!role) {
        throw new AppError("Invalid role provided", 400);
    }

    return role;
}

export { createAccessToken, loginUser, logoutUser, refreshUserSession, registerUser };

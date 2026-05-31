import jwt from "jsonwebtoken";
import User from "../models/userModel.js";
import Session from "../models/sessionModel.js";
import Role from "../models/roleModel.js";
import config from "../config/environment.js";
import { AppError } from "../utils/appError.js";

async function protect(req, res, next) {
    try {
        const authHeader = req.headers.authorization;
        const cookieToken = req.cookies?.accessToken;
        const bearerToken = authHeader && authHeader.startsWith("Bearer ")
            ? authHeader.split(" ")[1]
            : null;
        const token = bearerToken || cookieToken;

        if (!token) {
            throw new AppError("Authentication required", 401);
        }

        const decoded = jwt.verify(token, config.JWT_SECRET);
        const session = await Session.findOne({
            _id: decoded.sessionId,
            isRevoked: false,
            expiresAt: { $gt: new Date() }
        });

        if (!session) {
            throw new AppError("Session is invalid or expired", 401);
        }

        const user = await User.findById(decoded.sub).populate("roleId");

        if (!user || !user.isActive) {
            throw new AppError("User not found or inactive", 401);
        }

        session.lastUsedAt = new Date();
        await session.save();

        req.user = {
            id: user._id.toString(),
            roleId: user.roleId?._id?.toString(),
            roleName: user.roleId?.name,
            email: user.email,
            sessionId: session._id.toString()
        };

        next();
    } catch (error) {
        next(error);
    }
}

function authorize(...roles) {
    return async (req, res, next) => {
        const allowedRoles = await Role.find({ name: { $in: roles } }).select("_id");
        const allowedRoleIds = allowedRoles.map((role) => role._id.toString());

        if (!req.user || !allowedRoleIds.includes(req.user.roleId)) {
            return next(new AppError("Access denied", 403));
        }

        return next();
    };
}

export { authorize, protect };

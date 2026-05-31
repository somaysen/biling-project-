import { getUserProfile, listUsersWithRoleSummary } from "../services/userService.js";
import { AppError } from "../utils/appError.js";

async function getMe(req, res, next) {
    try {
        const profile = await getUserProfile(req.user.id);
        if (!profile) {
            throw new AppError("User not found", 404);
        }

        res.status(200).json({ user: profile });
    } catch (error) {
        next(error);
    }
}

async function getUsers(req, res, next) {
    try {
        const result = await listUsersWithRoleSummary();
        res.status(200).json(result);
    } catch (error) {
        next(error);
    }
}

export { getMe, getUsers };

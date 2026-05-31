import mongoose from "mongoose";
import User from "../models/userModel.js";

async function listUsersWithRoleSummary() {
    const users = await User.aggregate([
        {
            $match: {
                isActive: true
            }
        },
        {
            $lookup: {
                from: "roles",
                localField: "roleId",
                foreignField: "_id",
                as: "role"
            }
        },
        {
            $unwind: "$role"
        },
        {
            $facet: {
                users: [
                    {
                        $project: {
                            password: 0
                        }
                    },
                    {
                        $sort: {
                            "role.name": 1,
                            createdAt: -1
                        }
                    }
                ],
                roleSummary: [
                    {
                        $group: {
                            _id: {
                                roleId: "$role._id",
                                name: "$role.name"
                            },
                            totalUsers: { $sum: 1 },
                            lastLoginAt: { $max: "$lastLoginAt" }
                        }
                    },
                    {
                        $project: {
                            _id: 0,
                            role: {
                                id: "$_id.roleId",
                                name: "$_id.name"
                            },
                            totalUsers: 1,
                            lastLoginAt: 1
                        }
                    },
                    {
                        $sort: {
                            "role.name": 1
                        }
                    }
                ],
                totals: [
                    {
                        $group: {
                            _id: null,
                            totalUsers: { $sum: 1 },
                            activeToday: {
                                $sum: {
                                    $cond: [
                                        {
                                            $gte: [
                                                "$lastLoginAt",
                                                new Date(Date.now() - 24 * 60 * 60 * 1000)
                                            ]
                                        },
                                        1,
                                        0
                                    ]
                                }
                            }
                        }
                    },
                    {
                        $project: {
                            _id: 0
                        }
                    }
                ]
            }
        }
    ]);

    return users[0] ?? { users: [], roleSummary: [], totals: [] };
}

async function getUserProfile(userId) {
    const [profile] = await User.aggregate([
        {
            $match: {
                _id: new mongoose.Types.ObjectId(userId),
                isActive: true
            }
        },
        {
            $lookup: {
                from: "roles",
                localField: "roleId",
                foreignField: "_id",
                as: "role"
            }
        },
        {
            $unwind: "$role"
        },
        {
            $project: {
                password: 0
            }
        }
    ]);

    return profile ?? null;
}

export { getUserProfile, listUsersWithRoleSummary };

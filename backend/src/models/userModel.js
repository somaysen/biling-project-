import crypto from "crypto";
import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true
        },
        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true
        },
        password: {
            type: String,
            required: true,
            select: false
        },
        roleId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Role",
            required: true,
            index: true
        },
        isActive: {
            type: Boolean,
            default: true
        },
        lastLoginAt: {
            type: Date,
            default: null
        }
    },
    {
        timestamps: true
    }
);

function hashPassword(password) {
    return crypto.createHash("sha256").update(password).digest("hex");
}

userSchema.pre("save", function savePassword() {
    if (!this.isModified("password")) {
        return;
    }

    this.password = hashPassword(this.password);
});

userSchema.methods.comparePassword = function comparePassword(candidatePassword) {
    return this.password === hashPassword(candidatePassword);
};

const User = mongoose.model("User", userSchema);

export default User;


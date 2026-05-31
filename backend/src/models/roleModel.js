import mongoose from "mongoose";

const defaultRoles = [
    { name: "User" },
    { name: "cashier"},
    { name: "Customer Care" },
    { name: "Officer" },
    { name : "GRN" },
    { name : "GRN Master"},
    { name: "Manager" },
    { name: "Super Manager" },
    { name: "Developer" },
    { name: "Master Developer" },
    { name: "Admin" },
    { name: "Super Admin" }
];

const roleSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            unique: true,
            trim: true
        },
        description: {
            type: String,
            default: ""
        }
    },
    {
        timestamps: true
    }
);

roleSchema.statics.defaultRoles = defaultRoles;

roleSchema.statics.ensureSystemRoles = async function ensureSystemRoles() {
    await Promise.all(
        defaultRoles.map((role) =>
            this.updateOne(
                { name: role.name },
                { $setOnInsert: role },
                { upsert: true }
            )
        )
    );
};

const Role = mongoose.model("Role", roleSchema);

export default Role;

const mongoose = require("mongoose");
const mongoosePaginate = require("mongoose-paginate-v2");

const roleSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            unique: true,
            trim: true,
        },
        status: {
            type: Boolean,
            required: true,
            default: true,
        },
        permissions: [
            {
                type: mongoose.Types.ObjectId,
                ref: "Permission",
            },
        ],
    },
    {
        timestamps: true,
    }
);

roleSchema.plugin(mongoosePaginate);
const Role = mongoose.model("Role", roleSchema);

module.exports = Role;

const mongoose = require("mongoose");
const mongoosePaginate = require("mongoose-paginate-v2");

const permissionSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true,
        },
        slug: {
            type: String,
            required: true,
            unique: true,
            trim: true,
            index: true,
        },
        status: {
            type: String,
            required: true,
            default: "active",
            enum: ["active", "inactive"],
        },
    },
    {
        timestamps: true,
    }
);

permissionSchema.plugin(mongoosePaginate);
const Permission = mongoose.model("Permission", permissionSchema);

module.exports = Permission;

const mongoose = require("mongoose");
const mongoosePaginate = require("mongoose-paginate-v2");

const tagSchema = new mongoose.Schema(
    {
        slug: {
            type: String,
            required: true,
            unique: true,
            trim: true,
            lowercase: true,
        },
        name: {
            type: String,
            required: true,
            trim: true,
        },
        color: {
            type: String,
            enum: [
                "primary",
                "secondary",
                "success",
                "info",
                "warning",
                "danger",
                "focus",
                "alternate",
                "dark",
            ],
            default: "primary",
            required: true,
        },
        isOn: {
            type: Boolean,
            default: false,
        },
    },
    {
        timestamps: true,
    }
);

tagSchema.plugin(mongoosePaginate);
const Tag = mongoose.model("Tag", tagSchema);

module.exports = Tag;

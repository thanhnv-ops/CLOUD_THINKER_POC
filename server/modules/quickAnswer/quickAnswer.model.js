const mongoose = require("mongoose");
const mongoosePaginate = require("mongoose-paginate-v2");

const quickAnswerSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: true,
            trim: true,
        },
        content: {
            type: String,
            required: true,
            trim: true,
        },
    },
    {
        timestamps: true,
    }
);

quickAnswerSchema.plugin(mongoosePaginate);
const QuickAnswer = mongoose.model("QuickAnswer", quickAnswerSchema);

module.exports = QuickAnswer;

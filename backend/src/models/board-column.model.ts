import type {BoardColumnType} from "@/types/board.js";
import mongoose, {Model, Schema} from "mongoose";

const BoardColumnSchema = new Schema<BoardColumnType>(
    {
        boardId: {
            type: String,
            required: true,
        },
        title: {
            type: String,
            required: true,
        },
        status: {
            type: String,
            enum: ["backlog", "task", "inProgress", "QA", "completed"],
            required: true,
        },
        cards: {
            type: [String],
            default: [],
        },
        position: {
            type: Number,
            default: 0,
        },
    },
    {
        timestamps: true,
        versionKey: false,
    },
);

BoardColumnSchema.index({boardId: 1, position: 1});

export const BoardColumnModel: Model<BoardColumnType> =
    mongoose.models.BoardColumn ??
    mongoose.model<BoardColumnType>("BoardColumn", BoardColumnSchema);
import {BOARD_COLUMN_STATUSES, type BoardColumnType} from "@/types/board.js";
import mongoose, {Model, Schema} from "mongoose";
import {tenantQueryPlugin} from "@/plugin/tenantQueryPlugin.js";

const BoardColumnSchema = new Schema<BoardColumnType>(
    {
        tenant: {
            type: Schema.Types.ObjectId,
            ref: "Tenant",
            required: true,
        },
        boardId: {
            type: Schema.Types.ObjectId,
            ref: "Board",
            required: true,
        },
        title: {
            type: String,
            required: true,
            trim: true,
        },
        status: {
            type: String,
            enum: BOARD_COLUMN_STATUSES,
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

BoardColumnSchema.index({tenant: 1, boardId: 1, position: 1});
BoardColumnSchema.index({tenant: 1, boardId: 1, status: 1}, {unique: true});

BoardColumnSchema.plugin(tenantQueryPlugin);

export const BoardColumnModel: Model<BoardColumnType> =
    mongoose.models.BoardColumn ??
    mongoose.model<BoardColumnType>("BoardColumn", BoardColumnSchema);

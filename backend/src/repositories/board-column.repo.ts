import BoardColumnModel from "@/models/board-column.model.js";
import type {BoardColumnType} from "@/types/board.js";
import type {ClientSession} from "mongoose";

export const bulkCreateColumns = async (
    boardId: string,
    columns: BoardColumnType[],
    session?: ClientSession,
): Promise<BoardColumnType[]> => {
    if (session) {
        const [newColumns] = await BoardColumnModel.create(columns, {session});
        return [newColumns] as BoardColumnType[];
    }

    const newColumns = await BoardModel.bulkCreateColumns(boardId, columns);
    return newColumns;
};

export const findColumnsByBoard = async (boardId: string): Promise<BoardColumnType[]> => {
    return await BoardColumnModel.find({boardId}).sort({position: 1}).exec();
};

export const findColumnById = async (columnId: string): Promise<BoardColumnType | null> => {
    return await BoardColumnModel.findById(columnId).exec();
};

export const updateColumn = async (
    columnId: string,
    data: Partial<BoardColumnType>,
): Promise<BoardColumnType | null> => {
    return await BoardColumnModel.findByIdAndUpdate(columnId, data, {
        returnDocument: "after",
        new: true,
    }).exec();
};

export const deleteColumn = async (columnId: string): Promise<BoardColumnType | null> => {
    return await BoardColumnModel.findByIdAndDelete(columnId).exec();
};
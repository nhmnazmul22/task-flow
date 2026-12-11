import BoardModel from "@/models/board.model.js";
import type {BoardType, BoardColumnType} from "@/types/board.js";
import type {ClientSession} from "mongoose";

export const createBoard = async (
    data: BoardType,
    session?: ClientSession,
): Promise<BoardType | null> => {
    let board: BoardType | null = null;

    if (session) {
        const [newBoard] = await BoardModel.create([data], {session});
        board = newBoard as BoardType;
    } else {
        board = await BoardModel.create(data);
    }

    return board;
};

export const findBoardByQuery = async (
    query: Record<string, string>,
): Promise<BoardType | null> => {
    return await BoardModel.findOne(query).exec();
};

export const findBoardByWorkspace = async (workspaceId: string): Promise<BoardType[] | []> => {
    return await BoardModel.find({workspaceId}).exec();
};

export const findBoardById = async (id: string): Promise<BoardType | null> => {
    return await BoardModel.findById(id).exec();
};

export const updateBoard = async (
    boardId: string,
    data: Partial<BoardType>,
): Promise<BoardType | null> => {
    return await BoardModel.findByIdAndUpdate(boardId, data, {
        returnDocument: "after",
        new: true,
    }).exec();
};

export const deleteBoard = async (boardId: string): Promise<BoardType | null> => {
    return await BoardModel.findByIdAndDelete(boardId).exec();
};

export const columnsOrder = async (
    boardId: string,
    columnIds: string[],
): Promise<BoardType | null> => {
    return await BoardModel.findByIdAndUpdate(
        boardId,
        {columns: columnIds},
        {new: true},
    ).exec();
};
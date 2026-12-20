import BoardModel from "@/models/board.model.js";
import type {BoardDocument, BoardType} from "@/types/board.js";
import type {ClientSession} from "mongoose";

export const createBoard = async (
    data: BoardType,
    session?: ClientSession,
): Promise<BoardDocument | null> => {
    if (session) {
        const [board] = await BoardModel.create([data], {session});
        return board as BoardDocument;
    }

    return await BoardModel.create(data);
};

export const findBoardByQuery = async (
    query: Record<string, string>,
): Promise<BoardDocument | null> => {
    return await BoardModel.findOne(query).exec();
};

export const findBoardsByWorkspace = async (
    workspaceId: string,
): Promise<BoardDocument[]> => {
    return await BoardModel.find({workspaceId}).sort({createdAt: 1}).exec();
};

export const findBoardsByProject = async (
    workspaceId: string,
    projectId: string,
): Promise<BoardDocument[]> => {
    return await BoardModel.find({workspaceId, projectId}).sort({createdAt: 1}).exec();
};

export const findBoardsByIds = async (
    ids: string[],
): Promise<BoardDocument[]> => {
    if (ids.length === 0) {
        return [];
    }

    return await BoardModel.find({_id: {$in: ids}}).exec();
};

export const findBoardById = async (id: string): Promise<BoardDocument | null> => {
    return await BoardModel.findById(id).exec();
};

export const updateBoard = async (
    boardId: string,
    data: Partial<BoardType>,
): Promise<BoardDocument | null> => {
    return await BoardModel.findByIdAndUpdate(boardId, data, {
        returnDocument: "after",
        new: true,
    }).exec();
};

export const deleteBoard = async (boardId: string): Promise<BoardDocument | null> => {
    return await BoardModel.findByIdAndDelete(boardId).exec();
};

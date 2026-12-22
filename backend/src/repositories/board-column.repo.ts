import {BoardColumnModel} from "@/models/board-column.model.js";
import {getTenantId} from "@/lib/asyncStore.js";
import type {BoardColumnDocument, BoardColumnType} from "@/types/board.js";
import type {ClientSession} from "mongoose";

export const createColumns = async (
    columns: BoardColumnType[],
    session?: ClientSession,
): Promise<BoardColumnDocument[]> => {
    if (session) {
        return await BoardColumnModel.create(columns, {session});
    }

    return await BoardColumnModel.create(columns);
};

export const findColumnsByBoard = async (
    boardId: string,
): Promise<BoardColumnDocument[]> => {
    return await BoardColumnModel.find({boardId}).sort({position: 1}).exec();
};

export const findColumnByQuery = async (
    query: Record<string, string>,
): Promise<BoardColumnDocument | null> => {
    return await BoardColumnModel.findOne(query).exec();
};

export const findColumnById = async (
    columnId: string,
): Promise<BoardColumnDocument | null> => {
    return await BoardColumnModel.findById(columnId).exec();
};

export const updateColumn = async (
    columnId: string,
    data: Partial<BoardColumnType>,
): Promise<BoardColumnDocument | null> => {
    return await BoardColumnModel.findByIdAndUpdate(columnId, data, {
        returnDocument: "after",
        new: true,
    }).exec();
};

export const deleteColumn = async (
    columnId: string,
): Promise<BoardColumnDocument | null> => {
    return await BoardColumnModel.findByIdAndDelete(columnId).exec();
};

export const deleteColumnsByBoard = async (boardId: string): Promise<void> => {
    await BoardColumnModel.deleteMany({boardId, tenant: getTenantId()});
};

export const addCardToColumn = async (
    columnId: string,
    cardId: string,
): Promise<BoardColumnDocument | null> => {
    return await BoardColumnModel.findByIdAndUpdate(
        columnId,
        {$addToSet: {cards: cardId}},
        {returnDocument: "after"},
    ).exec();
};

export const removeCardFromColumn = async (
    columnId: string,
    cardId: string,
): Promise<BoardColumnDocument | null> => {
    return await BoardColumnModel.findByIdAndUpdate(
        columnId,
        {$pull: {cards: cardId}},
        {returnDocument: "after"},
    ).exec();
};

export const setColumnCards = async (
    columnId: string,
    cardIds: string[],
): Promise<BoardColumnDocument | null> => {
    return await BoardColumnModel.findByIdAndUpdate(
        columnId,
        {$set: {cards: cardIds}},
        {returnDocument: "after"},
    ).exec();
};

export const reorderColumns = async (
    boardId: string,
    columnIds: string[],
): Promise<BoardColumnDocument[]> => {
    const tenant = getTenantId();

    await BoardColumnModel.bulkWrite(
        columnIds.map((columnId, position) => ({
            updateOne: {
                filter: {_id: columnId, boardId, tenant},
                update: {$set: {position}},
            },
        })),
    );

    return await findColumnsByBoard(boardId);
};

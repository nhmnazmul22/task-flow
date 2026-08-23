import WorkspaceModel from "@/models/workspace.model.js";
import type {WorkspaceDocument, WorkspaceType} from "@/types/workspace.js";
import type {ClientSession} from "mongoose";
import type {updateWorkspacePayloadType} from "@/validations/workspace.validation.js";


export const findAllWorkspaces = async (): Promise<WorkspaceDocument[] | []> => {
    return await WorkspaceModel.find();
}

export const createWorkspace = async (
    data: WorkspaceType,
    session?: ClientSession,
): Promise<WorkspaceDocument | null> => {
    let workspace: WorkspaceDocument | null = null;

    if (session) {
        const [newWorkspace] = await WorkspaceModel.create([data], {session});
        workspace = newWorkspace as WorkspaceDocument;
    } else {
        workspace = await WorkspaceModel.create(data);
    }

    return workspace;
};


export const updateWorkspace =
    async (workspaceId: string, data: updateWorkspacePayloadType): Promise<WorkspaceDocument | null> => {
        return await WorkspaceModel.findByIdAndUpdate(workspaceId, data, {
            returnDocument: 'after',
            new: true,
        })
    };


export const findWorkspaceByQuery =
    async (query: Record<string, string>): Promise<WorkspaceDocument | null> => {
        return await WorkspaceModel.findOne(query)
            .exec();
    };

export const deleteWorkspace =
    async (workspaceId: string) => {
        return await WorkspaceModel.findByIdAndDelete(workspaceId)
    }
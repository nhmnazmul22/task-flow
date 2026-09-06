import WorkspaceMemberModel from "@/models/workspaceMember.model.js";
import type {WorkspaceMemberDocument, WorkspaceMemberType} from "@/types/workspace.js";
import {WorkspaceMemberRoleEnum} from "@/types/workspace.js";
import {createUser} from "@/tests/factory/auth.factory.js";
import {createNewWorkspace} from "@/tests/factory/workspace.factory.js";
import {tenantContext} from "@/lib/asyncStore.js";
import mongoose from "mongoose";

type WorkspaceMemberFactoryData = Partial<WorkspaceMemberType> & {
    tenantId?: string;
};

export const createNewWorkspaceMember = async (
    data?: WorkspaceMemberFactoryData,
): Promise<WorkspaceMemberDocument> => {
    const user = data?.userId ? null : await createUser();
    const tenant = data?.tenant ?? data?.tenantId;

    const workspace =
        data?.workspaceId && tenant
            ? null
            : await createNewWorkspace();

    const memberData = {
        tenant: (tenant ?? workspace?.tenant?.toString()) as string,
        workspaceId: (data?.workspaceId ?? workspace?._id?.toString()) as string,
        userId: (data?.userId ?? user?._id?.toString()) as string,
        role: data?.role ?? WorkspaceMemberRoleEnum.MEMBER,
    };

    return await tenantContext.run(
        {
            tenantId: memberData.tenant as string,
            userId: memberData.userId as string,
        },
        async () => WorkspaceMemberModel.create(memberData),
    );
}

export const findWorkspaceMemberById = async (id: string) => {
    return await WorkspaceMemberModel.findById(id).exec();
}

export const findWorkspaceMemberByQuery = async (query: Record<string, string>) => {
    const castQuery = {...query};

    for (const field of ["_id", "workspaceId", "userId", "tenant"]) {
        if (castQuery[field] && mongoose.isValidObjectId(castQuery[field])) {
            castQuery[field] = new mongoose.Types.ObjectId(castQuery[field]) as never;
        }
    }

    const document = await WorkspaceMemberModel.collection.findOne(castQuery);
    return document ? WorkspaceMemberModel.hydrate(document) : null;
}

export const createManyWorkspaceMembers = async (
    data?: WorkspaceMemberFactoryData,
    times: number = 3,
) => {
    const members = [];

    for (let i = 1; i <= times; i++) {
        const member = await createNewWorkspaceMember(data);
        members.push(member);
    }

    return members;
}

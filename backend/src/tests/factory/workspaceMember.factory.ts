import WorkspaceMemberModel from "@/models/workspaceMember.model.js";
import type {WorkspaceMemberDocument, WorkspaceMemberType} from "@/types/workspace.js";
import {WorkspaceMemberRoleEnum} from "@/types/workspace.js";
import {createUser} from "@/tests/factory/auth.factory.js";
import {createNewWorkspace} from "@/tests/factory/workspace.factory.js";
import {tenantContext} from "@/lib/asyncStore.js";

export const createNewWorkspaceMember = async (
    data?: Partial<WorkspaceMemberType>,
): Promise<WorkspaceMemberDocument> => {
    const user = data?.userId ? null : await createUser();

    const workspace =
        data?.workspaceId && data?.tenantId
            ? null
            : await createNewWorkspace();

    const memberData = {
        tenantId: (data?.tenantId ?? workspace?.tenant?.toString()) as string,
        workspaceId: (data?.workspaceId ?? workspace?._id?.toString()) as string,
        userId: (data?.userId ?? user?._id?.toString()) as string,
        role: data?.role ?? WorkspaceMemberRoleEnum.MEMBER,
    };

    return await tenantContext.run(
        {
            tenantId: memberData.tenantId as string,
            userId: memberData.userId as string,
        },
        async () => WorkspaceMemberModel.create(memberData),
    );
}

export const findWorkspaceMemberById = async (id: string) => {
    return await WorkspaceMemberModel.findById(id).exec();
}

export const findWorkspaceMemberByQuery = async (query: Record<string, string>) => {
    return await WorkspaceMemberModel.findOne(query).exec();
}

export const createManyWorkspaceMembers = async (
    data?: Partial<WorkspaceMemberType>,
    times: number = 3,
) => {
    const members = [];

    for (let i = 1; i <= times; i++) {
        const member = await createNewWorkspaceMember(data);
        members.push(member);
    }

    return members;
}

import WorkspaceModel from "@/models/workspace.model.js";
import type {WorkspaceType} from "@/types/workspace.js";
import {createUser} from "@/tests/factory/auth.factory.js";
import {tenantContext} from "@/lib/asyncStore.js";

export const createNewWorkspace = async (data?: Partial<WorkspaceType>) => {
    const user = await createUser();
    const workspaceData = {
        name: "Testing Workspace",
        slug: "testing-workspace",
        owner: user._id.toString(),
        tenant: user.tenantId?.toString() as string,
        ...data,
    };

    return await tenantContext.run(
        {
            tenantId: workspaceData.tenant as string,
            userId: workspaceData.owner as string,
        },
        async () => WorkspaceModel.create(workspaceData),
    );
}

export const findWorkspaceById = async (id: string, tenantId: string) => {
    return await tenantContext.run(
        {tenantId, userId: ""},
        async () => await WorkspaceModel.findById(id).exec(),
    );
}

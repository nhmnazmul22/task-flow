import mongoose from "mongoose";
import WorkspaceMemberModel from "@/models/workspaceMember.model.js";
import {WorkspaceMemberRoleEnum, type WorkspaceMemberType} from "@/types/workspace.js";
import {createUser} from "@/tests/factory/auth.factory.js";
import {createNewWorkspace} from "@/tests/factory/workspace.factory.js";
import {tenantContext} from "@/lib/asyncStore.js";

describe("WorkspaceMember model (collection) testing", () => {
    type MemberFixture = Omit<WorkspaceMemberType, "tenant" | "workspaceId" | "userId"> & {
        tenant: string;
        workspaceId: string;
        userId: string;
    };

    const buildBaseMemberData = async (): Promise<MemberFixture> => {
        const user = await createUser();
        const workspace = await createNewWorkspace();

        return {
            tenant: workspace.tenant.toString(),
            workspaceId: workspace._id.toString(),
            userId: user._id.toString(),
            role: WorkspaceMemberRoleEnum.MEMBER,
            isActive: true,
        };
    };

    const runWithTenantContext = async (tenantId: string, fn: () => Promise<void>) => {
        await tenantContext.run({tenantId, userId: ""}, fn);
    };

    it("creates a workspace member with timestamps", async () => {
        // Arrange
        const data = await buildBaseMemberData();

        // Act
        let member: any;
        await runWithTenantContext(data.tenant, async () => {
            member = await WorkspaceMemberModel.create(data);
        });

        // Assert
        expect(member._id).toBeDefined();
        expect(member.tenant.toString()).toBe(data.tenant);
        expect(member.workspaceId.toString()).toBe(data.workspaceId);
        expect(member.userId.toString()).toBe(data.userId);
        expect(member.createdAt).toBeDefined();
        expect(member.updatedAt).toBeDefined();
    });

    it("defaults the role to member when role is omitted", async () => {
        // Arrange
        const {role: _role, ...dataWithoutRole} = await buildBaseMemberData();

        // Act
        let member: any;
        await runWithTenantContext(dataWithoutRole.tenant, async () => {
            member = await WorkspaceMemberModel.create(
                dataWithoutRole as WorkspaceMemberType,
            );
        });

        // Assert
        expect(member.role).toBe(WorkspaceMemberRoleEnum.MEMBER);
    });

    it.each(Object.values(WorkspaceMemberRoleEnum))(
        "accepts the %s workspace member role",
        async (role) => {
            // Arrange
            const data = await buildBaseMemberData();

            // Act
            let member: any;
            await runWithTenantContext(data.tenant, async () => {
                member = await WorkspaceMemberModel.create({...data, role});
            });

            // Assert
            expect(member.role).toBe(role);
        },
    );

    it("rejects a role outside the allowed workspace member roles", async () => {
        // Arrange
        const data = await buildBaseMemberData();

        // Act + Assert
        await runWithTenantContext(data.tenant, async () => {
            await expect(
                WorkspaceMemberModel.create({
                    ...data,
                    role: "super_admin" as unknown as WorkspaceMemberRoleEnum,
                }),
            ).rejects.toThrow(/not a valid enum value|Validator failed/i);
        });
    });

    it("enforces a unique (workspaceId, userId) pair", async () => {
        // Arrange
        const data = await buildBaseMemberData();

        await runWithTenantContext(data.tenant, async () => {
            await WorkspaceMemberModel.create(data);
        });

        // Act + Assert
        await runWithTenantContext(data.tenant, async () => {
            await expect(
                WorkspaceMemberModel.create(data),
            ).rejects.toMatchObject({code: 11000});
        });
    });

    it("requires tenant, workspaceId and userId", async () => {
        // Arrange
        const data = await buildBaseMemberData();

        // Act + Assert
        await runWithTenantContext(data.tenant, async () => {
            const {tenant: _tenant, ...missingTenant} = data;
            await expect(
                WorkspaceMemberModel.create(missingTenant as WorkspaceMemberType),
            ).rejects.toThrow(mongoose.Error.ValidationError);
        });

        await runWithTenantContext(data.tenant, async () => {
            const {workspaceId: _workspaceId, ...missingWorkspace} = data;
            await expect(
                WorkspaceMemberModel.create(missingWorkspace as WorkspaceMemberType),
            ).rejects.toThrow(mongoose.Error.ValidationError);
        });

        await runWithTenantContext(data.tenant, async () => {
            const {userId: _userId, ...missingUser} = data;
            await expect(
                WorkspaceMemberModel.create(missingUser as WorkspaceMemberType),
            ).rejects.toThrow(mongoose.Error.ValidationError);
        });
    });
})

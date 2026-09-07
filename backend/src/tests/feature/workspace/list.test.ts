import {getAuth} from "@/tests/helpers/auth.js";
import request from "supertest";
import app from "@/app.js";
import ResponseStatus from "@/config/status.js";
import {createManyWorkspace, createNewWorkspace} from "@/tests/factory/workspace.factory.js";

describe("Workspace list features testing", () => {
        it('admin can get all workspaces with proper populate', async () => {
            const {authCookies, userInfo} = await getAuth();
            await createManyWorkspace({
                owner: userInfo._id.toString(),
                tenant: userInfo.tenantId as string,
            });

            const response = await request(app)
                .get("/workspaces")
                .set("Cookie", [authCookies])
                .send();

            expectResponse(response, ResponseStatus.SUCCESS);
            expect(response.body).toEqual(
                expect.objectContaining({
                    success: true,
                    message: "Workspaces retrieved successfully",
                    data: expect.any(Array),
                }),
            );
            expect(response.body.data).toHaveLength(5);
            expect(response.body.data[0]).toEqual(
                expect.objectContaining({
                    _id: expect.any(String),
                    tenant: expect.objectContaining({
                        _id: userInfo.tenantId?.toString(),
                        name: expect.any(String),
                    }),
                    name: expect.any(String),
                    slug: expect.any(String),
                    owner: expect.objectContaining({
                        _id: userInfo._id.toString(),
                        fullName: userInfo.fullName,
                        email: userInfo.email,
                    }),
                    createdAt: expect.any(String),
                    updatedAt: expect.any(String),
                }),
            );
        });

        it('only returns workspaces belonging to the authenticated tenant', async () => {
            const {authCookies, userInfo} = await getAuth();
            await createNewWorkspace();
            await createNewWorkspace();
            await createManyWorkspace({
                owner: userInfo._id.toString(),
                tenant: userInfo.tenantId as string,
            }, 3);

            const response = await request(app)
                .get("/workspaces")
                .set("Cookie", [authCookies])
                .send();

            expectResponse(response, ResponseStatus.SUCCESS);
            expect(response.body.data).toHaveLength(3);
            for (const workspace of response.body.data) {
                expect(workspace.tenant._id).toBe(userInfo.tenantId?.toString());
            }
        });

        it('returns an empty list when tenant has no workspaces', async () => {
            const {authCookies} = await getAuth();
            await createNewWorkspace();

            const response = await request(app)
                .get("/workspaces")
                .set("Cookie", [authCookies])
                .send();

            expectResponse(response, ResponseStatus.SUCCESS);
            expect(response.body.data).toEqual([]);
        });
});
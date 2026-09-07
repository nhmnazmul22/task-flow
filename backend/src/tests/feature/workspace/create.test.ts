import {getAuth} from "@/tests/helpers/auth.js";
import request from "supertest";
import app from "@/app.js";
import ResponseStatus from "@/config/status.js";
import {findWorkspaceById} from "@/tests/factory/workspace.factory.js";

describe("Workspace create features testing", () => {
        it("Admin can create a workspace", async () => {
            const {authCookies} = await getAuth();
            const response = await request(app)
                .post("/workspaces/create")
                .set("Cookie", [authCookies])
                .set("content-type", "application/json")
                .send({name: "testing workspace"});

            expectResponse(response, ResponseStatus.CREATED);
            expect(response.body).toHaveProperty("message", "Workspace created successfully");
        });

        it('Workspace create initial Workspace Member first time', async () => {
            const {authCookies} = await getAuth();
            const payload = {name: "testing workspace"};
            const response = await request(app)
                .post("/workspaces/create")
                .set("Cookie", [authCookies])
                .set("content-type", "application/json")
                .send(payload);

            expectResponse(response, ResponseStatus.CREATED);
            expect(response.body).toHaveProperty("message", "Workspace created successfully");
            const workspace = await findWorkspaceById(response.body.data._id, response.body.data.tenant);
            expect(workspace).not.toBeNull();
            expect(workspace?.name).toBe(payload.name);
        });

        it("rejects creation when name is missing", async () => {
            const {authCookies} = await getAuth();
            const response = await request(app)
                .post("/workspaces/create")
                .set("Cookie", [authCookies])
                .set("content-type", "application/json")
                .send({});

            expectResponse(response, ResponseStatus.BAD_REQUEST);
            expect(response.body).toEqual(expect.objectContaining({
                success: false,
                message: "Validation error",
                errors: expect.objectContaining({name: expect.any(Array)}),
            }));
        });

        it("rejects creation when name is blank (whitespace only)", async () => {
            const {authCookies} = await getAuth();
            const response = await request(app)
                .post("/workspaces/create")
                .set("Cookie", [authCookies])
                .set("content-type", "application/json")
                .send({name: "   "});

            expectResponse(response, ResponseStatus.BAD_REQUEST);
            expect(response.body.errors).toHaveProperty("name");
        });

        it("rejects creation with invalid slug format", async () => {
            const {authCookies} = await getAuth();
            const response = await request(app)
                .post("/workspaces/create")
                .set("Cookie", [authCookies])
                .set("content-type", "application/json")
                .send({name: "testing workspace", slug: "Invalid Slug!"});

            expectResponse(response, ResponseStatus.BAD_REQUEST);
            expect(response.body).toEqual(expect.objectContaining({
                success: false,
                message: "Validation error",
                errors: expect.objectContaining({slug: expect.any(Array)}),
            }));
        });

        it("creates workspace with provided valid slug and persists it", async () => {
            const {authCookies} = await getAuth();
            const payload = {name: "Custom Workspace", slug: "custom-workspace"};
            const response = await request(app)
                .post("/workspaces/create")
                .set("Cookie", [authCookies])
                .set("content-type", "application/json")
                .send(payload);

            expectResponse(response, ResponseStatus.CREATED);
            const workspace = await findWorkspaceById(response.body.data._id, response.body.data.tenant);
            expect(workspace?.slug).toBe(payload.slug);
        });
});
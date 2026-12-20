import request from "supertest";
import mongoose from "mongoose";
import app from "@/app.js";
import ResponseStatus from "@/config/status.js";
import TaskModel from "@/models/task.model.js";
import {tenantContext} from "@/lib/asyncStore.js";
import {getAuth} from "@/tests/helpers/auth.js";
import {createNewWorkspace} from "@/tests/factory/workspace.factory.js";

describe("Project boards and progress", () => {
    it("links boards to a project and counts their tasks", async () => {
        const {authCookies, userInfo} = await getAuth();
        const tenantId = userInfo.tenantId as string;
        const userId = userInfo._id.toString();
        const workspace = await createNewWorkspace({
            owner: userId,
            tenant: tenantId,
            slug: `project-boards-${Date.now()}`,
        });
        const workspaceId = workspace._id.toString();

        const projectResponse = await request(app)
            .post(`/workspaces/${workspaceId}/projects/create`)
            .set("Cookie", [authCookies])
            .set("content-type", "application/json")
            .send({
                name: "Progress project",
                slug: `progress-project-${Date.now()}`,
            });
        expectResponse(projectResponse, ResponseStatus.CREATED);

        const projectId = projectResponse.body.data._id as string;
        const boardResponse = await request(app)
            .post(`/workspaces/${workspaceId}/boards`)
            .set("Cookie", [authCookies])
            .set("content-type", "application/json")
            .send({name: "Progress board", projectId});
        expectResponse(boardResponse, ResponseStatus.CREATED);
        expect(boardResponse.body.data.projectId).toBe(projectId);

        const boardId = boardResponse.body.data._id as string;
        await tenantContext.run({tenantId, userId}, async () => {
            const taskData = {
                tenant: tenantId,
                workspaceId,
                boardId,
                columnId: new mongoose.Types.ObjectId().toString(),
                createdBy: userId,
            };

            await TaskModel.create([
                {...taskData, title: "Open task", status: "task"},
                {...taskData, title: "Done task", status: "completed"},
            ]);
        });

        const progressResponse = await request(app)
            .get(`/workspaces/${workspaceId}/projects/${projectId}/progress`)
            .set("Cookie", [authCookies]);

        expectResponse(progressResponse, ResponseStatus.SUCCESS);
        expect(progressResponse.body.data).toEqual({
            totalTasks: 2,
            completedTasks: 1,
        });
    });
});

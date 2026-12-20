import request from "supertest";
import app from "@/app.js";
import BoardModel from "@/models/board.model.js";
import TaskModel from "@/models/task.model.js";
import mongoose from "mongoose";
import ResponseStatus from "@/config/status.js";
import {tenantContext} from "@/lib/asyncStore.js";
import {getAuth} from "@/tests/helpers/auth.js";
import {createNewWorkspace} from "@/tests/factory/workspace.factory.js";

const startOfDay = (date: Date) =>
  new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));

describe("Personal dashboard tasks", () => {
    it("groups assigned tasks by due date and counts completed work", async () => {
        const {authCookies, userInfo} = await getAuth();
        const tenantId = userInfo.tenantId as string;
        const userId = userInfo._id.toString();
        const workspace = await createNewWorkspace({
            owner: userId,
            tenant: tenantId,
            slug: `dashboard-${Date.now()}`,
        });

        const today = startOfDay(new Date());
        const yesterday = new Date(today);
        yesterday.setUTCDate(yesterday.getUTCDate() - 1);
        const tomorrow = new Date(today);
        tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);

        const board = await tenantContext.run(
            {tenantId, userId},
            async () =>
                BoardModel.create({
                    tenant: tenantId,
                    workspaceId: workspace._id.toString(),
                    name: "Dashboard board",
                }),
        );

        await tenantContext.run(
            {tenantId, userId},
            async () => {
                const taskData = {
                    tenant: tenantId,
                    workspaceId: workspace._id.toString(),
                    boardId: board._id.toString(),
                    columnId: new mongoose.Types.ObjectId().toString(),
                    createdBy: userId,
                };

                await TaskModel.create([
                    {
                        ...taskData,
                        title: "Overdue task",
                        status: "task",
                        priority: "high",
                        assignee: userId,
                        dueDate: yesterday,
                    },
                    {
                        ...taskData,
                        title: "Today task",
                        status: "task",
                        priority: "medium",
                        assignee: userId,
                        dueDate: today,
                    },
                    {
                        ...taskData,
                        title: "Upcoming task",
                        status: "task",
                        priority: "low",
                        assignee: userId,
                        dueDate: tomorrow,
                    },
                    {
                        ...taskData,
                        title: "Completed task",
                        status: "completed",
                        priority: "medium",
                        assignee: userId,
                        dueDate: today,
                    },
                ]);
            },
        );

        const response = await request(app)
            .get("/dashboard/tasks")
            .set("Cookie", [authCookies]);

        expectResponse(response, ResponseStatus.SUCCESS);
        expect(response.body.data.counts).toEqual({
            assigned: 3,
            dueToday: 1,
            overdue: 1,
            completedThisWeek: 1,
        });
        expect(response.body.data.groups.dueToday[0].title).toBe("Today task");
        expect(response.body.data.groups.overdue[0].title).toBe("Overdue task");
        expect(response.body.data.groups.upcoming[0].title).toBe("Upcoming task");
        expect(response.body.data.groups.dueToday[0].boardName).toBe(
            "Dashboard board",
        );
    });
});

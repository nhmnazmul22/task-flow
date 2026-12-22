import {getAuth} from "@/tests/helpers/auth.js";
import request from "supertest";
import app from "@/app.js";
import ResponseStatus from "@/config/status.js";
import {createNewWorkspace} from "@/tests/factory/workspace.factory.js";
import {createNewWorkspaceMember} from "@/tests/factory/workspaceMember.factory.js";
import {createUser} from "@/tests/factory/auth.factory.js";
import {tenantContext} from "@/lib/asyncStore.js";
import {WorkspaceMemberRoleEnum} from "@/types/workspace.js";
import BoardModel from "@/models/board.model.js";
import {BoardColumnModel} from "@/models/board-column.model.js";
import TaskModel from "@/models/task.model.js";

let authCookies: string;
let userInfo: any;
let workspace: any;

const uniqueName = (prefix: string) => `${prefix}-${Date.now()}-${Math.random()}`;

const createBoardForTests = async () => {
    const response = await request(app)
        .post(`/workspaces/${workspace._id}/boards`)
        .set("Cookie", [authCookies])
        .set("content-type", "application/json")
        .send({name: uniqueName("tasks-board")});

    expectResponse(response, ResponseStatus.CREATED);

    return response.body.data;
};

const createTask = (boardId: string, payload: Record<string, unknown>) =>
    request(app)
        .post(`/workspaces/${workspace._id}/boards/${boardId}/tasks`)
        .set("Cookie", [authCookies])
        .set("content-type", "application/json")
        .send(payload);

const getBoardColumns = async (boardId: string) => {
    const response = await request(app)
        .get(`/workspaces/${workspace._id}/boards/${boardId}/columns`)
        .set("Cookie", [authCookies]);

    expectResponse(response, ResponseStatus.SUCCESS);

    return response.body.data;
};

const createSideBoard = async (role?: WorkspaceMemberRoleEnum) => {
    const owner = await createUser();
    const sideWorkspace = await createNewWorkspace({
        owner: owner._id.toString(),
        tenant: userInfo.tenantId as string,
        slug: uniqueName("tasks-side-workspace"),
    });

    if (role) {
        await createNewWorkspaceMember({
            tenantId: userInfo.tenantId as string,
            workspaceId: sideWorkspace._id.toString(),
            userId: userInfo._id.toString(),
            role,
        });
    }

    let board: any;
    let column: any;

    await tenantContext.run(
        {tenantId: userInfo.tenantId as string, userId: userInfo._id.toString()},
        async () => {
            board = await BoardModel.create({
                tenant: userInfo.tenantId as string,
                workspaceId: sideWorkspace._id.toString(),
                name: uniqueName("side-board"),
            });

            column = await BoardColumnModel.create({
                tenant: userInfo.tenantId as string,
                boardId: board._id.toString(),
                title: "backlog",
                status: "backlog",
                cards: [],
                position: 0,
            });
        },
    );

    return {workspace: sideWorkspace, board, column};
};

beforeAll(async () => {
    const authResult = await getAuth();
    authCookies = authResult.authCookies;
    userInfo = authResult.userInfo;

    workspace = await createNewWorkspace({
        owner: userInfo._id.toString(),
        tenant: userInfo.tenantId as string,
        slug: uniqueName("tasks-workspace"),
    });
});

describe("Task CRUD testing", () => {
    it("creates a task and adds it to the column cards", async () => {
        const board = await createBoardForTests();
        const backlog = board.columns[0];

        const response = await createTask(board._id, {
            title: "First task",
            columnId: backlog._id,
        });

        expectResponse(response, ResponseStatus.CREATED);
        expect(response.body.data.title).toBe("First task");
        expect(response.body.data.status).toBe("backlog");
        expect(response.body.data.priority).toBe("medium");

        const columns = await getBoardColumns(board._id);
        expect(columns[0].cards).toContain(response.body.data._id);
    });

    it("rejects a task without a title", async () => {
        const board = await createBoardForTests();

        const response = await createTask(board._id, {
            columnId: board.columns[0]._id,
        });

        expectResponse(response, ResponseStatus.BAD_REQUEST);
    });

    it("rejects a task in a column from another board", async () => {
        const board = await createBoardForTests();
        const otherBoard = await createBoardForTests();

        const response = await createTask(board._id, {
            title: "Wrong column",
            columnId: otherBoard.columns[0]._id,
        });

        expectResponse(response, ResponseStatus.NOT_FOUND);
    });

    it("lists and filters the tasks of a board", async () => {
        const board = await createBoardForTests();
        const backlog = board.columns[0];

        const first = await createTask(board._id, {
            title: "Backlog task",
            columnId: backlog._id,
        });
        const second = await createTask(board._id, {
            title: "Task task",
            columnId: board.columns[1]._id,
        });

        const allResponse = await request(app)
            .get(`/workspaces/${workspace._id}/boards/${board._id}/tasks`)
            .set("Cookie", [authCookies]);

        expectResponse(allResponse, ResponseStatus.SUCCESS);
        expect(allResponse.body.data).toHaveLength(2);

        const filteredResponse = await request(app)
            .get(`/workspaces/${workspace._id}/boards/${board._id}/tasks`)
            .query({columnId: backlog._id})
            .set("Cookie", [authCookies]);

        expectResponse(filteredResponse, ResponseStatus.SUCCESS);
        expect(filteredResponse.body.data.map((task: any) => task._id)).toEqual([
            first.body.data._id,
        ]);
        expect(filteredResponse.body.data[0]._id).not.toBe(second.body.data._id);
    });

    it("gets a single task", async () => {
        const board = await createBoardForTests();
        const created = await createTask(board._id, {
            title: "Single task",
            columnId: board.columns[0]._id,
        });

        const response = await request(app)
            .get(`/workspaces/${workspace._id}/boards/${board._id}/tasks/${created.body.data._id}`)
            .set("Cookie", [authCookies]);

        expectResponse(response, ResponseStatus.SUCCESS);
        expect(response.body.data._id).toBe(created.body.data._id);
    });

    it("updates a task", async () => {
        const board = await createBoardForTests();
        const created = await createTask(board._id, {
            title: "Old title",
            columnId: board.columns[0]._id,
        });

        const response = await request(app)
            .put(`/workspaces/${workspace._id}/boards/${board._id}/tasks/${created.body.data._id}`)
            .set("Cookie", [authCookies])
            .set("content-type", "application/json")
            .send({title: "New title", priority: "high"});

        expectResponse(response, ResponseStatus.SUCCESS);
        expect(response.body.data.title).toBe("New title");
        expect(response.body.data.priority).toBe("high");
    });

    it("moves a task between columns and keeps cards in sync", async () => {
        const board = await createBoardForTests();
        const backlog = board.columns[0];
        const inProgress = board.columns[2];

        const created = await createTask(board._id, {
            title: "Movable task",
            columnId: backlog._id,
        });

        const response = await request(app)
            .put(`/workspaces/${workspace._id}/boards/${board._id}/tasks/${created.body.data._id}`)
            .set("Cookie", [authCookies])
            .set("content-type", "application/json")
            .send({columnId: inProgress._id});

        expectResponse(response, ResponseStatus.SUCCESS);
        expect(response.body.data.status).toBe("inProgress");
        expect(response.body.data.columnId).toBe(inProgress._id);

        const columns = await getBoardColumns(board._id);
        const backlogColumn = columns.find((column: any) => column.status === "backlog");
        const inProgressColumn = columns.find((column: any) => column.status === "inProgress");

        expect(backlogColumn.cards).not.toContain(created.body.data._id);
        expect(inProgressColumn.cards).toContain(created.body.data._id);
    });

    it("deletes a task and removes it from the column cards", async () => {
        const board = await createBoardForTests();
        const created = await createTask(board._id, {
            title: "Deletable task",
            columnId: board.columns[0]._id,
        });

        const response = await request(app)
            .delete(`/workspaces/${workspace._id}/boards/${board._id}/tasks/${created.body.data._id}`)
            .set("Cookie", [authCookies]);

        expectResponse(response, ResponseStatus.NO_CONTENT);

        const columns = await getBoardColumns(board._id);
        expect(columns[0].cards).not.toContain(created.body.data._id);
    });
});

describe("Task role-based access testing", () => {
    it("rejects a workspace member without a task management role", async () => {
        const side = await createSideBoard(WorkspaceMemberRoleEnum.MEMBER);

        const response = await request(app)
            .post(`/workspaces/${side.workspace._id}/boards/${side.board._id}/tasks`)
            .set("Cookie", [authCookies])
            .set("content-type", "application/json")
            .send({title: "Denied task", columnId: side.column._id.toString()});

        expectResponse(response, ResponseStatus.FORBIDDEN);
    });

    it("allows a QA member to create a task", async () => {
        const side = await createSideBoard(WorkspaceMemberRoleEnum.QUALITY_ASSURANCE);

        const response = await request(app)
            .post(`/workspaces/${side.workspace._id}/boards/${side.board._id}/tasks`)
            .set("Cookie", [authCookies])
            .set("content-type", "application/json")
            .send({title: "QA task", columnId: side.column._id.toString()});

        expectResponse(response, ResponseStatus.CREATED);
    });

    it("allows a project manager to create a task", async () => {
        const side = await createSideBoard(WorkspaceMemberRoleEnum.PROJECT_MANAGER);

        const response = await request(app)
            .post(`/workspaces/${side.workspace._id}/boards/${side.board._id}/tasks`)
            .set("Cookie", [authCookies])
            .set("content-type", "application/json")
            .send({title: "PM task", columnId: side.column._id.toString()});

        expectResponse(response, ResponseStatus.CREATED);
    });
});

describe("Regular member task access testing", () => {
    const createSideTask = async (
        side: Awaited<ReturnType<typeof createSideBoard>>,
        assignee?: string,
    ) =>
        tenantContext.run(
            {
                tenantId: userInfo.tenantId as string,
                userId: side.workspace.owner.toString(),
            },
            async () =>
                TaskModel.create({
                    tenant: userInfo.tenantId,
                    workspaceId: side.workspace._id.toString(),
                    boardId: side.board._id.toString(),
                    columnId: side.column._id.toString(),
                    title: "Member task",
                    status: "backlog",
                    priority: "medium",
                    assignee: assignee ?? null,
                    createdBy: side.workspace.owner.toString(),
                    position: 0,
                }),
        );

    const createSecondColumn = async (
        side: Awaited<ReturnType<typeof createSideBoard>>,
    ) =>
        tenantContext.run(
            {
                tenantId: userInfo.tenantId as string,
                userId: side.workspace.owner.toString(),
            },
            async () =>
                BoardColumnModel.create({
                    tenant: userInfo.tenantId,
                    boardId: side.board._id.toString(),
                    title: "in progress",
                    status: "inProgress",
                    cards: [],
                    position: 1,
                }),
        );

    it("lets a regular member list and open tasks", async () => {
        const side = await createSideBoard(WorkspaceMemberRoleEnum.MEMBER);
        const task = await createSideTask(side);

        const listResponse = await request(app)
            .get(`/workspaces/${side.workspace._id}/boards/${side.board._id}/tasks`)
            .set("Cookie", [authCookies]);

        expectResponse(listResponse, ResponseStatus.SUCCESS);
        expect(listResponse.body.data.map((item: any) => item._id)).toContain(
            task._id.toString(),
        );

        const getResponse = await request(app)
            .get(
                `/workspaces/${side.workspace._id}/boards/${side.board._id}/tasks/${task._id}`,
            )
            .set("Cookie", [authCookies]);

        expectResponse(getResponse, ResponseStatus.SUCCESS);
        expect(getResponse.body.data.title).toBe("Member task");
    });

    it("lets a regular member move a task between columns", async () => {
        const side = await createSideBoard(WorkspaceMemberRoleEnum.MEMBER);
        const task = await createSideTask(side);
        const targetColumn = await createSecondColumn(side);

        const response = await request(app)
            .put(
                `/workspaces/${side.workspace._id}/boards/${side.board._id}/tasks/${task._id}`,
            )
            .set("Cookie", [authCookies])
            .set("content-type", "application/json")
            .send({columnId: targetColumn._id.toString()});

        expectResponse(response, ResponseStatus.SUCCESS);
        expect(response.body.data.status).toBe("inProgress");
        expect(response.body.data.columnId).toBe(targetColumn._id.toString());
    });

    it("lets an assigned member edit task details but rejects unassigned edits", async () => {
        const side = await createSideBoard(WorkspaceMemberRoleEnum.DEVELOPER);
        const assignedTask = await createSideTask(side, userInfo._id.toString());
        const unassignedTask = await createSideTask(side);

        const allowed = await request(app)
            .put(
                `/workspaces/${side.workspace._id}/boards/${side.board._id}/tasks/${assignedTask._id}`,
            )
            .set("Cookie", [authCookies])
            .set("content-type", "application/json")
            .send({title: "Updated by assignee"});

        expectResponse(allowed, ResponseStatus.SUCCESS);
        expect(allowed.body.data.title).toBe("Updated by assignee");

        const denied = await request(app)
            .put(
                `/workspaces/${side.workspace._id}/boards/${side.board._id}/tasks/${unassignedTask._id}`,
            )
            .set("Cookie", [authCookies])
            .set("content-type", "application/json")
            .send({title: "Unauthorized edit"});

        expectResponse(denied, ResponseStatus.FORBIDDEN);
    });

    it("keeps task creation and deletion restricted to managers", async () => {
        const side = await createSideBoard(WorkspaceMemberRoleEnum.MEMBER);
        const task = await createSideTask(side);

        const createResponse = await request(app)
            .post(`/workspaces/${side.workspace._id}/boards/${side.board._id}/tasks`)
            .set("Cookie", [authCookies])
            .set("content-type", "application/json")
            .send({title: "Denied", columnId: side.column._id.toString()});

        expectResponse(createResponse, ResponseStatus.FORBIDDEN);

        const deleteResponse = await request(app)
            .delete(
                `/workspaces/${side.workspace._id}/boards/${side.board._id}/tasks/${task._id}`,
            )
            .set("Cookie", [authCookies]);

        expectResponse(deleteResponse, ResponseStatus.FORBIDDEN);
    });

    it("persists task order within a column and across columns", async () => {
        const side = await createSideBoard(WorkspaceMemberRoleEnum.MEMBER);
        const first = await createSideTask(side);
        const second = await createSideTask(side);
        const third = await createSideTask(side);
        const targetColumn = await createSecondColumn(side);

        const reorderResponse = await request(app)
            .put(
                `/workspaces/${side.workspace._id}/boards/${side.board._id}/tasks/${first._id}`,
            )
            .set("Cookie", [authCookies])
            .set("content-type", "application/json")
            .send({position: 2});

        expectResponse(reorderResponse, ResponseStatus.SUCCESS);
        expect(reorderResponse.body.data.position).toBe(2);

        const columnTasks = await tenantContext.run(
            {
                tenantId: userInfo.tenantId as string,
                userId: side.workspace.owner.toString(),
            },
            async () =>
                TaskModel.find({
                    boardId: side.board._id.toString(),
                    columnId: side.column._id.toString(),
                }).sort({position: 1}),
        );
        expect(columnTasks.map((item) => item._id.toString())).toEqual([
            second._id.toString(),
            third._id.toString(),
            first._id.toString(),
        ]);

        const moveResponse = await request(app)
            .put(
                `/workspaces/${side.workspace._id}/boards/${side.board._id}/tasks/${first._id}`,
            )
            .set("Cookie", [authCookies])
            .set("content-type", "application/json")
            .send({columnId: targetColumn._id.toString(), position: 0});

        expectResponse(moveResponse, ResponseStatus.SUCCESS);
        expect(moveResponse.body.data.columnId).toBe(targetColumn._id.toString());
        expect(moveResponse.body.data.position).toBe(0);
        expect(moveResponse.body.data.status).toBe("inProgress");

        const updatedColumn = await tenantContext.run(
            {
                tenantId: userInfo.tenantId as string,
                userId: side.workspace.owner.toString(),
            },
            async () => BoardColumnModel.findById(targetColumn._id.toString()),
        );
        expect(updatedColumn?.cards.map((id) => id.toString())).toEqual([
            first._id.toString(),
        ]);
    });
});

import {getAuth} from "@/tests/helpers/auth.js";
import request from "supertest";
import app from "@/app.js";
import ResponseStatus from "@/config/status.js";
import {createNewWorkspace} from "@/tests/factory/workspace.factory.js";
import {tenantContext} from "@/lib/asyncStore.js";
import {BoardColumnModel} from "@/models/board-column.model.js";

let authCookies: string;
let userInfo: any;
let workspace: any;

const uniqueName = (prefix: string) => `${prefix}-${Date.now()}-${Math.random()}`;

const createBoardWithColumns = async () => {
    const response = await request(app)
        .post(`/workspaces/${workspace._id}/boards`)
        .set("Cookie", [authCookies])
        .set("content-type", "application/json")
        .send({name: uniqueName("columns-board")});

    expectResponse(response, ResponseStatus.CREATED);

    return response.body.data;
};

const getColumns = async (boardId: string) => {
    const response = await request(app)
        .get(`/workspaces/${workspace._id}/boards/${boardId}/columns`)
        .set("Cookie", [authCookies]);

    expectResponse(response, ResponseStatus.SUCCESS);

    return response.body.data;
};

beforeAll(async () => {
    const authResult = await getAuth();
    authCookies = authResult.authCookies;
    userInfo = authResult.userInfo;

    workspace = await createNewWorkspace({
        owner: userInfo._id.toString(),
        tenant: userInfo.tenantId as string,
        slug: uniqueName("columns-workspace"),
    });
});

describe("Board column CRUD testing", () => {
    it("lists the default columns of a board", async () => {
        const board = await createBoardWithColumns();
        const columns = await getColumns(board._id);

        expect(columns).toHaveLength(5);
        expect(columns.map((column: any) => column.position)).toEqual([0, 1, 2, 3, 4]);
        expect(columns.map((column: any) => column.title)).toEqual([
            "Backlog",
            "Task",
            "In progress",
            "QA",
            "Completed",
        ]);
    });

    it("normalizes raw status titles stored on existing columns", async () => {
        const board = await createBoardWithColumns();
        const columns = await getColumns(board._id);
        const inProgress = columns.find((column: any) => column.status === "inProgress");

        await tenantContext.run(
            {tenantId: userInfo.tenantId as string, userId: userInfo._id.toString()},
            async () => {
                await BoardColumnModel.findByIdAndUpdate(inProgress._id, {title: "inProgress"});
            },
        );

        const normalized = (await getColumns(board._id)).find(
            (column: any) => column.status === "inProgress",
        );
        expect(normalized.title).toBe("In progress");
    });

    it("rejects creating a column with an existing status", async () => {
        const board = await createBoardWithColumns();

        const response = await request(app)
            .post(`/workspaces/${workspace._id}/boards/${board._id}/columns`)
            .set("Cookie", [authCookies])
            .set("content-type", "application/json")
            .send({title: "Another backlog", status: "backlog"});

        expectResponse(response, ResponseStatus.CONFLICT);
    });

    it("creates a column after its status was removed", async () => {
        const board = await createBoardWithColumns();
        const columns = await getColumns(board._id);
        const completedColumn = columns.find((column: any) => column.status === "completed");

        await request(app)
            .delete(`/workspaces/${workspace._id}/boards/${board._id}/columns/${completedColumn._id}`)
            .set("Cookie", [authCookies]);

        const response = await request(app)
            .post(`/workspaces/${workspace._id}/boards/${board._id}/columns`)
            .set("Cookie", [authCookies])
            .set("content-type", "application/json")
            .send({title: "Done", status: "completed"});

        expectResponse(response, ResponseStatus.CREATED);
        expect(response.body.data.title).toBe("Done");
        expect(response.body.data.status).toBe("completed");
    });

    it("updates a column", async () => {
        const board = await createBoardWithColumns();
        const columns = await getColumns(board._id);

        const response = await request(app)
            .put(`/workspaces/${workspace._id}/boards/${board._id}/columns/${columns[0]._id}`)
            .set("Cookie", [authCookies])
            .set("content-type", "application/json")
            .send({title: "Ideas"});

        expectResponse(response, ResponseStatus.SUCCESS);
        expect(response.body.data.title).toBe("Ideas");
    });

    it("reorders the columns of a board", async () => {
        const board = await createBoardWithColumns();
        const columns = await getColumns(board._id);
        const reversedIds = columns.map((column: any) => column._id).reverse();

        const response = await request(app)
            .put(`/workspaces/${workspace._id}/boards/${board._id}/columns/reorder`)
            .set("Cookie", [authCookies])
            .set("content-type", "application/json")
            .send({columnIds: reversedIds});

        expectResponse(response, ResponseStatus.SUCCESS);
        expect(response.body.data.map((column: any) => column._id)).toEqual(reversedIds);
    });

    it("rejects a reorder that does not include every board column", async () => {
        const board = await createBoardWithColumns();
        const columns = await getColumns(board._id);

        const response = await request(app)
            .put(`/workspaces/${workspace._id}/boards/${board._id}/columns/reorder`)
            .set("Cookie", [authCookies])
            .set("content-type", "application/json")
            .send({columnIds: [columns[0]._id]});

        expectResponse(response, ResponseStatus.BAD_REQUEST);
    });

    it("rejects deleting a column that has cards", async () => {
        const board = await createBoardWithColumns();
        const columns = await getColumns(board._id);

        await tenantContext.run(
            {tenantId: userInfo.tenantId as string, userId: userInfo._id.toString()},
            async () => {
                await BoardColumnModel.findByIdAndUpdate(columns[0]._id, {cards: ["card-1"]});
            },
        );

        const response = await request(app)
            .delete(`/workspaces/${workspace._id}/boards/${board._id}/columns/${columns[0]._id}`)
            .set("Cookie", [authCookies]);

        expectResponse(response, ResponseStatus.CONFLICT);
    });

    it("deletes an empty column", async () => {
        const board = await createBoardWithColumns();
        const columns = await getColumns(board._id);

        const deleteResponse = await request(app)
            .delete(`/workspaces/${workspace._id}/boards/${board._id}/columns/${columns[0]._id}`)
            .set("Cookie", [authCookies]);

        expectResponse(deleteResponse, ResponseStatus.NO_CONTENT);

        const remainingColumns = await getColumns(board._id);

        expect(remainingColumns).toHaveLength(4);
    });
});

import {getAuth} from "@/tests/helpers/auth.js";
import request from "supertest";
import app from "@/app.js";
import ResponseStatus from "@/config/status.js";
import {createNewWorkspace} from "@/tests/factory/workspace.factory.js";
import {createNewWorkspaceMember} from "@/tests/factory/workspaceMember.factory.js";
import {createUser} from "@/tests/factory/auth.factory.js";
import {tenantContext} from "@/lib/asyncStore.js";
import {WorkspaceMemberRoleEnum} from "@/types/workspace.js";
import {BoardColumnModel} from "@/models/board-column.model.js";

let authCookies: string;
let userInfo: any;
let workspace: any;

const uniqueName = (prefix: string) => `${prefix}-${Date.now()}-${Math.random()}`;

const createBoard = (workspaceId: string, name: string) =>
    request(app)
        .post(`/workspaces/${workspaceId}/boards`)
        .set("Cookie", [authCookies])
        .set("content-type", "application/json")
        .send({name});

const createSideWorkspace = async (role?: WorkspaceMemberRoleEnum) => {
    const owner = await createUser();
    const sideWorkspace = await createNewWorkspace({
        owner: owner._id.toString(),
        tenant: userInfo.tenantId as string,
        slug: uniqueName("side-workspace"),
    });

    if (role) {
        await createNewWorkspaceMember({
            tenantId: userInfo.tenantId as string,
            workspaceId: sideWorkspace._id.toString(),
            userId: userInfo._id.toString(),
            role,
        });
    }

    return sideWorkspace;
};

beforeAll(async () => {
    const authResult = await getAuth();
    authCookies = authResult.authCookies;
    userInfo = authResult.userInfo;

    workspace = await createNewWorkspace({
        owner: userInfo._id.toString(),
        tenant: userInfo.tenantId as string,
        slug: uniqueName("boards-workspace"),
    });
});

describe("Board CRUD testing", () => {
    it("creates a board with the default columns", async () => {
        const response = await createBoard(workspace._id.toString(), uniqueName("board"));

        expectResponse(response, ResponseStatus.CREATED);
        expect(response.body.data.name).toContain("board");
        expect(response.body.data.columns).toHaveLength(5);
        expect(response.body.data.columns.map((column: any) => column.status)).toEqual([
            "backlog",
            "task",
            "inProgress",
            "QA",
            "completed",
        ]);
        expect(response.body.data.columns.map((column: any) => column.title)).toEqual([
            "Backlog",
            "Task",
            "In progress",
            "QA",
            "Completed",
        ]);
    });

    it("rejects a duplicate board name in the same workspace", async () => {
        const name = uniqueName("duplicate-board");

        await createBoard(workspace._id.toString(), name);

        const response = await createBoard(workspace._id.toString(), name);

        expectResponse(response, ResponseStatus.CONFLICT);
    });

    it("rejects a board without a name", async () => {
        const response = await createBoard(workspace._id.toString(), "");

        expectResponse(response, ResponseStatus.BAD_REQUEST);
    });

    it("lists the boards of a workspace", async () => {
        const boardResponse = await createBoard(workspace._id.toString(), uniqueName("listed-board"));

        const response = await request(app)
            .get(`/workspaces/${workspace._id}/boards`)
            .set("Cookie", [authCookies]);

        expectResponse(response, ResponseStatus.SUCCESS);
        expect(response.body.data.map((board: any) => board._id)).toContain(
            boardResponse.body.data._id,
        );
    });

    it("gets a board with its columns", async () => {
        const boardResponse = await createBoard(workspace._id.toString(), uniqueName("single-board"));

        const response = await request(app)
            .get(`/workspaces/${workspace._id}/boards/${boardResponse.body.data._id}`)
            .set("Cookie", [authCookies]);

        expectResponse(response, ResponseStatus.SUCCESS);
        expect(response.body.data._id).toBe(boardResponse.body.data._id);
        expect(response.body.data.columns).toHaveLength(5);
    });

    it("updates a board", async () => {
        const boardResponse = await createBoard(workspace._id.toString(), uniqueName("updated-board"));
        const newName = uniqueName("renamed-board");

        const response = await request(app)
            .put(`/workspaces/${workspace._id}/boards/${boardResponse.body.data._id}`)
            .set("Cookie", [authCookies])
            .set("content-type", "application/json")
            .send({name: newName});

        expectResponse(response, ResponseStatus.SUCCESS);
        expect(response.body.data.name).toBe(newName);
    });

    it("deletes an empty board and its columns", async () => {
        const boardResponse = await createBoard(workspace._id.toString(), uniqueName("deleted-board"));
        const boardId = boardResponse.body.data._id;

        const deleteResponse = await request(app)
            .delete(`/workspaces/${workspace._id}/boards/${boardId}`)
            .set("Cookie", [authCookies]);

        expectResponse(deleteResponse, ResponseStatus.NO_CONTENT);

        const getResponse = await request(app)
            .get(`/workspaces/${workspace._id}/boards/${boardId}`)
            .set("Cookie", [authCookies]);

        expectResponse(getResponse, ResponseStatus.NOT_FOUND);
    });

    it("rejects deleting a board that has cards", async () => {
        const boardResponse = await createBoard(workspace._id.toString(), uniqueName("locked-board"));
        const boardId = boardResponse.body.data._id;
        const columnId = boardResponse.body.data.columns[0]._id;

        await tenantContext.run(
            {tenantId: userInfo.tenantId as string, userId: userInfo._id.toString()},
            async () => {
                await BoardColumnModel.findByIdAndUpdate(columnId, {cards: ["card-1"]});
            },
        );

        const response = await request(app)
            .delete(`/workspaces/${workspace._id}/boards/${boardId}`)
            .set("Cookie", [authCookies]);

        expectResponse(response, ResponseStatus.CONFLICT);
    });
});

describe("Board role-based access testing", () => {
    it("rejects a workspace member without a board management role", async () => {
        const sideWorkspace = await createSideWorkspace(WorkspaceMemberRoleEnum.MEMBER);

        const response = await createBoard(sideWorkspace._id.toString(), uniqueName("denied-board"));

        expectResponse(response, ResponseStatus.FORBIDDEN);
    });

    it("allows a project manager to create a board", async () => {
        const sideWorkspace = await createSideWorkspace(WorkspaceMemberRoleEnum.PROJECT_MANAGER);

        const response = await createBoard(sideWorkspace._id.toString(), uniqueName("pm-board"));

        expectResponse(response, ResponseStatus.CREATED);
    });

    it("allows a QA member to create a board", async () => {
        const sideWorkspace = await createSideWorkspace(WorkspaceMemberRoleEnum.QUALITY_ASSURANCE);

        const response = await createBoard(sideWorkspace._id.toString(), uniqueName("qa-board"));

        expectResponse(response, ResponseStatus.CREATED);
    });

    it("rejects a user who is not a workspace member", async () => {
        const sideWorkspace = await createSideWorkspace();

        const response = await createBoard(sideWorkspace._id.toString(), uniqueName("outsider-board"));

        expectResponse(response, ResponseStatus.FORBIDDEN);
    });
});

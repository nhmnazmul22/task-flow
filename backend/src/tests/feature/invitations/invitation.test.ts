import {extractCookie, getAuth} from "@/tests/helpers/auth.js";
import request from "supertest";
import app from "@/app.js";
import ResponseStatus from "@/config/status.js";
import mongoose from "mongoose";
import {createNewWorkspace} from "@/tests/factory/workspace.factory.js";
import {createNewWorkspaceMember} from "@/tests/factory/workspaceMember.factory.js";
import {createUser} from "@/tests/factory/auth.factory.js";
import InvitationModel from "@/models/invitationModel.js";
import UserModel from "@/models/users.model.js";
import WorkspaceMemberModel from "@/models/workspaceMember.model.js";
import {WorkspaceMemberRoleEnum} from "@/types/workspace.js";

let authCookies: string;
let userInfo: any;
let workspace: any;
let invitedUser: any;
let expiredUser: any;

const uniqueEmail = (prefix: string) =>
    `${prefix}-${Date.now()}-${Math.random()}@example.com`;

const sendInvitations = (workspaceId: string, emails: string[], role?: string) =>
    request(app)
        .post(`/workspaces/${workspaceId}/invitations`)
        .set("Cookie", [authCookies])
        .set("content-type", "application/json")
        .send({emails, role});

const findInvitationToken = async (email: string) => {
    const invitation = await InvitationModel.collection.findOne({email});

    return invitation?.token as string;
};

const expireInvitation = async (email: string) => {
    await InvitationModel.collection.updateOne(
        {email},
        {$set: {expiresAt: new Date(Date.now() - 60 * 1000)}},
    );
};

beforeAll(async () => {
    const authResult = await getAuth();
    authCookies = authResult.authCookies;
    userInfo = authResult.userInfo;

    workspace = await createNewWorkspace({
        owner: userInfo._id.toString(),
        tenant: userInfo.tenantId as string,
        slug: `invitation-workspace-${Date.now()}`,
    });

    invitedUser = await getAuth();
    expiredUser = await getAuth();
});

describe("Invitation sending testing", () => {
    it("sends invitations to multiple emails", async () => {
        const emails = [invitedUser.userInfo.email, uniqueEmail("extra")];

        const response = await sendInvitations(workspace._id.toString(), emails);

        expectResponse(response, ResponseStatus.CREATED);
        expect(response.body.data.created).toBe(2);
        expect(response.body.data.invitations).toHaveLength(2);
        expect(response.body.data.invitations.map((invitation: any) => invitation.email))
            .toEqual(emails);
    });

    it("rejects an invalid email address", async () => {
        const response = await sendInvitations(workspace._id.toString(), ["not-an-email"]);

        expectResponse(response, ResponseStatus.BAD_REQUEST);
    });

    it("rejects sending invitations to an empty email list", async () => {
        const response = await sendInvitations(workspace._id.toString(), []);

        expectResponse(response, ResponseStatus.BAD_REQUEST);
    });

    it("skips an email that already has a pending invitation", async () => {
        const email = uniqueEmail("pending");

        const firstResponse = await sendInvitations(workspace._id.toString(), [email]);
        expectResponse(firstResponse, ResponseStatus.CREATED);
        expect(firstResponse.body.data.created).toBe(1);

        const secondResponse = await sendInvitations(workspace._id.toString(), [email]);
        expectResponse(secondResponse, ResponseStatus.CREATED);
        expect(secondResponse.body.data.created).toBe(0);
        expect(secondResponse.body.data.skipped).toEqual([email]);
    });

    it("lists the invitations of a workspace", async () => {
        const email = uniqueEmail("listed");

        await sendInvitations(workspace._id.toString(), [email]);

        const response = await request(app)
            .get(`/workspaces/${workspace._id}/invitations`)
            .set("Cookie", [authCookies]);

        expectResponse(response, ResponseStatus.SUCCESS);
        expect(response.body.data.map((invitation: any) => invitation.email)).toContain(email);
    });

    it("rejects sending invitations from a workspace member", async () => {
        const owner = await createUser();
        const sideWorkspace = await createNewWorkspace({
            owner: owner._id.toString(),
            tenant: userInfo.tenantId as string,
            slug: `invitation-side-${Date.now()}`,
        });

        await createNewWorkspaceMember({
            tenantId: userInfo.tenantId as string,
            workspaceId: sideWorkspace._id.toString(),
            userId: userInfo._id.toString(),
            role: WorkspaceMemberRoleEnum.MEMBER,
        });

        const response = await sendInvitations(sideWorkspace._id.toString(), [
            uniqueEmail("denied"),
        ]);

        expectResponse(response, ResponseStatus.FORBIDDEN);
    });
});

describe("Invitation acceptance testing", () => {
    it("accepts an invitation and creates a workspace member", async () => {
        const email = invitedUser.userInfo.email;

        const sendResponse = await sendInvitations(workspace._id.toString(), [email]);
        expectResponse(sendResponse, ResponseStatus.CREATED);

        const token = await findInvitationToken(email);

        const response = await request(app)
            .post("/workspaces/invitations/accept")
            .set("Cookie", [invitedUser.authCookies])
            .set("content-type", "application/json")
            .send({token});

        expectResponse(response, ResponseStatus.SUCCESS);
        expect(response.body.data.member.userId).toBe(invitedUser.userInfo._id.toString());
        expect(response.body.data.invitation.acceptedAt).toBeTruthy();

        const member = await WorkspaceMemberModel.collection.findOne({
            workspaceId: new mongoose.Types.ObjectId(workspace._id.toString()),
            userId: new mongoose.Types.ObjectId(invitedUser.userInfo._id.toString()),
        });

        expect(member).toBeTruthy();

        const secondResponse = await request(app)
            .post("/workspaces/invitations/accept")
            .set("Cookie", [invitedUser.authCookies])
            .set("content-type", "application/json")
            .send({token});

        expectResponse(secondResponse, ResponseStatus.CONFLICT);
    });

    it("issues a session in the invitation tenant so cross-tenant invitees can access the workspace", async () => {
        const crossTenantUser = await getAuth();
        expect(String(crossTenantUser.userInfo.tenantId)).not.toBe(
            String(userInfo.tenantId),
        );

        const email = crossTenantUser.userInfo.email;
        await sendInvitations(workspace._id.toString(), [email]);
        const token = await findInvitationToken(email);

        const response = await request(app)
            .post("/workspaces/invitations/accept")
            .set("Cookie", [crossTenantUser.authCookies])
            .set("content-type", "application/json")
            .send({token});

        expectResponse(response, ResponseStatus.SUCCESS);

        const authCookie = extractCookie(
            response.headers["set-cookie"] as unknown as string[],
            "authToken",
        );
        expect(authCookie).toBeTruthy();

        const workspacesResponse = await request(app)
            .get("/workspaces")
            .set("Cookie", [authCookie]);

        expectResponse(workspacesResponse, ResponseStatus.SUCCESS);
        expect(
            workspacesResponse.body.data.map((item: any) => item._id),
        ).toContain(workspace._id.toString());

        const updatedUser = await UserModel.findById(crossTenantUser.userInfo._id);
        expect(String(updatedUser?.tenantId)).toBe(String(userInfo.tenantId));
    });

    it("rejects accepting an invitation sent to a different email", async () => {
        const email = uniqueEmail("someone-else");

        await sendInvitations(workspace._id.toString(), [email], "admin");
        const token = await findInvitationToken(email);

        const response = await request(app)
            .post("/workspaces/invitations/accept")
            .set("Cookie", [invitedUser.authCookies])
            .set("content-type", "application/json")
            .send({token});

        expectResponse(response, ResponseStatus.FORBIDDEN);
    });

    it("rejects an unknown invitation token", async () => {
        const response = await request(app)
            .post("/workspaces/invitations/accept")
            .set("Cookie", [invitedUser.authCookies])
            .set("content-type", "application/json")
            .send({token: "unknown-token"});

        expectResponse(response, ResponseStatus.NOT_FOUND);
    });

    it("rejects an expired invitation", async () => {
        const email = expiredUser.userInfo.email;

        await sendInvitations(workspace._id.toString(), [email]);
        await expireInvitation(email);

        const token = await findInvitationToken(email);

        const response = await request(app)
            .post("/workspaces/invitations/accept")
            .set("Cookie", [expiredUser.authCookies])
            .set("content-type", "application/json")
            .send({token});

        expectResponse(response, ResponseStatus.BAD_REQUEST);
    });

    it("rejects accepting when the user is already a workspace member", async () => {
        const email = userInfo.email;

        await sendInvitations(workspace._id.toString(), [email]);
        const token = await findInvitationToken(email);

        const response = await request(app)
            .post("/workspaces/invitations/accept")
            .set("Cookie", [authCookies])
            .set("content-type", "application/json")
            .send({token});

        expectResponse(response, ResponseStatus.CONFLICT);
    });
});

describe("Pending invitation management testing", () => {
    const createPendingInvitation = async (prefix: string) => {
        const email = uniqueEmail(prefix);
        const response = await sendInvitations(workspace._id.toString(), [email]);
        expectResponse(response, ResponseStatus.CREATED);

        return response.body.data.invitations[0] as {
            _id: string;
            email: string;
            token: string;
        };
    };

    it("resends a pending invitation with a fresh token", async () => {
        const invitation = await createPendingInvitation("resend");

        const response = await request(app)
            .post(
                `/workspaces/${workspace._id}/invitations/${invitation._id}/resend`,
            )
            .set("Cookie", [authCookies]);

        expectResponse(response, ResponseStatus.SUCCESS);

        const refreshed = await InvitationModel.collection.findOne({
            _id: new mongoose.Types.ObjectId(invitation._id),
        });
        expect(refreshed?.token).not.toBe(invitation.token);
        expect(refreshed?.acceptedAt).toBeNull();
    });

    it("resends an expired invitation with a fresh expiry date", async () => {
        const invitation = await createPendingInvitation("expired-resend");
        await InvitationModel.collection.updateOne(
            {_id: new mongoose.Types.ObjectId(invitation._id)},
            {$set: {expiresAt: new Date(Date.now() - 60 * 1000)}},
        );

        const response = await request(app)
            .post(
                `/workspaces/${workspace._id}/invitations/${invitation._id}/resend`,
            )
            .set("Cookie", [authCookies]);

        expectResponse(response, ResponseStatus.SUCCESS);
        expect(new Date(response.body.data.expiresAt).getTime()).toBeGreaterThan(
            Date.now(),
        );
    });

    it("cancels a pending invitation", async () => {
        const invitation = await createPendingInvitation("cancel");

        const response = await request(app)
            .delete(`/workspaces/${workspace._id}/invitations/${invitation._id}`)
            .set("Cookie", [authCookies]);

        expectResponse(response, ResponseStatus.SUCCESS);

        const listResponse = await request(app)
            .get(`/workspaces/${workspace._id}/invitations`)
            .set("Cookie", [authCookies]);

        expectResponse(listResponse, ResponseStatus.SUCCESS);
        expect(
            listResponse.body.data.map((item: any) => item._id),
        ).not.toContain(invitation._id);
    });

    it("rejects resending or cancelling an accepted invitation", async () => {
        const invitation = await createPendingInvitation("accepted-action");
        const token = invitation.token;
        const accepter = await getAuth();

        await InvitationModel.collection.updateOne(
            {_id: new mongoose.Types.ObjectId(invitation._id)},
            {$set: {email: accepter.userInfo.email}},
        );

        const acceptResponse = await request(app)
            .post("/workspaces/invitations/accept")
            .set("Cookie", [accepter.authCookies])
            .set("content-type", "application/json")
            .send({token});
        expectResponse(acceptResponse, ResponseStatus.SUCCESS);

        const resendResponse = await request(app)
            .post(
                `/workspaces/${workspace._id}/invitations/${invitation._id}/resend`,
            )
            .set("Cookie", [authCookies]);
        expectResponse(resendResponse, ResponseStatus.NOT_FOUND);

        const cancelResponse = await request(app)
            .delete(`/workspaces/${workspace._id}/invitations/${invitation._id}`)
            .set("Cookie", [authCookies]);
        expectResponse(cancelResponse, ResponseStatus.NOT_FOUND);
    });

    it("rejects resending or cancelling from a regular member", async () => {
        const invitation = await createPendingInvitation("member-denied");
        const owner = await createUser();

        const sideWorkspace = await createNewWorkspace({
            owner: owner._id.toString(),
            tenant: userInfo.tenantId as string,
            slug: `invitation-manage-${Date.now()}`,
        });

        await createNewWorkspaceMember({
            tenantId: userInfo.tenantId as string,
            workspaceId: sideWorkspace._id.toString(),
            userId: userInfo._id.toString(),
            role: WorkspaceMemberRoleEnum.MEMBER,
        });

        const resendResponse = await request(app)
            .post(
                `/workspaces/${sideWorkspace._id}/invitations/${invitation._id}/resend`,
            )
            .set("Cookie", [authCookies]);
        expectResponse(resendResponse, ResponseStatus.FORBIDDEN);

        const cancelResponse = await request(app)
            .delete(
                `/workspaces/${sideWorkspace._id}/invitations/${invitation._id}`,
            )
            .set("Cookie", [authCookies]);
        expectResponse(cancelResponse, ResponseStatus.FORBIDDEN);
    });
});

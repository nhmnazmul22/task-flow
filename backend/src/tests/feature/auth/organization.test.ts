import request from "supertest";
import app from "@/app.js";
import ResponseStatus from "@/config/status.js";
import {extractCookie, getAuth} from "@/tests/helpers/auth.js";
import InvitationModel from "@/models/invitationModel.js";

describe("Organization switching", () => {
  it("lists all organizations a user belongs to and switches session tenant", async () => {
    const owner = await getAuth();
    const invitee = await getAuth();

    const workspaceResponse = await request(app)
      .post("/workspaces/create")
      .set("Cookie", [owner.authCookies])
      .set("content-type", "application/json")
      .send({name: "Shared workspace"});

    expectResponse(workspaceResponse, ResponseStatus.CREATED);
    const workspaceId = workspaceResponse.body.data._id;

    const sendResponse = await request(app)
      .post(`/workspaces/${workspaceId}/invitations`)
      .set("Cookie", [owner.authCookies])
      .set("content-type", "application/json")
      .send({emails: [invitee.userInfo.email]});

    expectResponse(sendResponse, ResponseStatus.CREATED);

    const invitation = await InvitationModel.collection.findOne({
      email: invitee.userInfo.email,
    });

    const acceptResponse = await request(app)
      .post("/workspaces/invitations/accept")
      .set("Cookie", [invitee.authCookies])
      .set("content-type", "application/json")
      .send({token: invitation?.token});

    expectResponse(acceptResponse, ResponseStatus.SUCCESS);

    const sharedCookie = extractCookie(
      acceptResponse.headers["set-cookie"] as unknown as string[],
      "authToken",
    );
    const personalTenantId = String(invitee.userInfo.tenantId);
    const sharedTenantId = String(owner.userInfo.tenantId);

    const organizationsResponse = await request(app)
      .get("/auth/organizations")
      .set("Cookie", [sharedCookie]);

    expectResponse(organizationsResponse, ResponseStatus.SUCCESS);
    expect(
      organizationsResponse.body.data.map((item: any) => item._id),
    ).toEqual(expect.arrayContaining([personalTenantId, sharedTenantId]));

    const switchBackResponse = await request(app)
      .post("/auth/switch-organization")
      .set("Cookie", [sharedCookie])
      .set("content-type", "application/json")
      .send({tenantId: personalTenantId});

    expectResponse(switchBackResponse, ResponseStatus.SUCCESS);

    const personalCookie = extractCookie(
      switchBackResponse.headers["set-cookie"] as unknown as string[],
      "authToken",
    );
    const personalWorkspaces = await request(app)
      .get("/workspaces")
      .set("Cookie", [personalCookie]);

    expectResponse(personalWorkspaces, ResponseStatus.SUCCESS);
    expect(
      personalWorkspaces.body.data.map((item: any) => item._id),
    ).not.toContain(workspaceId);

    const switchSharedResponse = await request(app)
      .post("/auth/switch-organization")
      .set("Cookie", [personalCookie])
      .set("content-type", "application/json")
      .send({tenantId: sharedTenantId});

    expectResponse(switchSharedResponse, ResponseStatus.SUCCESS);

    const switchedCookie = extractCookie(
      switchSharedResponse.headers["set-cookie"] as unknown as string[],
      "authToken",
    );
    const sharedWorkspaces = await request(app)
      .get("/workspaces")
      .set("Cookie", [switchedCookie]);

    expectResponse(sharedWorkspaces, ResponseStatus.SUCCESS);
    expect(
      sharedWorkspaces.body.data.map((item: any) => item._id),
    ).toContain(workspaceId);
  });

  it("rejects switching to an organization the user does not belong to", async () => {
    const {authCookies} = await getAuth();
    const stranger = await getAuth();

    const response = await request(app)
      .post("/auth/switch-organization")
      .set("Cookie", [authCookies])
      .set("content-type", "application/json")
      .send({tenantId: String(stranger.userInfo.tenantId)});

    expectResponse(response, ResponseStatus.FORBIDDEN);
  });
});

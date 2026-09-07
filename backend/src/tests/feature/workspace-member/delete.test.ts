import {getAuth} from "@/tests/helpers/auth.js";
import request from "supertest";
import app from "@/app.js";
import mongoose from "mongoose";
import ResponseStatus from "@/config/status.js";
import {createNewWorkspace} from "@/tests/factory/workspace.factory.js";
import {createNewWorkspaceMember, findWorkspaceMemberByQuery} from "@/tests/factory/workspaceMember.factory.js";

describe("Workspace member delete features testing", () => {
    it("admin can remove a workspace member", async () => {
      const { authCookies, userInfo } = await getAuth();
      const workspace = await createNewWorkspace({
        owner: userInfo._id.toString(),
        tenant: userInfo.tenantId as string,
      });
      const member = await createNewWorkspaceMember({
        tenantId: userInfo.tenantId as string,
        workspaceId: workspace._id.toString(),
      });
      const response = await request(app)
        .delete(
          `/workspaces/remove-member/${workspace._id.toString()}/${member._id.toString()}`,
        )
        .set("Cookie", [authCookies])
        .send();

      expectResponse(response, ResponseStatus.NO_CONTENT);
      const removedMember = await findWorkspaceMemberByQuery({
        _id: member._id.toString(),
        workspaceId: workspace._id.toString(),
      });
      expect(removedMember).toBeNull();
    });

    it("returns 404 when the member does not exist", async () => {
      const { authCookies, userInfo } = await getAuth();
      const workspace = await createNewWorkspace({
        owner: userInfo._id.toString(),
        tenant: userInfo.tenantId as string,
      });
      const response = await request(app)
        .delete(
          `/workspaces/remove-member/${workspace._id.toString()}/${new mongoose.Types.ObjectId().toString()}`,
        )
        .set("Cookie", [authCookies])
        .send();

      expectResponse(response, ResponseStatus.NOT_FOUND);
    });

    it("returns 404 when the member belongs to another workspace", async () => {
      const { authCookies, userInfo } = await getAuth();
      const workspace = await createNewWorkspace({
        owner: userInfo._id.toString(),
        tenant: userInfo.tenantId as string,
      });
      const foreignMember = await createNewWorkspaceMember();
      const response = await request(app)
        .delete(
          `/workspaces/remove-member/${workspace._id.toString()}/${foreignMember._id.toString()}`,
        )
        .set("Cookie", [authCookies])
        .send();

      expectResponse(response, ResponseStatus.NOT_FOUND);
      const stillExists = await findWorkspaceMemberByQuery({
        _id: foreignMember._id.toString(),
      });
      expect(stillExists).not.toBeNull();
    });

    it("returns 400 Invalid ID when ids are malformed", async () => {
      const { authCookies } = await getAuth();
      const response = await request(app)
        .delete("/workspaces/remove-member/not-a-valid-id/another-bad-id")
        .set("Cookie", [authCookies])
        .send();

      expectResponse(response, ResponseStatus.BAD_REQUEST);
      expect(response.body.message).toBe("Invalid ID");
    });
});

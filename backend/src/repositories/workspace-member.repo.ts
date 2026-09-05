import WorkspaceMemberModel from "@/models/workspaceMember.model.js";
import type {
  WorkspaceMemberDocument,
  WorkspaceMemberType,
} from "@/types/workspace.js";
import type { ClientSession } from "mongoose";
import type { updateWorkspaceMemberPayloadType } from "@/validations/workspace-member.validation.js";

export const createWorkspaceMember = async (
  data: WorkspaceMemberType,
  session?: ClientSession,
): Promise<WorkspaceMemberDocument | null> => {
  let workspaceMember: WorkspaceMemberDocument | null = null;

  if (session) {
    const [newWorkspaceMember] = await WorkspaceMemberModel.create([data], {
      session,
    });
    workspaceMember = newWorkspaceMember as WorkspaceMemberDocument;
  } else {
    workspaceMember = await WorkspaceMemberModel.create(data);
  }

  return workspaceMember;
};

export const findWorkspaceMemberByQuery = async (
  query: Record<string, string>,
): Promise<WorkspaceMemberDocument | null> => {
  return await WorkspaceMemberModel.findOne(query).exec();
};

export const findAllWorkspaceMembersByQuery = async (
  query: Record<string, string>,
): Promise<WorkspaceMemberDocument[]> => {
  return await WorkspaceMemberModel.find(query)
    .populate("userId", "fullName email")
    .exec();
};

export const updateWorkspaceMember = async (
  memberId: string,
  data: updateWorkspaceMemberPayloadType,
): Promise<WorkspaceMemberDocument | null> => {
  return await WorkspaceMemberModel.findByIdAndUpdate(memberId, data, {
    returnDocument: "after",
  });
};

export const deleteWorkspaceMember = async (memberId: string) => {
  return await WorkspaceMemberModel.findByIdAndDelete(memberId);
};

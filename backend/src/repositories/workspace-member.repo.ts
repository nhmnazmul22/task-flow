import WorkspaceMemberModel from "@/models/workspaceMember.model.js";
import type {
  WorkspaceMemberDocument,
  WorkspaceMemberType,
} from "@/types/workspace.js";
import type { ClientSession } from "mongoose";
import type { updateWorkspaceMemberPayloadType, updateMemberProfilePayloadType } from "@/validations/workspace-member.validation.js";

export const createWorkspaceMember = async (
  data: WorkspaceMemberType,
  session?: ClientSession,
): Promise<WorkspaceMemberDocument | null> => {
  let workspaceMember: WorkspaceMemberDocument | null;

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

export const findActiveWorkspaceMembershipsByUser = async (
    userId: string,
): Promise<WorkspaceMemberDocument[]> => {
    return await WorkspaceMemberModel.find({userId, isActive: true}).exec();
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

export const updateMemberProfile = async (
  memberId: string,
  data: updateMemberProfilePayloadType,
): Promise<WorkspaceMemberDocument | null> => {
  return await WorkspaceMemberModel.findByIdAndUpdate(memberId, {profile: data}, {
    returnDocument: "after",
  });
};

export const disableWorkspaceMember = async (
  memberId: string,
  disabledBy: string,
  reason?: string,
): Promise<WorkspaceMemberDocument | null> => {
  return await WorkspaceMemberModel.findByIdAndUpdate(memberId, {
    isActive: false,
    disabledAt: new Date(),
    disabledBy,
    profile: {$set: {disableReason: reason}},
  }, {
    returnDocument: "after",
  });
};

export const enableWorkspaceMember = async (
  memberId: string,
): Promise<WorkspaceMemberDocument | null> => {
  return await WorkspaceMemberModel.findByIdAndUpdate(memberId, {
    isActive: true,
    disabledAt: null,
    disabledBy: null,
    profile: {$unset: {disableReason: ""}},
  }, {
    returnDocument: "after",
  });
};

export const deleteWorkspaceMember = async (memberId: string) => {
  return await WorkspaceMemberModel.findByIdAndDelete(memberId);
};

import ProjectModel from "@/models/project.model.js";
import type {ProjectDocument, ProjectType} from "@/types/project.js";
import type { updateProjectPayloadType } from "@/validations/project.validation.js";
import type {ClientSession} from "mongoose";

export const findAllProjects = async (): Promise<ProjectDocument[] | []> => {
    return await ProjectModel.find();
};

export const findProjectsByWorkspace = async (
    workspaceId: string,
): Promise<ProjectDocument[]> => {
    return await ProjectModel.find({workspaceId})
        .sort({createdAt: -1})
        .exec();
};

export const createProject = async (
    data: ProjectType,
    session?: ClientSession,
): Promise<ProjectDocument | null> => {
    let project: ProjectDocument | null;

    if (session) {
        const [newProject] = await ProjectModel.create([data], {session});
        project = newProject as ProjectDocument;
    } else {
        project = await ProjectModel.create(data);
    }

    return project;
};

export const findProjectByQuery = async (
    query: Record<string, string>,
): Promise<ProjectDocument | null> => {
    return await ProjectModel.findOne(query).exec();
};

export const findProjectById = async (id: string): Promise<ProjectDocument | null> => {
    return await ProjectModel.findById(id).exec();
};

export const updateProject = async (
  projectId: string,
  data: updateProjectPayloadType,
): Promise<ProjectDocument | null> => {
  return await ProjectModel.findByIdAndUpdate(projectId, data, {
    returnDocument: "after",
    new: true,
  }).exec();
};

export const deleteProject = async (projectId: string): Promise<ProjectDocument | null> => {
    return await ProjectModel.findByIdAndDelete(projectId).exec();
};

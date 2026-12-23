const projectKey = (workspaceId: string) =>
  `taskflow:selected-project:${workspaceId}`;

export const readSelectedProjectId = (workspaceId: string) =>
  workspaceId ? (localStorage.getItem(projectKey(workspaceId)) ?? "") : "";

export const writeSelectedProjectId = (
  workspaceId: string,
  projectId: string,
) => {
  if (!workspaceId) {
    return;
  }
  localStorage.setItem(projectKey(workspaceId), projectId);
};

const projectKey = (workspaceId: string) =>
  `taskflow:selected-project:${workspaceId}`;

const boardKey = (workspaceId: string) =>
  `taskflow:selected-board:${workspaceId}`;

const readKey = (workspaceId: string, key: string) =>
  workspaceId ? (localStorage.getItem(key) ?? "") : "";

const writeKey = (workspaceId: string, key: string, value: string) => {
  if (!workspaceId) {
    return;
  }
  localStorage.setItem(key, value);
};

export const readSelectedProjectId = (workspaceId: string) =>
  readKey(workspaceId, projectKey(workspaceId));

export const writeSelectedProjectId = (
  workspaceId: string,
  projectId: string,
) => writeKey(workspaceId, projectKey(workspaceId), projectId);

export const readSelectedBoardId = (workspaceId: string) =>
  readKey(workspaceId, boardKey(workspaceId));

export const writeSelectedBoardId = (workspaceId: string, boardId: string) =>
  writeKey(workspaceId, boardKey(workspaceId), boardId);

# Missing Implementations in Current Application

This document lists features and parts of the application that are partially built, disconnected, or missing in the current codebase.

## 1. Regular Members Cannot View or Move Board Tasks

### Overview of feature & why need it

- Right now, only workspace owners, admins, project managers, and QA can view tasks on a board or update them.
- Regular team members and developers are blocked from seeing tasks on the board page, which makes it impossible for them to do their daily work.

### How implemented these feature & Workflow

- Update the backend task routes so any active workspace member can list tasks and open a single task.
- Allow workspace members to update task status, move tasks between columns, and edit tasks assigned to them, while keeping task deletion restricted to managers.
- Update the frontend board view so all workspace members can load and interact with the task cards instead of hiding tasks behind manager-only checks.

## 2. Profile Editing and Avatar Upload in Settings

### Overview of feature & why need it

- Users can upload a photo and enter their full name when creating an account, but once signed in, the Settings page only lets them view their details and change their password.
- A professional product should let users update their display name and profile picture at any time.

### How implemented these feature & Workflow

- Add a backend endpoint to update the signed-in user profile (full name and optional new profile picture).
- Remove the old uploaded picture when a user uploads a new one so storage stays clean.
- Add an edit profile form on the Settings page and refresh the user session data right after saving so the updated name and photo appear in the sidebar immediately.

## 3. Resend Verification Email from Login Page

### Overview of feature & why need it

- When an unverified user tries to sign in, the system blocks them and asks them to verify their email.
- However, if they closed the signup screen or lost the first email, there is no button on the login screen to send a fresh verification link.

### How implemented these feature & Workflow

- Detect the unverified account error on the login form.
- Show a clear inline notice with a "Resend verification email" button right below the login message.
- Clicking the button calls the existing verification email endpoint and shows a confirmation message.

## 4. Invited Users Switching Across Organizations

### Overview of feature & why need it

- Every user gets their own personal organization when they register.
- When a user accepts an invitation to join another person's workspace, their login session still points only to their original organization, so the shared workspace does not appear in their workspace list.

### How implemented these feature & Workflow

- Allow users to view all workspaces they belong to as an active member, or add an organization switcher in the top navigation.
- When a user switches organizations, issue an updated session cookie with the chosen organization so all boards, projects, and tasks load for that workspace.

## 5. Pending Invitation Management

### Overview of feature & why need it

- Workspace owners and admins can send invitations by email, but once sent, there is no screen to see who has not accepted yet, resend an expired invite, or cancel an invitation sent by mistake.

### How implemented these feature & Workflow

- Add a pending invitations list on the workspace Members page using the existing backend list endpoint.
- Add backend actions to resend an invitation email (with a fresh expiry date) and to cancel a pending invitation.
- Display status badges (Pending, Expired, Accepted) alongside each invited email with Resend and Cancel buttons.

## 6. Workspace Update and Delete Permission Checks

### Overview of feature & why need it

- Updating or deleting a workspace are sensitive actions that should only be allowed for workspace owners or admins.
- Currently, the workspace update and delete routes do not enforce the owner-or-admin check in the route middleware.

### How implemented these feature & Workflow

- Add the owner-or-admin access check to the workspace update and delete routes.
- Hide or disable the edit and delete workspace buttons in the frontend for members who do not have owner or admin roles.

## 7. Drag-and-Drop Task Movement on Boards

### Overview of feature & why need it

- Users currently move tasks between columns using a form or dropdown action.
- Moving cards by dragging and dropping is the standard, expected experience on a Kanban board.

### How implemented these feature & Workflow

- Add drag-and-drop support to the board columns and task cards in the frontend.
- Update the card order immediately on screen for a fast feel, then call the backend move-task endpoint to save the new column and position.
- If the save fails, return the card to its previous column and show an error message.

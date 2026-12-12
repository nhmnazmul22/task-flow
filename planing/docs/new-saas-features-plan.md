# New SaaS Features Plan

This document describes new features that will elevate TaskFlow into a complete, professional SaaS product for teams.

## 1. Task Comments and Team Mentions

### Overview of feature & why need it

- Teams need a place to ask questions, share updates, and record decisions right on the task instead of switching to external chat apps.
- Mentioning a teammate by name brings their attention directly to the task that needs their input.

### How implemented these feature & Workflow

- Create a Comment model linked to a task, workspace, and author.
- Add endpoints to list, create, edit, and delete comments on a task.
- Inside the task detail drawer, display a comment timeline with an input box that suggests workspace members when typing "@".
- When a member is mentioned, trigger an in-app notification and optional email alert.

## 2. Activity Log and Audit History

### Overview of feature & why need it

- Managers and teams need visibility into who changed a task, moved a card, or updated workspace settings.
- In SaaS products, an audit trail builds trust and helps teams trace issues quickly.

### How implemented these feature & Workflow

- Create an Activity Log model storing the actor, action type, target item (task, board, project, member), and a short summary of what changed.
- Record entries automatically when tasks are created, moved, or assigned, and when members join or change roles.
- Show a task-level history tab inside the task drawer and a workspace-level activity feed on the Workspace Overview page.

## 3. In-App Notification Center

### Overview of feature & why need it

- Without notifications, users miss task assignments, approaching due dates, and mentions unless they check every board manually.
- A notification bell keeps everyone informed without leaving the app.

### How implemented these feature & Workflow

- Create a Notification model with recipient, message, link to the item, and read status.
- Add endpoints to list recent notifications, mark one as read, and mark all as read.
- Place a notification bell with an unread count badge in the top bar; clicking an item marks it read and navigates directly to the related task or workspace.

## 4. Global Search and Quick Command Menu

### Overview of feature & why need it

- Users working across multiple workspaces and boards need a fast way to jump anywhere using the keyboard.
- A quick search bar saves clicks and makes the product feel fast and refined.

### How implemented these feature & Workflow

- Add a search endpoint that searches across workspaces, projects, boards, and tasks the user has access to.
- Add a global search modal triggered by a top-bar button or keyboard shortcut (Cmd/Ctrl + K).
- Group results by type (Tasks, Boards, Projects, Workspaces) and navigate immediately when a result is selected.

## 5. Task Subtasks, Checklists, and Labels

### Overview of feature & why need it

- Larger tasks often contain several smaller steps that need to be checked off one by one.
- Color-coded labels (such as Bug, Feature, Urgent, Design) make boards easy to scan at a glance.

### How implemented these feature & Workflow

- Add a checklist array (title and done state) and a labels list to the Task model, along with workspace-level label definitions.
- Show a small progress indicator (for example, 3 of 5 steps done) and colored label pills on each board card.
- Let users add, toggle, and remove checklist items and labels inside the task detail drawer.

## 6. File Attachments on Tasks

### Overview of feature & why need it

- Teams frequently need to attach screenshots, design mockups, or documents to a task so everyone has the full context.

### How implemented these feature & Workflow

- Add an Attachment model or array on tasks storing file name, size, type, and file path.
- Reuse the existing file upload handler with size and file-type limits to upload attachments to a task.
- Show image previews and download links inside the task detail drawer, with a delete option for the uploader or workspace managers.

## 7. Workspace Analytics and Reporting

### Overview of feature & why need it

- Team leads and business owners want to see how work is progressing without counting cards by hand.
- Visual reports help spot bottlenecks and balance workload across team members.

### How implemented these feature & Workflow

- Add a workspace summary endpoint that calculates tasks by status, tasks by priority, overdue counts, and tasks per member.
- Add an Analytics tab inside each workspace showing clean charts for completion progress and team workload.
- Allow filtering the report by project or date range (last 7 days, 30 days, or all time).

## 8. Subscription Plans, Usage Limits, and Billing

### Overview of feature & why need it

- A SaaS product needs clear plans (such as Free, Pro, and Business) so organizations can start free and upgrade as their team grows.
- Usage limits also protect server resources from abuse.

### How implemented these feature & Workflow

- Add plan fields (plan name, status, member limit, workspace limit) to the Tenant model.
- Check plan limits before creating new workspaces, adding members, or uploading large files, and show a friendly upgrade prompt when a limit is reached.
- Add a Billing page in Settings showing the current plan, current usage bars, and options to upgrade or manage payment details through a payment provider.

## 9. Dark Mode and Personal Preferences

### Overview of feature & why need it

- Many users work long hours and prefer a dark theme or compact board layout.
- Offering personal preferences makes the app comfortable for every user.

### How implemented these feature & Workflow

- Store theme preference (Light, Dark, System) in the user profile and browser storage.
- Define matching dark-mode color tokens in the global stylesheet.
- Add a theme toggle in the Settings page and sidebar menu so users can switch anytime.

## 10. Data Export (CSV) and Public Webhooks

### Overview of feature & why need it

- Businesses want to export their task lists for spreadsheets or client reports, and connect TaskFlow to other tools they use.

### How implemented these feature & Workflow

- Add an Export CSV button on boards and project views that downloads tasks with their title, status, priority, assignee, and due date.
- Add a Webhooks section in workspace settings where owners can register a destination address to receive updates when tasks are created or completed.

# Improvements to Existing Features

This document outlines practical upgrades to existing features so the application feels faster, clearer, and more reliable for daily team use.

## 1. Smarter Dashboard with Personal Work Summary

### Overview of feature & why need it

- Right now, the Dashboard only shows a list of recent workspaces and quick links.
- When users sign in, they want to immediately see what tasks are assigned to them, what is due soon, and what is overdue without clicking through multiple pages.

### How implemented these feature & Workflow

- Add a backend endpoint that gathers tasks assigned to the signed-in user across their workspaces, grouped by due today, overdue, and upcoming.
- Show summary cards at the top of the Dashboard (Assigned Tasks, Due Today, Overdue, Completed This Week).
- Clicking any task on the Dashboard opens its board directly.

## 2. Board Search, Filtering, and Sorting

### Overview of feature & why need it

- As a board grows beyond a few dozen cards, finding a specific task becomes slow.
- Teams need quick ways to focus on their own tasks or high-priority work.

### How implemented these feature & Workflow

- Add a compact filter bar above the board columns with search by title, filter by assignee, filter by priority, and a "My Tasks" toggle.
- Support sorting cards within columns by priority or due date.
- Apply filters smoothly on the client side for instant results, and keep filter choices in the page address so links can be shared.

## 3. Link Boards Directly to Projects

### Overview of feature & why need it

- Currently, projects and boards both live inside a workspace, but boards are not clearly grouped under a specific project.
- Connecting boards to projects helps teams keep work organized by product, client, or department.

### How implemented these feature & Workflow

- Add an optional project reference when creating or editing a board.
- Display boards inside the project detail view and show a project badge on each board card.
- Show simple progress counts on each project card (total tasks vs completed tasks across its boards).

## 4. Rich Task Detail Drawer

### Overview of feature & why need it

- Editing a task in a small popup modal feels cramped when tasks have longer descriptions, due dates, and assignees.
- A slide-over side panel gives room to read and update task details while keeping the board visible behind it.

### How implemented these feature & Workflow

- Replace or extend the task popup with a slide-over detail drawer when clicking a task card.
- Allow inline editing of the title, description, priority, due date, column status, and assignee.
- Show who created the task and when it was last updated at the bottom of the drawer.

## 5. Better Loading States and Visual Feedback

### Overview of feature & why need it

- Plain "Loading..." text makes pages jump when data arrives.
- Modern SaaS apps use clean placeholder shapes and smooth feedback so the app feels responsive.

### How implemented these feature & Workflow

- Replace text loading messages with lightweight placeholder skeletons that match the layout of cards, tables, and board columns.
- Keep buttons disabled with clear action labels while saving, and show clear empty states with a single primary action button when a list has no items.

## 6. Member Directory Search and Role Clarity

### Overview of feature & why need it

- In larger workspaces, scrolling through a long list of members to change a role or disable an account takes time.
- New admins also benefit from seeing what each role can do before assigning it.

### How implemented these feature & Workflow

- Add a search box and status filter (Active, Disabled) to the workspace Members page.
- Add short helper descriptions next to each role option (Owner, Admin, Project Manager, QA, Member) when inviting or updating a member.

# Task Flow - A multi-tenant task management system

## Overview

Task Flow is a multi-tenant task management system that helps teams organize tasks, projects, boards, and workspaces. It solves the problem of coordinating work across multiple tenants with role-based access control, allowing workspace owners, admins, project managers, QA, and members to collaborate effectively.

## VERY IMPORTANT

- Inspect only the code, files, and modules directly related to the requested feature before making any changes.
- Explore the entire codebase only when the user explicitly requests a full codebase exploration.
- Be simple, Approach task in a simple, Incremental way.
- Work incremental ALWAYS, Small, simple steps. Validate and check increment before moving on.
- Use LATEST apis and packages as of NOW.
- Always inspect the existing codebase before making changes.
- Ask questions when requirements are unclear.
- Follow project-specific instructions when available.
- Prioritize correctness over speed.

## MANDATORY Coding Standards / Styles

- Do not overengineer. Do not program defensively. Use exception managers only when needed.
- Identify root cause before fixing issues. Prove with evidence, then fix.
- Work incrementally with small steps. Validate each increment.
- Use latest library APIs.
- Favor clear, concise docstring comments. Be sparing with comments outside docstring.
- Favor short modules, short methods and functions. Name things clearly.
- Never use emojis in code or in print statements or logging
- Keep README.md concise
- Write clean, readable, and maintainable code.
- Follow the existing project conventions.
- Use meaningful variable, function, and component names.
- Follow DRY, KISS, and SOLID principles where appropriate.
- Prefer simple solutions over unnecessary abstractions.
- Write reusable and modular code.
- Avoid duplicate logic and unnecessary dependencies.
- Consider performance, security, and scalability.

## IMPORTANT - Debugging & Fixing

- Understand the root cause before fixing an issue.
- PROVE THE PROBLEM FIRST - don't guess.
- Try one test at a time. Be methodical.
- Don't jump to conclusions. Don't apply workarounds.
- Avoid temporary workarounds when a proper fix is possible.
- Do not modify unrelated code.
- Check for side effects after implementing a fix.
- Run relevant tests and verify the solution.

<!-- CODEGRAPH_START -->

## CodeGraph

In repositories indexed by CodeGraph (a `.codegraph/` directory exists at the repo root), reach for it BEFORE grep/find or reading files when you need to understand or locate code:

- **MCP tool** (when available): `codegraph_explore` answers most code questions in one call — the relevant symbols' verbatim source plus the call paths between them, including dynamic-dispatch hops grep can't follow. Name a file or symbol in the query to read its current line-numbered source. If it's listed but deferred, load it by name via tool search.
- **Shell** (always works): `codegraph explore "<symbol names or question>"` prints the same output.

If there is no `.codegraph/` directory, skip CodeGraph entirely — indexing is the user's decision.

<!-- CODEGRAPH_END -->

## For more Information or Workflow you need check planing directory

@planing

---
name: ariadne-path
description: Write an .ariadne.json walkthrough of a code change so the user can review it step by step with the Ariadne VS Code extension. Use when finishing a feature, ticket or bug fix, or when asked for an Ariadne file, a code path or a review walkthrough.
---

"Ariadne" (formerly Pathfinder) is a VS Code extension the user has installed that reads `.ariadne.json` files and turns them into a guided walkthrough of the code. The user imports these to review work an agent has done, so a path should explain what was built and why, in the order the code runs. When you finish a feature or ticket, or when asked to "make an ariadne file" or "make a path for this", create a `<descriptive-name>.ariadne.json` file in the root of the relevant repo, e.g. `contract-ruleset-add-flow.ariadne.json`. The extension lists every `*ariadne*.json` (and older `*pathfinder*.json`) file in the workspace on import, so keep `ariadne` in the file name.

The file is an object with a `paths` array (a bare array of paths, or a single path object, also works). Each path has:
- `label` (required): display name, e.g. the ticket number and feature name
- `id`: unique kebab-case identifier. Re-importing a file replaces the path with the same `id` (or the same `label` when there is no `id`), so keep it stable if you regenerate the file
- `summary`: one or two plain sentences on what the change does and why. It is shown at the top of the path map, so describe the feature, not the file format or the steps
- `colorName`: optional chart colour, e.g. `"charts.blue"`, `"charts.green"`, `"charts.orange"`, `"charts.red"`, `"charts.purple"`. Picked at random if left out
- `steps` (required): array of step objects in the order the code runs, starting at the entry point. Each step has:
  - `filePath` (required): path relative to the repo root with forward slashes, e.g. `"src/api/client.ts"`. Do not use absolute paths; they break when the file is shared
  - `lineNumber` (required): 1-based line number of the relevant line
  - `codeSnippet`: the trimmed text of that line. Always include it: if the code moves, the extension finds the line again by this text
  - `customLabel`: short note under about 60 characters, e.g. `"Validate request body"`. Do not prefix it with the step number; the extension shows the number already
  - `detail`: optional longer explanation of why the code is there, shown on hover and in the path map. Markdown is allowed
  - `kind`: one of `"new"` (code added for this change), `"changed"` (existing code modified), `"context"` (unchanged code included to explain the flow) or `"test"`
  - `repo`: only when the path spans more than one repository. The repo's name as in its `origin` remote URL (e.g. `"billing-api"`), with `filePath` relative to that repo's root

Leave out `creationTime`, `columnNumber` and `stepNumber`; the extension fills them in and uses the array order.

Example:

```json
{
  "paths": [
    {
      "label": "PROJ-123 Token refresh",
      "id": "proj-123-token-refresh",
      "summary": "Expired access tokens are now refreshed once before the request is retried.",
      "colorName": "charts.blue",
      "steps": [
        {
          "filePath": "src/api/client.ts",
          "lineNumber": 42,
          "codeSnippet": "if (res.status === 401 && !retried) {",
          "customLabel": "Catch the 401",
          "kind": "changed",
          "detail": "Only retries once, so a revoked refresh token cannot loop."
        },
        {
          "filePath": "src/auth/refresh.ts",
          "lineNumber": 12,
          "codeSnippet": "export async function refreshToken(): Promise<string> {",
          "customLabel": "New refresh helper",
          "kind": "new"
        }
      ]
    }
  ]
}
```

Always read the actual files to get exact line numbers and snippets before writing the file. Include only the lines a reviewer needs to follow the change, and use `"context"` steps sparingly to connect the new and changed code. For a change that has separate flows (e.g. the happy path and the error path), write one path per flow rather than one long path.

When the user pastes "Review feedback on ..." from Ariadne, it lists their comments on specific steps (file, line and code) and any steps that no longer point at their code. Address each comment in the code, then rewrite the same path file with the same `id`, updating the line numbers, snippets and notes of the steps you changed and fixing any lost steps. Ariadne reloads the file and keeps the user's ticks on steps whose code is unchanged.

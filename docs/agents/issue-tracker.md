# Issue tracker: GitHub

Issues and specs live as GitHub issues in this repository. Use the `gh` CLI; it infers the repo from `git remote -v`.

## Conventions

- **Create**: `gh issue create --title "..." --body "..."`, with a heredoc for multi-line bodies. When a skill says "publish to the issue tracker", create an issue.
- **Read**: `gh issue view <number> --comments`. When a skill says "fetch the relevant ticket", run this.
- **List**: `gh issue list --state open --json number,title,body,labels,comments --jq '[.[] | {number, title, body, labels: [.labels[].name], comments: [.comments[].body]}]'`, with `--label` and `--state` filters as needed.
- **Comment**: `gh issue comment <number> --body "..."`
- **Labels**: `gh issue edit <number> --add-label "..."` / `--remove-label "..."`

Issues and PRs share one number space: resolve a bare `#42` with `gh pr view 42`, falling back to `gh issue view 42`.

## After a merge

1. Confirm the PR merged into `main` with `gh pr view <pr> --json mergedAt,baseRefName,closingIssuesReferences`. Check the closing references against the tickets and specs the PR delivered. A mention alone does not mean the PR completed an issue.
2. Check each issue with `gh issue view <number> --json state,stateReason`. If the merged work meets the acceptance criteria and the issue is still open, run `gh issue close <number> --reason completed`. Check child tickets before closing a parent spec. Leave partial work and issues reopened for follow-up open.
3. Recheck each issue you closed. Confirm GitHub reports `CLOSED` and `COMPLETED` for the delivered work. Report any unresolved issue numbers and why they remain unresolved.

## Pull requests as a triage surface

**PRs as a request surface: no.** _(`/triage` reads this flag.)_

# mathness – tasks

Task content for the Mathness app. The app fetches `entry.json` from `raw.githubusercontent.com` and then the task files, so changes here don't need a new build.

## Structure

```
entry.json                         index (generated) + exams
topics/<topic>/_meta.json          topic name
topics/<topic>/<subtopic>/_meta.json
topics/<topic>/<subtopic>/<task>.json
```

Topic folders use the same ids as the app: `numbers`, `algebra`, `equations`, `systems`, `functions`, `sequences`, `trigonometry`, `planimetry`, `analytic`, `stereometry`, `combinatorics`, `probability`.

After adding or changing tasks, run:

```
node scripts/build-entry.mjs
```

The script validates every task and rebuilds `tree` in `entry.json`. It leaves the other fields (`api`, `compatibleVersions`, `rawUserData`, `exams`) unchanged.

## Task

Math is written in LaTeX: `$...$` inline, `$$...$$` as a separate block.

Common fields: `id`, `type`, `points`, `prompt`, `solution`, and optionally `exam` (a key from `exams` in `entry.json`), `number` (the task number in the exam paper) and `variant: "adapted"` (wording taken from the CKE adapted paper). Tasks whose `id` starts with `mathness-` are original, so they have no `exam` or `number`.

| `type` | fields |
|---|---|
| `choice` | `options: string[]`, `answer: number` (0-based index) |
| `truefalse` | `statements: [{ text, answer: boolean }]` |
| `fill` | `blanks: [{ text, answers: string[] }]` – accepted answers |
| `open` | `answer: string` – final result |
| `proof` | `solution` only |
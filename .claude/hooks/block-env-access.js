#!/usr/bin/env node
// PreToolUse hook (matcher: Bash|Read|Edit|Write|NotebookEdit|Grep|Glob).
// Blocks tool calls that reference .env files (.env, .env.local, .envrc, ...)
// so secrets can't be read or changed via shell commands or file tools.
// Template files (.env.example, .env.sample, .env.template) are allowed.
// Exit 2 = block the tool call; stderr is fed back to Claude.

// tool_input fields that can carry a path or a shell command, across tools:
//   Bash: command | Read/Edit/Write: file_path | NotebookEdit: notebook_path
//   Grep/Glob: path, glob (Grep's regex `pattern` is deliberately not checked,
//   so searching code for e.g. "process.env" still works)
const FIELDS = ["command", "file_path", "notebook_path", "path", "glob"];
const ENV_REF = /(?:^|[^\w])(\.env[\w.\-]*)/g;
const TEMPLATE = /\.env\.(example|sample|template)$/;

let raw = "";
process.stdin.on("data", (chunk) => (raw += chunk)).on("end", () => {
  let input = {};
  try {
    input = JSON.parse(raw)?.tool_input ?? {};
  } catch {
    process.exit(0); // unparseable input: don't block unrelated tool calls
  }

  for (const field of FIELDS) {
    const value = input[field];
    if (typeof value !== "string") continue;
    for (const m of value.matchAll(ENV_REF)) {
      if (!TEMPLATE.test(m[1])) {
        console.error(
          `Blocked: this tool call references a .env file (${m[1]} in ${field}), ` +
            "which is protected by project policy. " +
            "Ask the user to run it themselves (! <command>) or to adjust the hook."
        );
        process.exit(2);
      }
    }
  }
  process.exit(0);
});

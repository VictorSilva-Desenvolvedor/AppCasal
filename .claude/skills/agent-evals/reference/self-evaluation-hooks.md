# Optional reminder hooks for `self-check` (Claude Code)

Opt-in. The hooks only **print a reminder**; they do not run the evaluation. Manual use —
running `self-check` as the last step of a non-trivial task — is the recommended, most
reliable way and needs no configuration.

Add to the `hooks` object of `.claude/settings.json` (project) or `~/.claude/settings.json`
(user), or to a plugin's `hooks/hooks.json`. To write and test hooks, use the
`hook-creator` skill.

Session end:

```json
{
  "hooks": {
    "Stop": [
      {
        "hooks": [
          {
            "type": "command",
            "command": "echo '[Self-Eval] Session complete. Consider running the agent-evals self-check to rate your output.'"
          }
        ]
      }
    ]
  }
}
```

`Stop` needs no `matcher` (also optional for `Notification`, `UserPromptSubmit`,
`SubagentStop`).

After shell verification:

```json
{
  "hooks": {
    "PostToolUse": [
      {
        "matcher": "Bash",
        "hooks": [
          {
            "type": "command",
            "command": "echo '[Self-Eval] If this command completed verification for a non-trivial task, consider the agent-evals self-check.'"
          }
        ]
      }
    ]
  }
}
```

Keep the matcher to the tool name. If your harness supports filtering on the command
text, use a word-boundary regex such as `\b(pytest|npm test|go test)\b`, never a bare
`test` substring (it matches `latest`, `contest`…).

Feeding the heuristic script from a hook: capture the last agent output to a file first,
then run `python <skill-dir>/scripts/self_evaluate.py --output <file>`. On Windows use
`python`, not `python3` (the Store stub may intercept `python3`).

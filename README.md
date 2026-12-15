# Prompt Master

Turns a rough prompt into a clear, well-structured one before you send it.

Type your draft in the prompt box, then press **✨ Prompt Master** in the band above the box (or run `/prompt-master`). The draft is sent to Sonnet with prompt-engineering instructions, and the rewrite replaces your draft in the box so you can review or edit it before sending. Press **Undo** to put your original draft back. It keeps your intent, names, paths and code, and never invents requirements.

## Install

At the prompt of a Claude Code session:

```
/plugin install prompt-master --marketplace b2vp545yzt-ops/claude-prompt-master
```

Answer `y` to add the marketplace, then pick a scope (user scope makes it available in every session on that computer).

From a shell:

```
claude plugin install prompt-master --marketplace b2vp545yzt-ops/claude-prompt-master
```

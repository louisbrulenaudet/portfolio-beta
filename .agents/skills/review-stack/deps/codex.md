---
id: codex
summary: Codex project permissions, hooks, instructions and skills
families: [agents]
packages: []
paths: [.codex/**, AGENTS.md, **/AGENTS.md, hooks/**, .agents/skills/monorepo-agent-setup/**]
version_cmd: codex --version
---

# Codex

## Ground truth

Check the installed CLI against official OpenAI Codex documentation and release notes. Verify event payloads, trust, permissions, subagent limits, skill discovery and instruction precedence.

## Scope

Read `.codex/config.toml`, `.codex/hooks.json`, `.codex/agents/`, `.codex/rules/`, `.codex/instructions/`, `hooks/`, workspace guides and project skills.

## Probe

Check startup, path matching, compaction, concurrent events and stop retries. Inspect guard failure paths and credential exclusions. Keep project permissions narrow and preserve human-only reviews. Verify documentation MCP definitions and personal configuration boundaries. Report unsupported settings with evidence.

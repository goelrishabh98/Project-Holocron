---
title: "Local AI Agent Mesh: Hermes and Mission Control"
slug: "local-ai-agent-mesh"
tagline: "Role-scoped AI agents running on a self-hosted local model, with a task dashboard"
date: 2026-12-11
tags: ["software", "AI agents", "LLM", "infrastructure"]
featured: false
status: "active"
---

## Overview

A multi-agent setup on a personal workstation. Six role-scoped agents (main, researcher, writer, coder, planner, ops) run on one gateway using the Hermes Agent framework; each has its own memory, role and skills. A local language model is served on the workstation's GPU, with hosted models used for some roles. Mission Control is a web dashboard over the agents with activity, a task board, agent and memory views, and a schedule of recurring jobs.

## Technical Details

- Companion tools (mesh-tools): switching local model profiles, long batch jobs over files on the local model, CPU speech-to-text, and semantic search over the notes vault
- Scheduled jobs: nightly homelab check, nightly paper triage, weekday morning summary
- Automated test suite for the tools (144 passing on 7 December 2026)

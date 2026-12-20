---
title: "Atlas: Agent-Maintained Notes System"
slug: "atlas-notes-system"
tagline: "Private notes website and command-line tool over a Markdown vault kept up to date by AI agents"
date: 2026-12-20
tags: ["software", "knowledge management", "AI agents", "Python"]
featured: false
status: "active"
---

## Overview

Atlas is a private website and command-line tool over a Markdown vault. AI agents write most of its content (project logs, decisions, documentation) while the owner reads and comments; comments are routed back to the agents. The vault keeps snapshot history of every change. It went live on 20 December 2026.

## Technical Details

- Every project shares one structure: home note, log, decisions, docs, experiments, papers, meetings
- Commands for logging work, recording decisions and importing documentation from code repositories
- Semantic search over the vault

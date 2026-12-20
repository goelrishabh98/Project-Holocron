---
title: "HarvestCoDesign"
slug: "harvestcodesign"
tagline: "Research tool for placing energy harvesters on a machine without degrading its task"
date: 2026-12-02
tags: ["energy harvesting", "co-design", "software", "research"]
featured: false
status: "active"
---

## Overview

HarvestCoDesign (a working title) is a research project on finding where on a machine to place energy harvesters, and how much power they would give, without degrading the machine's own task. It works from the machine's documents (datasheets, manuals, specification sheets, URDF robot descriptions), with simulation and measurement planned to replace document estimates where they exist. Every value carries a unit, a confidence tier and its source, and when the inputs cannot support an answer the tool says what is missing instead of guessing.

## Status

In progress. A working command-line tool and web app exist; some of its planned milestone gates are met and others are not.

## Technical Details

- Python package with a shared core library, an MCP server and a web app
- Reads robot descriptions and CAD geometry, with an interactive 3D view
- Reuses the Pneumag electromagnetic model as one energy domain
- Literature review of related work done before building

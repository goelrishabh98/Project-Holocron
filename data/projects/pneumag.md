---
title: "Pneumag: Pneumatic-Magnetic Energy Harvester"
slug: "pneumag"
tagline: "Self-powered instrumented trekking pole that harvests energy and senses gait from its own signal"
date: 2026-11-26
tags: ["energy harvesting", "power electronics", "physics modeling", "embedded", "PCB"]
featured: false
status: "active"
---

## Overview

Pneumag is a self-powered instrumented trekking pole. A magnet levitates between two fixed end-magnets inside the pole tip, is driven by a pneumatic bellows on each foot plant, and sweeps flux through four coils. Each pole plant is both an energy packet and a data point: the harvester's own electrical signal doubles as the only sensor, for gait, terrain and fatigue analysis with machine learning.

Pneumag is a chapter of the PhD dissertation. It is at the design and modeling stage with a hardware pre-prototype; it is in progress, not a finished result.

## Technical Details

- Lumped-parameter electromechanical physics model of the harvester, used to size the rest of the design
- Power-management boards designed in KiCad
- Load budget study for a low-power wireless beacon
- Hike analytics pipeline for gait, terrain and fatigue, developed on synthetic data
- Application-driven design tool for sizing harvesters across scales (planned)
- Python package with an automated test suite

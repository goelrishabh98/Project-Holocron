---
title: "Sweepy: Acoustic Spectroscopy for Material Identification"
slug: "sweepy"
tagline: "Low-cost acoustic system that identifies materials from a one-second sound sweep"
date: 2026-03-26
tags: ["acoustic sensing", "machine learning", "signal processing", "material identification"]
featured: false
status: "active"
---

## Overview

Sweepy is a system that uses acoustic excitation to identify materials, in the way optical spectroscopy uses light. A low-cost insulated box holds a speaker and a microphone; a sine sweep is played, the reflected sound is recorded, and the material is classified from its frequency-domain response. Five material classes are used: glass, metal, organic, paper and plastic. The manuscript abstract reports an accuracy over 98% regardless of the material's form factor.

## Status

A manuscript is in preparation. A preprint dated 26 March 2026 is held in the notes vault; it has not been recorded as accepted or published. The research is also being reframed as an open-source acoustic fingerprinting framework (acoustikit) with material identification as its flagship application.

## Technical Details

- Differential fingerprinting: a control recording of the empty box is subtracted from the recording with the material present
- Classification with a scaler, PCA and logistic regression pipeline on spectral features
- Evaluated with 10-fold and leave-one-out (LOSO) validation
- Hardware: insulated box rig with a speaker and microphone on a common face

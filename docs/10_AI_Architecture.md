# AI Architecture

## Document Information

| Field | Value |
|-------|-------|
| Document | AI Architecture |
| Version | 1.0 |
| Status | LOCKED |
| Last Updated | 04 August 2026 |
| Project Codename | Atlas (Temporary) |

---

# Purpose

This document defines the technical architecture of the AI system.

It explains how different components interact to:

- Understand the user  
- Learn from interactions  
- Generate personalized itineraries  
- Improve over time  

---

# High-Level Architecture

```
User
 ↓
Interview Engine
 ↓
Traveler Genome (Memory)
 ↓
AI Core (LLM + Logic)
 ↓
Decision Engine
 ↓
Planner Engine
 ↓
Output (Itinerary / Suggestions)
```

---

# Core Components

## 1. LLM Core

### Purpose

The central intelligence layer responsible for:

- Understanding user input  
- Generating responses  
- Reasoning about travel decisions  

---

### Initial Approach (MVP)

Use local LLM:

- Qwen (recommended)
- LLaMA (alternative)

Run via:

- Ollama (local inference)

---

### Why Local First

- No API cost  
- Full control  
- Privacy-friendly  
- Offline capability  

---

## 2. Interview Engine

### Purpose

Handles conversation and extracts structured data.

### Responsibilities

- Ask questions  
- Interpret answers  
- Update Traveler Genome  

---

## 3. Traveler Genome (Memory Layer)

### Purpose

Stores everything known about the user.

### Structure

- Preferences  
- Behavior  
- History  
- Constraints  
- Confidence scores  

---

### Storage Options (MVP)

- JSON (simple start)
- SQLite (upgrade)

---

## 4. Memory Manager

### Purpose

Controls how memory is:

- Stored  
- Retrieved  
- Updated  

---

### Responsibilities

- Merge new data  
- Handle conflicts  
- Track confidence  
- Maintain history  

---

## 5. Decision Engine

### Purpose

Makes structured decisions using:

- Traveler Genome  
- Current trip context  

---

### Responsibilities

- Prioritize options  
- Evaluate trade-offs  
- Filter irrelevant choices  

---

## 6. Planner Engine

### Purpose

Generates the actual itinerary.

---

### Responsibilities

- Select destinations  
- Organize timeline  
- Balance activities  
- Respect constraints  

---

## 7. Tool Layer (Future)

### Purpose

External actions like:

- Booking hotels  
- Flights  
- Payments  

---

### MVP

Not implemented initially.

---

## 8. Feedback Loop

### Purpose

Continuously improve the system.

---

### Inputs

- User feedback  
- Selections  
- Rejections  
- Edits  

---

### Outputs

- Updated Traveler Genome  
- Better future recommendations  

---

# Data Flow

```
User Input
 ↓
LLM Understanding
 ↓
Interview Engine Extraction
 ↓
Memory Update (Genome)
 ↓
Decision Engine
 ↓
Planner Engine
 ↓
Response Generation
```

---

# Memory Layers

## 1. Short-Term Memory

- Current conversation  
- Temporary context  

---

## 2. Long-Term Memory

- Traveler Genome  
- Persistent data  

---

## 3. Session Memory

- Current trip details  
- Active preferences  

---

# AI Interaction Model

## Hybrid Approach

Use:

- LLM → Language & reasoning  
- Structured Logic → Decisions  

---

### Why Hybrid?

Pure LLM:

❌ Unpredictable  
❌ Hard to control  

Hybrid:

✅ Reliable  
✅ Explainable  
✅ Scalable  

---

# Prompt Strategy

The LLM should receive:

- Current user input  
- Relevant Traveler Genome data  
- Task instruction  

---

### Example Prompt Structure

```
User: "Plan my trip to Italy"

Context:
- Budget: Mid-range
- Travel Style: Relaxed
- Interests: Food, Culture

Task:
Generate a personalized itinerary
```

---

# Model Selection Strategy

## MVP

- Qwen (fast, strong reasoning)
- 7B–14B size preferred

---

## Upgrade Path

- Larger local models
- Fine-tuned models
- Cloud hybrid (later)

---

# Modularity

Each component should be independent:

- Interview Engine  
- Memory Manager  
- Planner  

---

This allows:

- Easy upgrades  
- Testing  
- Replacement  

---

# Scalability Plan

## Phase 1

- Local execution  
- Single-user  

---

## Phase 2

- Multi-user backend  
- Database integration  

---

## Phase 3

- API integrations  
- Real-time data  
- Booking automation  

---

# Design Principles

The architecture should be:

- Modular  
- Scalable  
- Interpretable  
- Cost-efficient  
- Privacy-first  

---

# Summary

The system combines:

LLM Intelligence  
+ Structured Memory  
+ Decision Logic  

to create a personalized travel planning experience.

---

# Document Status

**Version:** 1.0  
**Status:** LOCKED
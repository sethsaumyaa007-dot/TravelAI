# MVP Roadmap

## Document Information

| Field | Value |
|-------|-------|
| Document | MVP Roadmap |
| Version | 1.0 |
| Status | LOCKED |
| Last Updated | 04 August 2026 |
| Project Codename | Atlas (Temporary) |

---

# Purpose

This document defines what to build, in what order, and how to reach a working MVP quickly.

The goal is not perfection.

The goal is a **working AI travel planner with memory and personalization**.

---

# MVP Definition

A successful MVP should:

- Talk to the user (CLI)
- Ask smart questions
- Build a Traveler Genome
- Generate a basic itinerary
- Improve slightly over interactions

---

# What NOT to Build (Yet)

Avoid:

- Payments  
- Booking integrations  
- Complex UI  
- Multi-user system  
- Cloud deployment  
- Advanced optimization  

Focus only on core intelligence.

---

# MVP Components

## Must Have

- CLI interface  
- Interview Engine  
- Traveler Genome (JSON)  
- Memory Manager  
- LLM integration (Ollama)  
- Basic Planner  

---

## Nice to Have

- Simple scoring system  
- Feedback loop  
- Basic logging  

---

# Development Phases

---

## Phase 1 — Core Setup (Day 1)

### Goal

Get the system running.

### Tasks

- Setup project environment (uv)  
- Install dependencies  
- Run Ollama model (Qwen)  
- Create basic folder structure  
- Write a simple `main.py`  

### Output

User can type input and get response from LLM.

---

## Phase 2 — CLI Chat System (Day 1–2)

### Goal

Create conversation loop.

### Tasks

- Build CLI interface  
- Add conversation history  
- Connect LLM responses  

### Output

Basic chatbot working locally.

---

## Phase 3 — Traveler Genome (Day 2)

### Goal

Store user data.

### Tasks

- Create JSON schema  
- Load/save genome file  
- Update basic fields  

### Output

System remembers user preferences.

---

## Phase 4 — Interview Engine (Day 2–3)

### Goal

Ask intelligent questions.

### Tasks

- Define key questions  
- Build question logic  
- Update genome from answers  

### Output

System learns from user.

---

## Phase 5 — Memory Manager (Day 3)

### Goal

Handle updates properly.

### Tasks

- Confidence scoring  
- Merge logic  
- Conflict handling  

### Output

Reliable memory system.

---

## Phase 6 — Basic Planner (Day 3–4)

### Goal

Generate itinerary.

### Tasks

- Use LLM with context  
- Inject genome data  
- Generate simple plan  

### Output

Personalized itinerary.

---

## Phase 7 — Feedback Loop (Day 4)

### Goal

Improve over time.

### Tasks

- Capture user reactions  
- Update genome  
- Adjust recommendations  

### Output

System adapts.

---

# MVP Flow

```
User Input
 ↓
CLI Chat
 ↓
Interview Engine
 ↓
Update Genome
 ↓
Planner
 ↓
Itinerary Output
```

---

# Success Criteria

MVP is complete when:

- System runs locally  
- User can chat naturally  
- Preferences are remembered  
- Itinerary is generated  
- Output improves slightly over time  

---

# Timeline

| Phase | Duration |
|------|--------|
| Setup | 1 day |
| Chat System | 1–2 days |
| Genome | 1 day |
| Interview Engine | 1–2 days |
| Memory Manager | 1 day |
| Planner | 1–2 days |
| Feedback | 1 day |

**Total: ~5–7 days**

---

# Development Rules

- Build small, test fast  
- Do not overcomplicate  
- Keep everything modular  
- Focus on working features  
- Ignore edge cases initially  

---

# Future After MVP

Once MVP works:

- Add UI (Streamlit / Web)  
- Add APIs (booking, maps)  
- Add real-time data  
- Improve model performance  
- Add multi-user support  

---

# Summary

The MVP is about proving one thing:

**An AI that learns about you can plan better trips over time.**

---

# Document Status

**Version:** 1.0  
**Status:** LOCKED
# Tech Stack

## Document Information

| Field | Value |
|-------|-------|
| Document | Tech Stack |
| Version | 1.0 |
| Status | LOCKED |
| Last Updated | 04 August 2026 |
| Project Codename | Atlas (Temporary) |

---

# Purpose

This document defines the technologies, frameworks, and tools used to build the system.

The goal is to keep the stack:

- Simple  
- Fast to build  
- Cost-efficient  
- Scalable later  

---

# Core Philosophy

Start lean.

Avoid overengineering.

Build a working system first, then scale.

---

# Primary Language

## Python

### Why

- Strong AI/ML ecosystem  
- Easy to prototype  
- Works well with LLMs  
- Large community support  

---

# AI Layer

## LLM Runtime

### Ollama

Used to run local models.

---

### Models (MVP)

- Qwen (recommended)
- LLaMA (alternative)

---

### Why

- No API cost  
- Local execution  
- Privacy-first  

---

# Backend

## FastAPI

### Purpose

- API layer  
- Connect frontend with AI system  
- Handle requests  

---

### Why

- Fast  
- Lightweight  
- Async support  
- Easy to scale  

---

# Frontend (MVP)

## Option 1: CLI (Recommended Start)

- Simple terminal interface  
- Fastest to build  
- Focus on AI logic first  

---

## Option 2: Streamlit (Optional Upgrade)

- Quick UI  
- Good for demos  

---

# Database

## Phase 1

### JSON Storage

- Store Traveler Genome  
- Simple and flexible  

---

## Phase 2

### SQLite

- Structured storage  
- Better querying  

---

## Phase 3

### PostgreSQL (Future)

- Scalable multi-user system  

---

# Memory Handling

Custom Python modules:

- Memory Manager  
- Genome Updater  

---

# Project Structure

```
ai/
backend/
database/
frontend/
docs/
tests/
```

---

# Key Libraries

## AI & ML

- transformers  
- sentence-transformers (optional)  
- numpy  
- pandas  

---

## Backend

- fastapi  
- uvicorn  

---

## Utility

- pydantic  
- python-dotenv  

---

## Future Additions

- langchain (optional)  
- chromadb / faiss (vector search)  
- redis (caching)  

---

# Local Development Setup

## Package Manager

### uv

Used for:

- Dependency management  
- Virtual environment  

---

## Run Commands

```
uv venv
uv pip install -r requirements.txt
uv run main.py
```

---

# LLM Setup

Install Ollama.

Run model:

```
ollama run qwen
```

---

# Environment Variables

Use `.env` file for:

- Configs  
- Paths  
- Future API keys  

---

# Logging

Basic logging system for:

- Debugging  
- Tracking behavior  

---

# Testing

## pytest

Used for:

- Unit tests  
- Component testing  

---

# Version Control

## Git

---

# Deployment (Future)

## Phase 1

- Local only  

---

## Phase 2

- Cloud VM (AWS / GCP)  

---

## Phase 3

- Full-scale deployment  

---

# Design Principles

The tech stack should be:

- Simple  
- Modular  
- Replaceable  
- Scalable  

---

# Summary

This stack enables:

- Local AI execution  
- Fast prototyping  
- Smooth scaling  

without unnecessary complexity.

---

# Document Status

**Version:** 1.0  
**Status:** LOCKED
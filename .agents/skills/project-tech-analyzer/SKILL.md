---
name: project-tech-analyzer
description: Dissect a software project from its folder structure, configuration files, and source code to generate a comprehensive technical report of all technologies, libraries, architecture patterns, and engineering techniques used, and export it as a downloadable file if requested. Use when the user asks to analyze, dissect, document, or generate a report on what technologies, frameworks, libraries, or programming techniques were used in their project.
---

# Project Tech Analyzer

Analyze a software project's directory structure, configuration files, and core source code to inventory every technology, library, architectural pattern, and engineering technique applied, producing a structured technical report ready for documentation, resumes, or export.

## When to Use

- The user wants to dissect or inventory a project to see what technologies, frameworks, libraries, and coding techniques were used.
- The user wants to generate a technical summary or exportable report (Markdown, DOCX, PDF) of their project's tech stack and implementation details.
- The user provides a folder tree, dependency manifests (`package.json`, `pubspec.yaml`, `pom.xml`, `requirements.txt`, `docker-compose.yml`, etc.), database schemas, or core code snippets for technical documentation.

## Core Principles

- **Evidence-Based Extraction:** Only list technologies, patterns, and techniques that are demonstrably present in the provided files or clearly implied by the project layout. Never fabricate features or libraries that are not supported by the input.
- **Role-Driven Categorization:** Do not just dump raw package names. Explain *why* each dependency or technique exists in the project and what specific problem it solves.
- **Direct Workspace Inspection (IDE/CLI Mode):** When running inside an IDE or CLI agent environment with filesystem access, proactively inspect the workspace folder tree, dependency manifests (`package.json`, `pubspec.yaml`, `pom.xml`, `requirements.txt`, `docker-compose.yml`), database schemas, and key entry-point/service files directly rather than asking the user to paste them manually.

## Execution Workflow

1. **Gather and Inspect Project Artifacts**
   - Scan the workspace directory structure, dependency files, build/deployment configs, database schemas, and core source files.
   - If critical layers (e.g., backend or database) are not in the current workspace, note what was provided and proceed with analyzing the available artifacts.

2. **Categorize the Tech Stack**
   - Organize all identified tools and dependencies into a structured Markdown table covering:
     - **Layer / Domain:** Frontend, Backend, Mobile, Database, State Management, Realtime/Networking, DevOps/Tooling, Testing.
     - **Technology / Library:** Exact name and version (from manifests).
     - **Role in Project:** Concrete function within this specific application.

3. **Extract Engineering Techniques and Architecture**
   - Identify the overarching architectural style (e.g., Monorepo, MVC, Layered/Clean Architecture, Client-Server, Event-Driven).
   - List concrete programming techniques, protocols, and design patterns evidenced in the code or structure (e.g., JWT authentication, WebSockets/Socket.IO, database transactions, connection pooling, optimistic UI updates, rate limiting, middleware pipelines, custom hooks/providers).
   - Highlight notable implementation strengths or technical highlights suitable for a thesis report, portfolio, or CV.

4. **Format and Export the Report**
   - Present the complete, well-structured technical report directly in the response using clear headings and tables.
   - If the user asks to export or save the report as a file (e.g., `TECH_REPORT.md`), write it directly into the workspace or designated docs folder.

## Gotchas

- Avoid turning this into a harsh code roast or interview quiz; keep the tone objective, analytical, and constructive so the output serves directly as formal documentation.
- Avoid listing dozens of minor transitive sub-dependencies without grouping them; focus on primary frameworks, meaningful libraries, and distinct engineering techniques.

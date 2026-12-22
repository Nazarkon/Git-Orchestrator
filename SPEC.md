# Spec: first version

Details: [docs/specs/workflow-canvas-spec.md](docs/specs/workflow-canvas-spec.md) (local only). Contexts: [docs/bc-map.md](docs/bc-map.md).

## Goals

- Design a GitHub Actions workflow visually, without writing YAML by hand.
- Show valid YAML generated from the graph.
- Be demonstrable as a portfolio project at a public URL.

## Non-goals

- YAML to graph editing (phase 2).
- GitHub API, pushing workflows, authentication.
- `matrix`, `if:`, job `outputs`, reusable workflows, services, containers.
- Multiple workflows or files per session.

## Key decisions

- The graph is the source of truth; YAML is generated one way.
- Two contexts: Workflow Authoring (core) and Canvas. YAML export is part of Authoring.
- Only job to job dependencies are stored (`needs`). Trigger arrows are derived.
- Canvas positions and selection never reach the YAML.

## Acceptance criteria

- [ ] The app opens with a sample workflow.
- [ ] The user can add a trigger and jobs, and connect jobs with dependency arrows.
- [ ] Cycles, duplicate or invalid job ids, a job without steps and a trigger without events are refused.
- [ ] Steps are edited in the inspector; a step has either `run` or `uses`.
- [ ] A YAML preview updates as the graph changes and validates against the GitHub workflow schema.
- [ ] The YAML can be copied and downloaded as a `.yml` file.
- [ ] Work is autosaved to `localStorage` and survives a reload.
- [ ] The app is deployed at a public URL.

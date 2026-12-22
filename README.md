# Git-Orchestrator

A visual editor for GitHub Actions workflows. You add a trigger and jobs on a canvas, connect them with dependency arrows and edit steps in a side inspector, without writing YAML by hand. The graph is the source of truth and the YAML is generated from it, one way only. The current goal is a read-only MVP that can be shown in a portfolio. It is a solo pet project that runs entirely in the browser.

## Run

```sh
pnpm install
make dev    # start the app
make test   # run the tests
make lint   # lint, including import boundaries
```

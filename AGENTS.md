# Connect 3 contributor guide

Build an original single-player match-3 duel. The first milestone runs entirely in the browser. See [README.md](README.md) for build and test commands.

## Before editing

Read [the roadmap](ROADMAP.md) for the current phase. Review [art direction](ART_DIRECTION.md) with the owner before implementing gameplay or producing final assets. Treat names, palette, balance values and dimensions as proposals until reviewed.

## Engineering conventions

- Use JavaScript ES modules. Keep simulation independent of the DOM, Three.js, Node APIs and wall-clock time.
- Follow [the rules](SPEC.md) and [architecture](ARCHITECTURE.md). Resolve randomness through explicit versioned state. Never give the AI future tile information.
- Keep source art, generated atlases and UI text separate. Use original artwork and document provenance.
- Make focused commits. Document rule changes, replay compatibility and user-visible changes in [the changelog](CHANGELOG.md).
- Keep the playable build offline-capable. Node.js is for development, packaging and testing only.

## Mandatory end-to-end testing

**Every task that creates or changes code, or changes behaviour, must include passing automated end-to-end (E2E) coverage in the same change.** This includes refactors, fixes, test infrastructure, configuration, CI, packaging and assets that affect runtime output. Never defer coverage to a later integration ticket.

1. Define an observable outcome in the issue before implementation. Add or extend a deterministic E2E scenario for each affected flow. For unchanged behaviour, identify and run the existing scenario if it already covers the change fully.
2. Exercise the real entry point through to the final observable result. Use Playwright against the built game for player-facing changes. Drive real input and assert rendered state, including failure or recovery paths where applicable. Do not stub the feature under test.
3. For standalone engine work before the UI exists, drive a complete scenario through the public engine API from seed or snapshot to a settled state or terminal result. Add browser coverage in the same change that exposes it to players. For tooling, execute the actual command or workflow in a clean fixture and verify its outputs and failure handling.
4. Add focused unit and integration tests as appropriate. These and manual playtesting alone cannot satisfy the E2E requirement. Every bug fix needs a reproducible regression scenario that fails before the fix and passes afterwards.
5. Run affected E2E tests locally and the full automated suite in CI before merge once CI exists. Bootstrap tasks must run their own E2E checks from the first code change. Record the scenario, command or workflow link, fixture or seed, expected result and actual result on the issue or PR. Attach useful traces or screenshots for failures.
6. **Do not declare completion, close the issue or merge with missing, skipped, blocked, flaky or failing required checks.** Report the blocker and keep the issue open. Only documentation-only or concept-review tasks with no code or behaviour change may mark E2E inapplicable, with a written reason.

## Delivery workflow

- Reference the GitHub issue in each implementation PR. Keep branches focused and identify dependencies before starting.
- Include acceptance criteria, E2E evidence and relevant documentation changes in the PR. Keep the milestone scope in [the specification](SPEC.md).

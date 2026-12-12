# Connect 3 contributor guide

Build an original single-player match-3 duel. The first milestone runs entirely in the browser. The repository starts with planning documents only.

## Before editing

Read [the roadmap](ROADMAP.md) for the current phase. Review [art direction](ART_DIRECTION.md) with the owner before implementing gameplay or producing final assets. Treat names, palette, balance values and dimensions as proposals until reviewed.

## Engineering conventions

- Use JavaScript ES modules. Keep simulation independent of the DOM, Three.js, Node APIs and wall-clock time.
- Follow [the rules](SPEC.md) and [architecture](ARCHITECTURE.md). Resolve randomness through explicit versioned state. Never give the AI future tile information.
- Keep source art, generated atlases and UI text separate. Use original artwork and document provenance.
- Make focused commits. Document rule changes, replay compatibility and user-visible changes in [the changelog](CHANGELOG.md).
- Add a deterministic fixture for each gameplay bug. Run relevant engine and browser checks, reporting commands and any skipped checks. No executable scripts exist yet.
- Keep the playable build offline-capable. Node.js is for development, packaging and testing only.

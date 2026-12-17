# Working on fistron.io

Fistron's website, https://fistron.io: an Astro site with static output and
three small Workers (the forms, the installer at get.fistron.io and the
registry's gate). The README says how it is built and hosted.

**The shared knowledge base** of all of Fistron's repositories, for people
and for AI agents (Claude, Codex or another), is in the private
fistron-control-plane repository: start at its `AGENTS.md`. It says who
decides, what is never done, how work is numbered, delivered, reviewed and
handed over, and links the checks of every repository. This file adds only
what is local here and wins where the two differ.

## Development and tests

Node.js 22.12 or newer.

```bash
npm ci
npm run check && npm run build
python3 scripts/engineering_practices.py check
```

## Local rules

- Copy belongs in `src/content/en/*.yaml`, not in components.
- The site makes no requests to third-party hosts.
- What the site says of a plan, a price or a legal text is checked against
  its source by `npm run check`; change the source, never the check.
- Nothing is deployed from a branch: a merge to `main` is built and a
  person deploys it.

<!-- engineering-practices:begin sha256=db4835ccb076185a420b7410a3a99951ee2e3ba36aa98283116751844e5cc1b2 copied from Fistron's knowledge base: change it there and run its sync, never here -->
## Engineering practices

Fistron is written by Google's engineering practices, the pack its own
review ships (`google-eng-practices@1`):

- A function does one thing and stays small enough to follow, within the
  limits of the pack's rule `complexity.functions`. Where a repository's
  CI reports the functions over them, a new function stays within them,
  and a function over them does not grow.
- A name says what the thing is. Branching stays shallow: return early.
- A shared rule lives in one place. Logic is not copied without a reason
  said beside the copy.
- No abstraction before a second use needs it.
- A comment says why, not what the code does.
- A fix comes with the regression test that fails without it.
- A refactoring changes no behaviour and no public interface, and comes
  apart from a change of behaviour.
- A change is small and can be reverted alone.
- Every change leaves the code's health as it was or better.
<!-- engineering-practices:end -->

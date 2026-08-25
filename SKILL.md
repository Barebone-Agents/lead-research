---
name: lead-research
description: Use when the user wants to find leads, prospects, or people/companies with a specific pain point on the open web (Reddit, X/Twitter, Hacker News, Indie Hackers, dev.to, Product Hunt, LinkedIn, Medium). Invoke for requests like "find leads for X", "who's complaining about Y", "prospect research", "find people with this problem".
---

# lead-research

Runs an Exa-search-based lead-research pipeline: searches for first-person
pain/trigger statements (the way a real prospect would actually phrase the
problem, not generic keywords), run separately per source so no one platform
drowns out the others, deduped by URL.

## Prerequisites

- `EXA_API_KEY` — get one free at https://exa.ai (Dashboard → API Keys). If
  the user doesn't have one, tell them where to get it before proceeding.
- Node.js ≥ 20.

## How to run it

1. From this skill's directory, install dependencies once if `node_modules`
   is missing (there are none currently — this package has zero runtime
   dependencies, so this step is normally a no-op).
2. Make sure `EXA_API_KEY` is available — either already exported in the
   environment, or in a `.env` file in the **current working directory**
   (checked first) or in this skill's own directory (checked second).
3. Run:
   ```bash
   node bin/cli.js
   ```
   from this skill's directory.

## ICP handling — ask, don't assume

The pipeline needs an ICP (ideal customer profile) as a set of first-person
pain-statement seeds, e.g. *"my Indian bank account got frozen after
receiving a crypto payment"* — not generic keywords like "US LLC formation".

- If `./icp.config.json` already exists in the current working directory,
  the script loads it automatically and runs — no need to ask anything.
- If it does not exist, the script itself will interactively prompt (via
  stdin) for: a short ICP name, 1+ pain-statement seeds, which source groups
  to search (reddit / x / maker / linkedin), and domains to exclude. **Before
  running it**, if you (Claude) already know the user's ICP from the
  conversation, consider writing `icp.config.json` yourself instead of
  relying on the interactive prompt — write it as:

  ```json
  {
    "name": "short-slug",
    "seeds": ["first-person pain statement 1", "..."],
    "sourceGroups": ["reddit", "x", "maker", "linkedin"],
    "excludeDomains": []
  }
  ```

  Otherwise, run the script directly and relay its prompts to the user.

## Output

Results are printed (top 10) and saved to `./output/leads-<timestamp>.json`
in the current working directory, alongside total Exa spend for the run.
Report the file path, the number of unique leads found, and the spend back
to the user — don't just dump the raw JSON.

## Files

- `src/exa.js` — Exa `search`/`contents` REST adapter (per-call cost tracked)
- `src/sources.js` — the domain groups searched separately
- `src/icp.js` — loads `icp.config.json` or prompts for it
- `src/env.js` — minimal `.env` loader (no dependency on the `dotenv` package)
- `src/run.js` — builds queries (seeds × source groups), runs them, dedupes, saves
- `bin/cli.js` — entry point

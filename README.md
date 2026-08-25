# lead-research

A pluggable lead-research pipeline built on the Exa search API: searches for
first-person pain/trigger statements (the way a real prospect would actually
phrase the problem, not generic keywords), run separately per source domain
group (Reddit / X / maker communities / LinkedIn) so no one platform drowns
out the rest, deduped by URL.

No ICP is hardcoded. If `icp.config.json` doesn't exist in the directory you
run it from, it asks for one interactively (name, pain-statement seeds,
which sources, domains to exclude) and saves it for next time.

## Use as a CLI

Requires Node 18+. Not yet published to npm — run it directly from this
directory.

```bash
git clone https://github.com/Barebone-Agents/lead-research && cd lead-research
cp .env.example .env   # add your EXA_API_KEY — free at https://exa.ai
node bin/cli.js
```

It'll ask for your seeds the first time, then remember them in
`icp.config.json` (edit or delete that file anytime to change the ICP).
Results are deduped, printed (top 10), and saved as JSON to
`output/leads-<timestamp>.json`, along with the Exa spend for that run.

## Use as a Claude Code skill

This repo doubles as a Claude Code skill — clone it straight into your
skills directory:

```bash
git clone https://github.com/Barebone-Agents/lead-research ~/.claude/skills/lead-research
```

Claude will then pick it up for requests like "find leads for X" or "who's
complaining about Y", ask for (or infer) the ICP, run the pipeline, and
report back the results file, lead count, and spend. See `SKILL.md`.

## Files

- `src/exa.js` — Exa `search`/`contents` REST adapter, cost tracked per call
- `src/sources.js` — the domain groups searched separately
- `src/icp.js` — loads `icp.config.json` or prompts for it
- `src/env.js` — minimal `.env` loader (zero dependencies)
- `src/run.js` — builds queries (seeds × source groups), runs them, dedupes, saves
- `bin/cli.js` — entry point
- `SKILL.md` — Claude Code skill instructions

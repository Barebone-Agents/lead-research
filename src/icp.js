import { readFile, writeFile } from "node:fs/promises";
import { createInterface } from "node:readline/promises";
import { SOURCE_GROUPS } from "./sources.js";

/**
 * Load the ICP config from ./icp.config.json (relative to the current
 * working directory, so it lands next to wherever you run this from). If it
 * doesn't exist, ask the user for it interactively and save it for next time.
 *
 * Shape: { name, seeds: string[], sourceGroups: string[], excludeDomains: string[] }
 */
export async function loadOrPromptIcp() {
  const configPath = `${process.cwd()}/icp.config.json`;
  try {
    const raw = await readFile(configPath, "utf8");
    return JSON.parse(raw);
  } catch {
    const icp = await promptIcp();
    await writeFile(configPath, JSON.stringify(icp, null, 2) + "\n");
    console.log(`\nSaved ICP to ${configPath} — edit or delete it to change this.\n`);
    return icp;
  }
}

async function promptIcp() {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const ask = (q) => rl.question(q);

  console.log("No ICP config found — let's define who you're searching for.\n");

  const name = (await ask("Short name for this ICP (e.g. 'indie-hacker-founders'): ")).trim();

  console.log(
    "\nEnter first-person pain/trigger statements — write them the way the " +
      "target person would actually vent about the problem (best results come " +
      "from real phrasing, not generic keywords). One per line, empty line to finish.\n" +
      "e.g. 'my Indian bank account got frozen after receiving a crypto payment'\n",
  );
  const seeds = [];
  while (true) {
    const line = (await ask(`  seed ${seeds.length + 1}: `)).trim();
    if (!line) break;
    seeds.push(line);
  }
  if (seeds.length === 0) {
    throw new Error("Need at least one seed query.");
  }

  const groupNames = Object.keys(SOURCE_GROUPS);
  const groupsAnswer = (
    await ask(`\nWhich sources? [${groupNames.join(", ")}] (enter = all): `)
  ).trim();
  const sourceGroups = groupsAnswer
    ? groupsAnswer.split(",").map((s) => s.trim()).filter((s) => groupNames.includes(s))
    : groupNames;

  const excludeAnswer = (
    await ask("\nAny domains to exclude (comma-separated, enter = none): ")
  ).trim();
  const excludeDomains = excludeAnswer
    ? excludeAnswer.split(",").map((s) => s.trim()).filter(Boolean)
    : [];

  rl.close();
  return { name, seeds, sourceGroups, excludeDomains };
}

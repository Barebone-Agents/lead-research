import { SOURCE_GROUPS } from "./sources.js";

/**
 * The search core, lifted out of run.js so both the CLI and the web API can
 * call it. Behaviour is unchanged for the CLI, which passes no caps.
 *
 * `maxSeeds` / `maxGroups` exist for the web path: one visitor run fans out
 * to seeds × groups Exa searches, so without a cap the visitor's own input
 * decides how much a single try costs.
 *
 * @param {{name:string, seeds:string[], sourceGroups:string[], excludeDomains?:string[]}} icp
 * @param {import("./exa.js").ExaClient} exa
 * @param {{maxSeeds?:number, maxGroups?:number, numResults?:number, onProgress?:(s:string)=>void}} opts
 * @returns {Promise<{results:Array, totalCost:number, searches:number, failures:number}>}
 */
export async function researchLeads(icp, exa, opts = {}) {
  const {
    maxSeeds = Infinity,
    maxGroups = Infinity,
    numResults = 5,
    onProgress = () => {},
  } = opts;

  const seeds = icp.seeds.slice(0, maxSeeds);
  const groups = icp.sourceGroups.slice(0, maxGroups);

  const seen = new Map(); // url -> hit (dedupe across seeds/sources)
  let totalCost = 0;
  let searches = 0;
  let failures = 0;

  for (const seed of seeds) {
    for (const group of groups) {
      const includeDomains = SOURCE_GROUPS[group];
      if (!includeDomains) continue;
      searches++;
      try {
        const { hits, costUsd } = await exa.search(seed, {
          numResults,
          includeDomains,
          excludeDomains: icp.excludeDomains?.length ? icp.excludeDomains : undefined,
        });
        totalCost += costUsd;
        let added = 0;
        for (const hit of hits) {
          if (!seen.has(hit.url)) {
            seen.set(hit.url, { ...hit, matchedSeed: seed, source: group });
            added++;
          }
        }
        onProgress(`[${group}] "${seed.slice(0, 60)}" — ${hits.length} hits (${added} new)`);
      } catch (err) {
        // One failed search degrades that search only, never the whole run.
        failures++;
        onProgress(`[${group}] "${seed.slice(0, 60)}" — FAILED: ${err.message}`);
      }
    }
  }

  const results = [...seen.values()];
  results.sort((a, b) => (b.publishedDate ?? "").localeCompare(a.publishedDate ?? ""));

  return { results, totalCost, searches, failures };
}

/** Valid source-group names, for validating visitor input. */
export const SOURCE_GROUP_NAMES = Object.keys(SOURCE_GROUPS);

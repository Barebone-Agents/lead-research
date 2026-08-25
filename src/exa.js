/**
 * Exa Search + Contents adapter — same wire pattern as sc-gungun's
 * packages/providers/src/exa.ts: call the REST API directly, capture
 * costDollars.total per call so spend is trackable.
 */

const SEARCH_URL = "https://api.exa.ai/search";
const CONTENTS_URL = "https://api.exa.ai/contents";

export class ExaClient {
  constructor(apiKey) {
    if (!apiKey) throw new Error("EXA_API_KEY is required");
    this.apiKey = apiKey;
  }

  /**
   * @param {string} query
   * @param {{numResults?: number, includeDomains?: string[], excludeDomains?: string[], startPublishedDate?: string}} opts
   */
  async search(query, opts = {}) {
    const body = {
      query,
      numResults: opts.numResults ?? 5,
      type: "auto",
      ...(opts.includeDomains ? { includeDomains: opts.includeDomains } : {}),
      ...(opts.excludeDomains ? { excludeDomains: opts.excludeDomains } : {}),
      ...(opts.startPublishedDate
        ? { startPublishedDate: opts.startPublishedDate }
        : {}),
      contents: { text: { maxCharacters: 1500 } },
    };
    const data = await this.#post(SEARCH_URL, body);
    const hits = (data.results ?? []).map((r) => ({
      url: r.url,
      title: r.title ?? "",
      text: r.text ?? "",
      publishedDate: r.publishedDate ?? null,
      author: r.author ?? null,
    }));
    return { hits, costUsd: data.costDollars?.total ?? 0 };
  }

  /** @param {string[]} urls */
  async contents(urls) {
    if (urls.length === 0) return { pages: [], costUsd: 0 };
    const data = await this.#post(CONTENTS_URL, {
      urls,
      text: { maxCharacters: 3000 },
    });
    const pages = (data.results ?? []).map((r) => ({
      url: r.url,
      title: r.title ?? "",
      text: r.text ?? "",
      publishedDate: r.publishedDate ?? null,
    }));
    return { pages, costUsd: data.costDollars?.total ?? 0 };
  }

  async #post(url, body) {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "x-api-key": this.apiKey,
        "content-type": "application/json",
      },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      throw new Error(`Exa ${url} ${res.status}: ${await res.text()}`);
    }
    return res.json();
  }
}

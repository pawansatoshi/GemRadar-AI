// Authenticated Bitget Web3 capability probe for CI / owner environments.
// Never prints API keys, secrets, signatures, or raw sensitive headers.
import {
  bitgetRequest,
  bitgetBatchBaseInfo,
  bitgetBatchTxInfo,
  bitgetGetKline,
  bitgetPoolList,
  bitgetSecurityAudits,
  bitgetTopRankDetail,
} from "../src/provider-adapters.mjs";

const env = {
  BITGET_WEB3_API_KEY: process.env.BITGET_WEB3_API_KEY ?? "",
  BITGET_WEB3_API_SECRET: process.env.BITGET_WEB3_API_SECRET ?? "",
};

if (!env.BITGET_WEB3_API_KEY || !env.BITGET_WEB3_API_SECRET) {
  console.error("Missing BITGET_WEB3_API_KEY / BITGET_WEB3_API_SECRET. Run in GitHub Actions or authenticated shell.");
  process.exit(1);
}

const sample = {
  sol: process.env.PROBE_SOL_MINT || "So11111111111111111111111111111111111111112",
  bnb: process.env.PROBE_BNB_ADDR || "0xbb4cdb9cbd36b01bd1cbaebf2de08d9173bc095c",
  eth: process.env.PROBE_ETH_ADDR || "0xc02aaa39b223fe8d0a0e5c4f27ead9083c756cc2",
};

const summarizeKeys = (obj) => (obj && typeof obj === "object" ? Object.keys(obj).slice(0, 24) : []);
const results = [];

async function run(name, fn) {
  const t0 = Date.now();
  try {
    const r = await fn();
    results.push({
      endpoint: name,
      ok: Boolean(r?.ok),
      http: r?.http ?? null,
      state: r?.state ?? null,
      ms: Date.now() - t0,
      count: r?.items?.length ?? r?.candles?.length ?? r?.pools?.length ?? r?.audits?.length ?? r?.data?.list?.length ?? r?.data?.tokenList?.length ?? 0,
      sampleKeys: summarizeKeys(r?.items?.[0]?.liveMarket ?? r?.items?.[0] ?? r?.candles?.[0] ?? r?.pools?.[0] ?? r?.audits?.[0] ?? r?.data?.list?.[0] ?? r?.data?.tokenList?.[0]),
    });
  } catch (err) {
    results.push({ endpoint: name, ok: false, state: "exception", ms: Date.now() - t0, error: err?.name ?? "Error" });
  }
}

const stamp = new Date(Date.now() - 30 * 60000).toISOString().slice(0, 19).replace("T", " ");
await run("historical-coins", () => bitgetRequest("/bgw-pro/market/v3/historical-coins", { createTime: stamp, limit: 10 }, env));
await run("batchGetBaseInfo(sol)", () => bitgetBatchBaseInfo("solana", [sample.sol], env));
await run("batchGetFullInfo(multi)", () => bitgetRequest("/bgw-pro/market/v3/coin/batchGetFullInfo", { list: [{ chain: "sol", contract: sample.sol }, { chain: "bnb", contract: sample.bnb }, { chain: "eth", contract: sample.eth }] }, env));
await run("batchGetTxInfo(multi)", () => bitgetBatchTxInfo([{ chain: "solana", contract: sample.sol }, { chain: "bsc", contract: sample.bnb }, { chain: "ethereum", contract: sample.eth }], env));
await run("getKline(sol,15m)", () => bitgetGetKline("solana", sample.sol, "15m", 10, env));
await run("poolList(sol)", () => bitgetPoolList("solana", sample.sol, env));
await run("security/audits(multi)", () => bitgetSecurityAudits([{ chain: "solana", contract: sample.sol }, { chain: "bsc", contract: sample.bnb }, { chain: "ethereum", contract: sample.eth }], env));
await run("topRank/detail", () => bitgetTopRankDetail("topGainers", env));

console.log(JSON.stringify({ probedAt: new Date().toISOString(), results }, null, 2));

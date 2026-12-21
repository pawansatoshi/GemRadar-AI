export interface ResearchRow {
  network: "solana" | "bsc" | "ethereum";
  mint: string;
  name: string;
  rank: number;
  autonomousQualified: true;
  publicExpiresAt: number;
  priceUsd: number;
}
export interface Snapshot {
  version: "v10-snapshot";
  snapshotAt: string;
  publicTop10: ResearchRow[];
}
export async function readSnapshot(origin: string, signal?: AbortSignal): Promise<Snapshot> {
  const endpoint = new URL("/api/v1/snapshot", origin);
  if (endpoint.protocol !== "https:") throw Error("HTTPS required");
  const response = await fetch(endpoint,{signal, credentials:"omit",redirect:"error"});
  if (!response.ok) throw Error("Snapshot unavailable");
  const s = await response.json();
  const age=Date.now()-Date.parse(s?.snapshotAt);
  if (s?.version!=="v10-snapshot" || !(age>=0 && age<240000) ||
      !Array.isArray(s.publicTop10) || s.publicTop10.length>10) throw Error("Invalid or expired snapshot");
  const publicTop10=s.publicTop10.filter((x:unknown):x is ResearchRow=>{
    const r=x as Partial<ResearchRow>;
    return r?.autonomousQualified===true && typeof r.network==="string" &&
      ["solana","bsc","ethereum"].includes(r.network) && typeof r.mint==="string" &&
      typeof r.name==="string" && Number.isInteger(r.rank) && Number(r.rank)>0 && Number(r.rank)<=10 &&
      typeof r.priceUsd==="number" && r.priceUsd>0 && Number.isFinite(r.priceUsd) &&
      typeof r.publicExpiresAt==="number" && r.publicExpiresAt>Date.now() && r.publicExpiresAt<=Date.parse(s.snapshotAt)+240000;
  });
  return {version:s.version,snapshotAt:s.snapshotAt,publicTop10};
}

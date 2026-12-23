import {admitBitget,admitChart,usage as bitgetUsage} from './bitget-budget.mjs';
import {scanMarkets,applyWarnings,researchCandidates} from './bitget-scanner.mjs';
import {marketFeed} from './markets.mjs';
import {intelligenceModules,earlyRejection,freshnessSegments,virtualPortfolio,matchLocalToken,radarSummary,INTELLIGENCE_MODULES} from './intelligence-modules.mjs';
import {priorityMarket,maintain,coverageSummary,applyMark,freshnessCostReport} from "./maintenance.mjs";
import {CLOCK_POLICY,createClocks,isDue,advanceClock,nextDelay,acquireLease,releaseLease,clockSummary} from "./clock-scheduler.mjs";
import {curveBatch} from "./venue-coverage.mjs";
import {preferences,allowed,material,digest} from "./notifications.mjs";
import {plan,policy,evaluate,auditCapabilities,driftAudit,promotionGate,resourceBenchmark} from "./core.mjs";
import {accountConcentration,marketEvidence,signal,alertText} from "./research.mjs";
import {isMint,curveEvidence,socialEvidence,summary,outcome,creatorShare,nonCurveAccountShare,earlySignal,earlyAlert} from "./intelligence.mjs";
import {page} from "./dashboard.mjs";
import {publicJSON,errorCode,boundedJSON,retryDelay,providerStatusCategory} from "./public-provider.mjs";
import {jupiterRecent,jupiterRefresh} from "./jupiter-discovery.mjs";
import {profilePoolRows,mergeProfileRows} from "./profile-discovery.mjs";
import {publicProfiles,profileKey,readMetadata} from "./public-social.mjs";
import {attachMarket} from "./live-market.mjs";
import {rankPicks,rankingChanges,rankingKeyboard,rankingDetailKeyboard,EVIDENCE_TTLS} from "./ranking.mjs";
import {MarketCollector,verifyInternalDelta} from "./collector.mjs";
export {MarketCollector};
import {HORIZONS,marketSample,horizonOutcome,exactDexOutcome,retainAdverseSell,alphaHoldout} from "./early-alpha.mjs";
import {V4,V4_CONFIG,validCandidate,mergeCandidate,refreshFromPairs,refreshSelection,evictionPlan,competitiveRank,decisionEvents} from "./competitive-alpha.mjs";
import {researchPriority,priorityBatch,riskDue,priorityCounts,PRIORITY_POLICY} from "./research-priority.mjs";
import {REVIEWED_PROJECTS} from "./reviewed-projects.mjs";
import {CHAINS,poolObservations,evmLinks,honeypotEvidence,tokenAudit,sellAmount,solQuoteEvidence,solAlertGate,evmDisplay,evmBrief,evmKeyboard,SOL as EXIT_SOL} from "./multichain.mjs";
import {socialProfile} from "./social.mjs";
import {languages,langOf,tr,languageKeyboard,localKeyboard,localBrief,localLine,localTopic,localCalc,localAlert,localMode,localState} from "./locale.mjs";
import {TOPICS,calculatePlan,helpKeyboard,calcText} from "./guide.mjs";
import {currentPrice,researchState,candidateReasons,canNotify,riskFresh,renderBotAlert} from "./service.mjs";
import {MarketCache,requestMetrics,disagreementAudit,admitRequest,freezeDecision,shadowCalibration,frozenDisagreementReport} from "./adaptive-intelligence.mjs";
import {sampledBuyers,walletCohort,creatorCohort,discoveryStats,chainCoverage,researchPlan,socialCohort} from "./intelligence-v5.mjs";
import {paperSummary} from "./paper-research.mjs";
import {commitFinalizedScan,scanFinalizedPairs,selectEventProvider} from "./evm-events.mjs";
import {heliusRpc,alchemyRpc,alchemyTokenMetadata,bitgetBatchBaseInfo,bitgetMultiChainBatch,bitgetGetKline,aggregateOhlcv,bitgetTokenSecurity,goplusTokenSecurity,verifyTelegramInitData,buildProviderMatrix} from "./provider-adapters.mjs";
import {advanceAggregate,aggregateDue,aggregateMark,aggregateSummary,recoveryReport,AGGREGATE_SOURCE} from "./recovery-v51.mjs";
import {cohortSummary,combinedTop10,rankingReport,rankDetailReport,plainReport,tokenListReport,researchReport,performanceReport} from "./professional-report.mjs";
import {InfraBudget, BudgetExhausted, PRODUCTION_INFRA_POLICY} from "./infra-budget.mjs";
import {BUILD_RELEASE} from "./build-release.mjs";
import {scanStarting,metadataName} from "./health.mjs";
import {candidate,alertMode,listLine,researchAlert,quoteFallback,ist,decimalPrice} from "./upgrade.mjs";
import {tokenLinks,priceRange,riskLabel,homeKeyboard,sectionKeyboard,tokenKeyboard,listKeyboard,settingsKeyboard,ownerUpdate} from "./ui.mjs";
import {selectCommand,tokenBrief,scanFallback} from "./bot-format.mjs";
import {riskSummary,runtimeEvidence} from "./providers.mjs";
import {tradeEvents,activitySample,creatorHistory,utilityGate,utilityAlert,observation,evaluateOutcomes,shadowModel} from "./lab.mjs";
import {PUMP,parsePumpTransaction,decodeCurve} from "./chain.mjs";
import {SOL,holderEvidence,solQuote,curveValuation,assess,reserveBudget} from "./evidence.mjs";
import {buildHybridIntelligenceSummary,buildAutomatedProjectReview} from "./hybrid-intelligence.mjs";
import {aiGatewayStatus,requestAdvisoryNote} from "./ai-gateway.mjs";
import {exportBackup,restoreBackup} from "./backup-restore.mjs";
import {identityKey,resolveTokenIdentity,hasResolvedIdentity,isPoolMintMismatch,sanitizeIdentityLabel} from "./token-identity.mjs";
import {hotBatchForMarket,hotBatchForAudit,tierSummary} from "./adaptive-tiers.mjs";
import {fetchGradarTokenSnapshot,formatTelegramTokenCommand} from "./gradar-token.mjs";
import {ensureAnnouncementSchema,createRateLimiter,isAuthorizedTelegramOwner,resolveAdminSecret,timingSafeEqualStr,createAdminSession,verifyAdminRequest,revokeAdminSession,verifyCsrfHeader,recordAudit,upsertSubscriberTouch,setSubscriberConsent,getSubscriber,subscriberStats,migrateHistoricalSubscribers,createAnnouncementDraft,formatTelegramAnnouncementMessage,confirmAndQueueAnnouncement,cancelAnnouncement,processAnnouncementBatch,listPublishedAnnouncements,getAdminAnnouncementOverview,mapAnnouncementRow} from "./announcements.mjs";
import {buildRefreshSchedule} from "./schedule-telemetry.mjs";
// Read-only discovery MVP. No trading subscriptions or wallet credentials.
const BASE58 = /^[1-9A-HJ-NP-Za-km-z]+$/;
const isEvmAddr = x => typeof x === "string" && /^0x[0-9a-fA-F]{40}$/.test(x.trim());
const isContractAddr = x => isMint(x) || isEvmAddr(x);
export function normalize(raw, now = Date.now()) {
  if (!raw || typeof raw !== "object" || !["create","migration","migrate"].includes(raw.txType)) return null;
  if (typeof raw.mint !== "string" || raw.mint.length < 32 || raw.mint.length > 44 || !BASE58.test(raw.mint)) return null;
  if (typeof raw.signature !== "string" || raw.signature.length < 64 || raw.signature.length > 90 || !BASE58.test(raw.signature)) return null;
  const num = v => typeof v === "number" && Number.isFinite(v) && v >= 0 ? v : null;
  return {mint:raw.mint,signature:raw.signature,kind:raw.txType==="create"?"create":"migration",name:typeof raw.name==="string"?raw.name.slice(0,80):null,symbol:typeof raw.symbol==="string"?raw.symbol.slice(0,20):null,marketCapSol:num(raw.marketCapSol),curve:curveEvidence(raw),observedAt:new Date(now).toISOString(),source:"PumpPortal",verification:"unverified"};
}
export function mintEvidence(result) {
  const info = result?.value?.data?.parsed?.info;
  if (!info || !Object.hasOwn(info,"mintAuthority") || !Object.hasOwn(info,"freezeAuthority")) return null;
  return {mintRevoked:info.mintAuthority===null,freezeRevoked:info.freezeAuthority===null,checkedAt:new Date().toISOString()};
}
const json = (x,status=200) => Response.json(x,{status,headers:{"Cache-Control":"no-store"}});
async function rpc(env,method,params) {
  if (!env.HELIUS_API_KEY) throw Error("RPC not configured");
  const r=await fetch("https://mainnet.helius-rpc.com/?api-key="+encodeURIComponent(env.HELIUS_API_KEY),{method:"POST",redirect:"manual",headers:{"Content-Type":"application/json"},body:JSON.stringify({jsonrpc:"2.0",id:1,method,params}),signal:AbortSignal.timeout(8000)});
  if (!r.ok){
   const error=Error("RPC HTTP "+r.status);
   error.retryAt=Date.now()+retryDelay(r.status,r.headers.get("retry-after"));
   throw error;
 }
  const j=await boundedJSON(r); if(j.error||j.id!==1) throw Error("RPC returned error"); return j.result;
}
async function sample() {
  const response=await fetch("https://pumpportal.fun/api/data",{headers:{Upgrade:"websocket"},signal:AbortSignal.timeout(6000),redirect:"manual"});
  const ws=response.webSocket;
  if(!ws) throw Error("Feed unavailable");
  const events=[];
  await new Promise((resolve,reject)=>{
    let done=false;
    const finish=(error)=>{if(done)return;done=true;clearTimeout(timer);try{ws.close(1000,"sample ended")}catch{};error?reject(error):resolve();};
    const timer=setTimeout(()=>finish(),15000);
    ws.addEventListener("message",e=>{try{const v=normalize(JSON.parse(e.data));if(v&&events.length<100)events.push(v);}catch{}});
    ws.addEventListener("error",()=>finish(Error("Feed socket error")));
    ws.addEventListener("close",()=>finish(events.length?null:Error("PumpPortal closed without events")));
    try{ws.accept();ws.send(JSON.stringify({method:"subscribeNewToken"}));ws.send(JSON.stringify({method:"subscribeMigration"}));}catch{finish(Error("Feed subscription failed"));}
  });
  return events;
}
// Free standard RPC. Deliberately bounded sampling, not exhaustive program indexing.
// Exact instruction filter on Helius; never query unbounded history.
async function parsedDiscovery(env,read,reserve){
  reserve(11);
  const response=await fetch("https://mainnet.helius-rpc.com/v1/parsed-events/scan?api-key="+encodeURIComponent(env.HELIUS_API_KEY),{method:"POST",redirect:"manual",headers:{"Content-Type":"application/json"},body:JSON.stringify({address:PUMP,match:{programs:[{programId:PUMP,instructions:["create","create_v2","migrate","migrate_v2"]}]},time:{gte:Math.floor(Date.now()/1000)-180},budget:{maxScannedTransactions:1000},returnShape:"signatures"}),signal:AbortSignal.timeout(9000)});
  if(!response.ok)throw Error("Parsed scan HTTP "+response.status);
  const data=await boundedJSON(response);if(!Array.isArray(data.data)||!data.scan)throw Error("Parsed scan invalid result");
  const selected=data.data.filter(x=>typeof x.signature==="string").slice(0,4);
  const events=[];let inspected=0;
  const results=await Promise.allSettled(selected.map(async x=>({signature:x.signature,tx:await read("getTransaction",[x.signature,{encoding:"jsonParsed",commitment:"confirmed",maxSupportedTransactionVersion:0}])})));
  for(const x of results)if(x.status==="fulfilled"&&x.value.tx){inspected++;events.push(...parsePumpTransaction(x.value.tx,x.value.signature));}
  if(selected.length&&!inspected)throw Error("Parsed match transaction unavailable");
  return {events,inspected,source:"Helius instruction-filtered scan",matched:data.data.length,scanned:data.scan.scannedTransactions??null,partial:!!data.paginationToken||data.data.length>4||inspected<selected.length,credits:data.scan.creditsCharged??null};
}
async function rpcDiscovery(env,read){
  const rows=await read("getSignaturesForAddress",[PUMP,{limit:16,commitment:"confirmed"}]);
  if(!Array.isArray(rows))throw Error("RPC discovery invalid result");
  const selected=rows.filter(x=>x.err===null&&typeof x.signature==="string").slice(0,6);
  const events=[];let inspected=0;
  for(let i=0;i<selected.length;i+=4){
    const batch=await Promise.allSettled(selected.slice(i,i+4).map(async x=>{
      const tx=await read("getTransaction",[x.signature,{encoding:"jsonParsed",commitment:"confirmed",maxSupportedTransactionVersion:0}]);
      return {tx,signature:x.signature};
    }));
    for(const x of batch)if(x.status==="fulfilled"&&x.value.tx){inspected++;events.push(...parsePumpTransaction(x.value.tx,x.value.signature));}
  }
  if(!inspected)throw Error("RPC discovery did not inspect a transaction");
  return {events,inspected,source:"Helius RPC recent transaction sample"};
}
export class Radar {
  constructor(ctx,env){this.ctx=ctx;this.env=env;this.sql=ctx.storage.sql;this.running=false;this.sql.exec("CREATE TABLE IF NOT EXISTS events(signature TEXT NOT NULL,kind TEXT NOT NULL,observed TEXT NOT NULL,payload TEXT NOT NULL,PRIMARY KEY(signature,kind))");this.sql.exec("CREATE TABLE IF NOT EXISTS state(k TEXT PRIMARY KEY,v TEXT NOT NULL)");this.sql.exec("CREATE TABLE IF NOT EXISTS alerts(mint TEXT NOT NULL,kind TEXT NOT NULL,at TEXT NOT NULL,state TEXT NOT NULL,PRIMARY KEY(mint,kind))");this.sql.exec("CREATE TABLE IF NOT EXISTS snapshots(mint TEXT NOT NULL,at TEXT NOT NULL,price REAL,cap REAL,liquidity REAL,PRIMARY KEY(mint,at))");this.sql.exec("CREATE TABLE IF NOT EXISTS research_queue(mint TEXT PRIMARY KEY,signature TEXT NOT NULL,kind TEXT NOT NULL,created TEXT NOT NULL,next TEXT NOT NULL,tries INTEGER NOT NULL DEFAULT 0)");this.sql.exec("CREATE INDEX IF NOT EXISTS events_observed ON events(observed)");this.sql.exec("CREATE TABLE IF NOT EXISTS curve_samples(mint TEXT NOT NULL,at TEXT NOT NULL,progress REAL,ratio REAL,PRIMARY KEY(mint,at))");this.sql.exec("CREATE TABLE IF NOT EXISTS lab_observations(mint TEXT NOT NULL,bucket INTEGER NOT NULL,at TEXT NOT NULL,payload TEXT NOT NULL,PRIMARY KEY(mint,bucket))");this.sql.exec("CREATE INDEX IF NOT EXISTS lab_at ON lab_observations(at)");this.sql.exec("CREATE TABLE IF NOT EXISTS evm_pools(network TEXT NOT NULL,mint TEXT NOT NULL,observed TEXT NOT NULL,payload TEXT NOT NULL,PRIMARY KEY(network,mint))");this.sql.exec("CREATE TABLE IF NOT EXISTS alpha_baselines(k TEXT PRIMARY KEY,at TEXT NOT NULL,due TEXT NOT NULL,step INTEGER NOT NULL,payload TEXT NOT NULL)");this.sql.exec("CREATE INDEX IF NOT EXISTS alpha_due ON alpha_baselines(due)");this.sql.exec("CREATE TABLE IF NOT EXISTS alpha_outcomes(k TEXT NOT NULL,minutes INTEGER NOT NULL,at TEXT NOT NULL,payload TEXT NOT NULL,PRIMARY KEY(k,minutes))");this.sql.exec("CREATE TABLE IF NOT EXISTS competitive_candidates(k TEXT PRIMARY KEY,chain TEXT NOT NULL,state TEXT NOT NULL,firstSeen TEXT NOT NULL,lastSeen TEXT NOT NULL,due TEXT NOT NULL,lastAttempt TEXT,retries INTEGER NOT NULL DEFAULT 0,payload TEXT NOT NULL)");this.sql.exec("CREATE INDEX IF NOT EXISTS competitive_due ON competitive_candidates(chain,state,due)");this.sql.exec("CREATE TABLE IF NOT EXISTS competitive_decisions(id TEXT PRIMARY KEY,at TEXT NOT NULL,payload TEXT NOT NULL)");this.sql.exec("CREATE INDEX IF NOT EXISTS competitive_decisions_at ON competitive_decisions(at)");this.sql.exec("CREATE TABLE IF NOT EXISTS wallet_observed_buy(wallet TEXT NOT NULL,mint TEXT NOT NULL,firstAt TEXT NOT NULL,PRIMARY KEY(wallet,mint))");this.sql.exec("CREATE INDEX IF NOT EXISTS wallet_observed_buy_at ON wallet_observed_buy(firstAt)");this.sql.exec("CREATE TABLE IF NOT EXISTS telegram_updates(update_id INTEGER PRIMARY KEY,chat_id TEXT NOT NULL,kind TEXT,received_at TEXT NOT NULL,started_at TEXT,acked_at TEXT,sent_at TEXT,status TEXT NOT NULL,trace_id TEXT)");this.sql.exec("CREATE TABLE IF NOT EXISTS tg_inbox(update_id INTEGER PRIMARY KEY,chat_id TEXT,kind TEXT,payload TEXT NOT NULL,status TEXT NOT NULL,received_at TEXT NOT NULL,started_at TEXT,acked_at TEXT,sent_at TEXT,tries INTEGER NOT NULL DEFAULT 0,error TEXT,trace_id TEXT)");this.sql.exec("CREATE INDEX IF NOT EXISTS tg_inbox_status ON tg_inbox(status,received_at)");this.sql.exec("CREATE TABLE IF NOT EXISTS alert_outbox(id TEXT PRIMARY KEY,kind TEXT NOT NULL,dedupe_key TEXT NOT NULL UNIQUE,payload TEXT NOT NULL,status TEXT NOT NULL,attempts INTEGER NOT NULL DEFAULT 0,next_retry_at TEXT,last_error TEXT,receipt_message_id INTEGER,sent_at TEXT,created_at TEXT NOT NULL,trace_id TEXT)");this.sql.exec("CREATE INDEX IF NOT EXISTS alert_outbox_due ON alert_outbox(status,next_retry_at)");this.sql.exec("CREATE TABLE IF NOT EXISTS token_identities(k TEXT PRIMARY KEY,chain TEXT NOT NULL,mint TEXT NOT NULL,status TEXT NOT NULL,name TEXT,symbol TEXT,decimals INTEGER,is_pool INTEGER NOT NULL DEFAULT 0,source TEXT,reason TEXT,tries INTEGER NOT NULL DEFAULT 0,updated_at TEXT NOT NULL,retry_at INTEGER NOT NULL)");this.sql.exec("CREATE INDEX IF NOT EXISTS token_identities_status ON token_identities(chain,status,retry_at)");ensureAnnouncementSchema(this.sql);this.adminLoginLimiter=createRateLimiter({maxAttempts:5,windowMs:60000});this.adminApiLimiter=createRateLimiter({maxAttempts:20,windowMs:60000});this.infra=new InfraBudget(this.sql,{policy:PRODUCTION_INFRA_POLICY});this.sql=this.infra;this.stateCache=new Map();this.chatActionAt=new Map();this.bitgetBatchCache=new Map();this.webhookDiag={received:0,unauthorized:0,badRequest:0,budgetErrors:0,handlerErrors:0,lastStatus:null,lastReason:null,lastAt:null,lastUpdateId:null};}
  get(k){if(!this.stateCache.has(k)){const r=[...this.sql.exec("SELECT v FROM state WHERE k=?",k)][0];this.stateCache.set(k,r?.v??null);}const v=this.stateCache.get(k);return v===null?null:JSON.parse(v);}
  put(k,v){const encoded=JSON.stringify(v);this.get(k);if(this.stateCache.get(k)===encoded)return;this.sql.exec("INSERT INTO state(k,v) VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v WHERE state.v<>excluded.v",k,encoded);this.stateCache.set(k,encoded);}
  async ensureAlarm(){
    if(this.env?.PREVIEW_MODE||this.alarmRunning||this.alarmScheduling||!this.ctx?.storage?.getAlarm)return;
    this.alarmScheduling=true;
    try{
      const scheduled=await this.ctx.storage.getAlarm(),now=Date.now();
      const previous=this.get("coverage_v71");
      const upgraded=this.get("status")?.release!==BUILD_RELEASE&&previous?.release!==BUILD_RELEASE;
      const clocks=this.get("clocks_v1");
      const clockDelay=clocks?nextDelay(clocks,now,{min:5000,max:300000}):null;
      // A pre-upgrade midnight alarm may outlive the code that scheduled it.
      if(this.alarmRunning||this.infra.status().overrun||this.infra.status().spentUnits>=this.infra.policy.totalLimit-16)return;
      if(scheduled===null||(upgraded&&scheduled>now+60000)){
        await this.scheduleAlarm(upgraded||this.infra.canResearch()?5000:(clockDelay??this.infra.delay()));
        this.infra.checkpoint();
      }
    }finally{this.alarmScheduling=false;}
  }
  async scheduleAlarm(delay){if(this.env?.PREVIEW_MODE||!this.ctx?.storage?.setAlarm)return;this.infra.alarm();await this.ctx.storage.setAlarm(Date.now()+delay);}
  async providerJSON(key,url,validate){
    this.inflight??=new Map();
    const existing=this.inflight.get(url);
    if(existing){
      const result=await existing;
      if(result.ok&&!validate(result.data))return {ok:false,state:"degraded",reason:"invalid-schema",at:result.at};
      return result;
    }
    const request=this.dispatchProvider(key,url,validate);
    this.inflight.set(url,request);
    try{return await request;}finally{this.inflight.delete(url);}
  }
  async dispatchProvider(key,url,validate){
    const host=new URL(url).hostname;
    // Shared coordinator for all callers, including the scanner. One in-flight request per host.
    this.providerLocks??=new Set();
    const prior=this.get("provider_cooldown_"+host),now=Date.now();
    this.marketCache??=new MarketCache();
    let dispatched=false;
    const record=result=>{const {data,...status}=result,previous=this.get("provider_health_"+key);if(!previous||previous.state!==status.state||previous.reason!==status.reason||previous.retryAt!==status.retryAt||dispatched||now-Date.parse(previous.at??"")>=300000)this.put("provider_health_"+key,status);this.metricsBuffer=requestMetrics(this.metricsBuffer??this.get("adaptive_request_metrics"),key,result,dispatched);if(!this.lastMetricsFlush||now-this.lastMetricsFlush>=300000){this.put("adaptive_request_metrics",this.metricsBuffer);this.lastMetricsFlush=now;}return result;};
    const cached=this.marketCache.read(url,now);if(cached&&validate(cached.data))return record(cached);
    if(prior?.retryAt>now)return record({ok:false,state:"cooldown",reason:prior.reason,retryAt:prior.retryAt,at:prior.at,http:prior.http});
    if(this.providerLocks.has(host))return {ok:false,state:"deferred",reason:"provider request already in flight",at:new Date(now).toISOString()};
    const gap=host==="api.geckoterminal.com"?6500:host==="api.jup.ag"?2200:host==="api.dexscreener.com"?1200:1500;
    this.hostLastRequest??=new Map();
    this.hostAdaptiveBudget??=new Map();
    this.hostBudgetFlushAt??=new Map();
    const lastReq=this.hostLastRequest.get(host)??this.get("provider_last_request_"+host)??0;
    const wait=Math.max(0,lastReq+gap-now);
    if(wait>2500)return record({ok:false,state:"deferred",reason:"local request pacing",at:new Date(now).toISOString()});
    this.providerLocks.add(host);
    try{
      if(wait)await new Promise(r=>setTimeout(r,wait));
      const latest=this.get("provider_cooldown_"+host);
      if(latest?.retryAt>Date.now())return record({ok:false,state:"cooldown",reason:latest.reason,retryAt:latest.retryAt,at:latest.at,http:latest.http});
      const cycle=this.cycle;
      if(cycle&&(cycle.remaining<=0||Date.now()>=cycle.deadline))return {ok:false,state:"deferred",reason:"cycle limit",at:new Date().toISOString()};
      const curNow=Date.now();
      const cachedBudget=this.hostAdaptiveBudget.get(host)??this.get("adaptive_budget_"+host);
      const admission=admitRequest(cachedBudget,host,key,curNow);
      if(!admission.allowed)return record({ok:false,state:"deferred",reason:admission.reason,retryAt:admission.retryAt,at:new Date(curNow).toISOString()});
      if(cycle)cycle.remaining--;
      this.hostAdaptiveBudget.set(host,admission.state);
      this.hostLastRequest.set(host,curNow);
      const lastFlush=this.hostBudgetFlushAt.get(host)??0;
      if(curNow-lastFlush>=300000){
        this.put("adaptive_budget_"+host,admission.state);
        this.put("provider_last_request_"+host,curNow);
        this.hostBudgetFlushAt.set(host,curNow);
      }
      let result;try{dispatched=true;result=await publicJSON(url,{prior:latest,validate,timeout:cycle?Math.max(1,Math.min(10000,cycle.deadline-Date.now())):10000});}catch(e){result={ok:false,state:"degraded",at:new Date().toISOString(),reason:errorCode(e)};}
      if(result.http===429&&result.state!=="cooldown"){const strikes=Math.min(5,(this.get("provider_429_strikes_"+host)??0)+1);this.put("provider_429_strikes_"+host,strikes);result.retryAt=Math.max(result.retryAt??0,Date.now()+Math.min(1800000,180000*2**(strikes-1)))+Math.floor(Math.random()*15000);}
      if(result.retryAt){this.put("provider_cooldown_"+host,{...result,data:undefined});this.put("adaptive_budget_"+host,admission.state);this.put("provider_last_request_"+host,Date.now());this.hostBudgetFlushAt.set(host,Date.now());}
      else if(result.ok){this.put("provider_cooldown_"+host,null);this.put("provider_429_strikes_"+host,0);}
      this.marketCache.write(url,result);
      return record(result);
    }finally{this.providerLocks.delete(host);}
  }
  async runAdapter(healthKey,host,executor,opts={}){
    const now=Date.now();
    if(this.env?.PREVIEW_MODE)return {ok:false,state:"preview-disabled",reason:"Disabled in preview mode",at:new Date(now).toISOString()};
    this.providerLocks??=new Set();
    this.hostLastRequest??=new Map();
    this.hostAdaptiveBudget??=new Map();
    this.hostBudgetFlushAt??=new Map();
    const prior=this.get("provider_cooldown_"+host);
    const record=result=>{
      if(healthKey==="bitget-chart")return result;
      const {data,items,candles,normalized,risk,tokenCache,authDiagnostics,requestedKeys,...status}=result;
      if(Array.isArray(requestedKeys)&&status.requestedCount==null)status.requestedCount=requestedKeys.length;
      const previous=this.get("provider_health_"+healthKey);
      if(!previous||previous.state!==status.state||previous.reason!==status.reason||previous.retryAt!==status.retryAt||previous.http!==status.http||previous.authState!==status.authState||previous.rateLimited!==status.rateLimited||previous.pricedCount!==status.pricedCount||now-Date.parse(previous.at??"")>=300000){
        this.put("provider_health_"+healthKey,status);
      }
      return result;
    };
    if(prior?.retryAt>now)return record({ok:false,state:"cooldown",authState:prior.authState??(prior.http===429?"authenticated":null),rateLimited:Boolean(prior.rateLimited||prior.http===429),reason:prior.reason,retryAt:prior.retryAt,at:prior.at??new Date(now).toISOString(),http:prior.http??null});
    if(this.providerLocks.has(host))return {ok:false,state:"deferred",reason:"provider request already in flight",at:new Date(now).toISOString()};
    const gap=host==="bopenapi.bgwapi.io"?4000:host==="api.gopluslabs.io"?1200:0;
    const lastReq=this.hostLastRequest.get(host)??this.get("provider_last_request_"+host)??0;
    const wait=gap?Math.max(0,lastReq+gap-now):0;
    if(wait>5000)return record({ok:false,state:"deferred",reason:"local request pacing",at:new Date(now).toISOString()});
    const cachedBudget=this.hostAdaptiveBudget.get(host)??this.get("adaptive_budget_"+host);
    const admission=admitRequest(cachedBudget,host,healthKey,now+wait);
    if(!admission.allowed)return record({ok:false,state:"deferred",reason:admission.reason,retryAt:admission.retryAt,at:new Date(now).toISOString()});
    this.providerLocks.add(host);
    try{
      if(wait)await new Promise(r=>setTimeout(r,wait));
      const execNow=Date.now();
      if(host==="bopenapi.bgwapi.io"){
        const allowance=healthKey==="bitget-chart"?admitChart(this,execNow,opts?.chartKey??null):admitBitget(this,execNow);
        if(!allowance.ok)return {...allowance,at:new Date(execNow).toISOString()};
      }
      this.hostAdaptiveBudget.set(host,admission.state);
      this.hostLastRequest.set(host,execNow);
      const lastFlush=this.hostBudgetFlushAt.get(host)??0;
      if(execNow-lastFlush>=300000&&healthKey!=="bitget-chart"){
        this.put("adaptive_budget_"+host,admission.state);
        this.put("provider_last_request_"+host,execNow);
        this.hostBudgetFlushAt.set(host,execNow);
      }
      const priorHealth=this.get("provider_health_"+healthKey);
      const result=await executor({now:execNow,prior:prior??priorHealth});
      const protect=healthKey==="bitget-chart"&&result?.retryAt&&this.infra.startCoverage();
      try{
      if(result?.http===429&&result?.state!=="cooldown"){
        const strikes=Math.min(5,(this.get("provider_429_strikes_"+host)??0)+1);
        this.put("provider_429_strikes_"+host,strikes);
        result.retryAt=Math.max(result.retryAt??0,Date.now()+Math.min(1800000,180000*2**(strikes-1)));
        result.rateLimited=true;
        if(prior?.authState==="authenticated"||priorHealth?.authState==="authenticated"||result.authState==="authenticated")result.authState="authenticated";
      }
      if(result?.retryAt){
        const preservedAuth=result.authState??(result.http===429&&(prior?.authState==="authenticated"||priorHealth?.authState==="authenticated")?"authenticated":null);
        this.put("provider_cooldown_"+host,{state:"cooldown",authState:preservedAuth,rateLimited:Boolean(result.rateLimited||result.http===429),reason:result.reason??("HTTP "+(result.http??429)),http:result.http??null,retryAt:result.retryAt,at:result.at??new Date(execNow).toISOString()});
        this.put("adaptive_budget_"+host,admission.state);
        this.put("provider_last_request_"+host,Date.now());
        this.hostBudgetFlushAt.set(host,Date.now());
      }
      else if(healthKey!=="bitget-chart"&&result?.ok&&prior){this.put("provider_cooldown_"+host,null);this.put("provider_429_strikes_"+host,0);}
      }finally{if(protect)this.infra.coverageLeft=null;}
      return record(result??{ok:false,state:"degraded",reason:"empty-adapter-result",at:new Date(execNow).toISOString()});
    }catch(e){return record(e instanceof BudgetExhausted?{ok:false,state:"deferred",reason:"budget-reserve-protected",at:new Date(now).toISOString()}:{ok:false,state:"degraded",reason:errorCode(e),at:new Date(now).toISOString()});}
    finally{this.providerLocks.delete(host);}
  }
  async bitgetBatchShared(entries=[],now=Date.now(),ttlMs=30000,timeout=9000,fullInfo=false){
    const clean=(Array.isArray(entries)?entries:[]).filter(x=>x?.mint).slice(0,100);
    if(!clean.length)return {ok:false,state:"empty",items:[],requestedCount:0,returnedCount:0,pricedCount:0,holdersCount:0,socialCount:0,byChain:{}};
    const cacheKey=(fullInfo?"full:":"base:")+clean.map(x=>{const c=x.chain??x.network??"solana";return c+":"+(c==="solana"?x.mint:String(x.mint).toLowerCase());}).sort().join("|");
    this.bitgetBatchCache??=new Map();
    const cached=this.bitgetBatchCache.get(cacheKey);
    if(cached&&now-cached.at<ttlMs)return {...cached.result,cacheHit:true};
    this.bitgetInFlight??=new Map();
    if(this.bitgetInFlight.has(cacheKey))return this.bitgetInFlight.get(cacheKey);
    const pending=this.runAdapter("bitget-web3","bopenapi.bgwapi.io",({now:bgNow,prior})=>bitgetMultiChainBatch(clean,this.env,{now:bgNow,prior,timeout,fullInfo}));
    this.bitgetInFlight.set(cacheKey,pending);
    let result;
    try{result=await pending;}finally{this.bitgetInFlight.delete(cacheKey);}
    if(result?.ok){
      if(this.bitgetBatchCache.size>6)this.bitgetBatchCache.clear();
      this.bitgetBatchCache.set(cacheKey,{at:now,result});
      if(this.env.MARKET_SPLIT==="shadow"&&this.env.COLLECTOR&&this.env.INTERNAL_DELTA_SECRET&&
         now-(this.lastShadowAt??0)>=105000&&this.ctx.waitUntil){
        this.lastShadowAt=now;
        const mirror=async()=>{
          const binding=this.env.COLLECTOR;
          const items=(result.items??[]).map(({network,chain,mint,liveMarket})=>({
            network:network??chain,mint,liveMarket:{priceUsd:liveMarket?.priceUsd,checkedAt:liveMarket?.checkedAt}
          }));
          const res=await binding.get(binding.idFromName("market")).fetch("https://internal/mirror",{
            method:"POST",body:JSON.stringify({items})});
          this.lastShadow=await res.json();
        };
        this.ctx.waitUntil(mirror().catch(()=>{this.lastShadow={delivered:false};}));
      }
    }
    return result;
  }
  async auditGoPlus(chain,mint){
    if(this.env?.PREVIEW_MODE||!this.env?.GOPLUS_APP_KEY||!this.env?.GOPLUS_APP_SECRET)return null;
    const cached=this.get("goplus_token");
    const res=await this.runAdapter("goplus-"+chain,"api.gopluslabs.io",({now,prior})=>goplusTokenSecurity(chain,mint,this.env,{now,prior,tokenCache:cached,probeAuthFormats:!cached?.headerMode}));
    if(res.tokenCache?.token)this.put("goplus_token",res.tokenCache);
    else if(!res.ok&&res.tokenCache===null)this.put("goplus_token",null);
    return res.ok?res.normalized:null;
  }
  providerHealth(){
    return Object.fromEntries(["helius-rpc","alchemy-solana","alchemy-bsc","alchemy-ethereum","bitget-web3","goplus-solana","goplus-bsc","goplus-ethereum","dex-profiles","dex-sol-quote","dex-sol-research","dex-market-solana","dex-market-bsc","dex-market-ethereum","gecko-bsc","gecko-ethereum","jupiter-recent","jupiter-audit","jupiter-quote","jupiter-competitive","honeypot-bsc","honeypot-ethereum","competitive-solana","competitive-bsc","competitive-ethereum","alpha-history-solana","alpha-history-bsc","alpha-history-ethereum","alpha-history-jupiter"].map(k=>[k,this.get("provider_health_"+k)]));
  }
  async profileScan(){
    if(this.env?.BITGET_WEB3_API_KEY&&this.env.BITGET_WEB3_API_SECRET)return;
    if(this.profileRunning||this.settings().paused||Date.now()-(this.get("profile_discovery_attempt")??0)<180000)return;
    this.profileRunning=true;this.put("profile_discovery_attempt",Date.now());
    const status={at:new Date().toISOString(),state:"ok",chains:{}};
    try{
      const rows=[];
      const dexCooldown=this.get("provider_cooldown_api.dexscreener.com"),res=dexCooldown?.retryAt>Date.now()?{ok:false,state:"cooldown",reason:dexCooldown.reason}:await this.providerJSON("dex-profiles","https://api.dexscreener.com/token-profiles/latest/v1",Array.isArray);
      const profiles=res.ok?publicProfiles(res.data):{};status.profiles=Object.keys(profiles).length;status.dex=res.ok?"ok":res.reason;
      if(res.ok){const saved=this.get("public_social_profiles")??{};const combined={...saved,...profiles};const entries=Object.entries(combined).filter(([,v])=>Date.now()-Date.parse(v.checkedAt)<86400000).sort((a,b)=>Date.parse(b[1].checkedAt)-Date.parse(a[1].checkedAt)).slice(0,200);this.put("public_social_profiles",Object.fromEntries(entries));}
      for(const chain of ["solana","bsc","ethereum"]){
        const mints=Object.keys(profiles).filter(k=>k.startsWith(chain+":")).map(k=>k.slice(chain.length+1)).slice(0,30);
        if(!mints.length){status.chains[chain]={profiles:0,pools:0};continue;}
        const p=await this.providerJSON("dex-market-"+chain,"https://api.dexscreener.com/tokens/v1/"+chain+"/"+mints.join(","),Array.isArray);
        if(!p.ok){status.chains[chain]={profiles:mints.length,pools:0,reason:p.reason};continue;}
        const found=profilePoolRows(chain,profiles,p.data,Date.parse(p.at));rows.push(...found);status.chains[chain]={profiles:mints.length,pools:found.length};
      }
      // Independent documented source. Same risk gates, no key required; never bypass a provider denial.
      if(Date.now()-(this.get("jupiter_attempt")??0)>=2200){
        this.put("jupiter_attempt",Date.now());const j=await this.providerJSON("jupiter-recent","https://api.jup.ag/tokens/v2/recent",Array.isArray);
        status.jupiter=j.ok?"ok":j.reason;
        if(j.ok){const found=jupiterRecent(j.data);rows.push(...found);status.jupiterPools=found.length;}
      }
      status.state=res.ok||status.jupiter==="ok"?"ok":"degraded";
      const prior=this.get("profile_discovery_rows")??[];const merged=new Map(prior.filter(e=>Date.now()-Date.parse(e.market?.checkedAt)<240000).map(e=>[profileKey(e.network,e.mint),e]));for(const e of rows)merged.set(profileKey(e.network,e.mint),e);
      this.put("profile_discovery_rows",[...merged.values()].slice(0,90));status.pools=rows.length;this.put("profile_discovery_status",status);
    }catch(e){this.put("profile_discovery_status",{...status,state:"degraded",reason:errorCode(e)});}finally{this.profileRunning=false;}
  }
  eventSources(chain){
    const saved=this.get("evm_event_sources_"+chain);if(saved)return saved;
    const old=this.get("evm_event_status_"+chain),primary=chain==="bsc"?"https://bsc-rpc.publicnode.com":"https://ethereum-rpc.publicnode.com";
    return old?{[old.provider??primary]:{lastAttempt:Date.parse(old.at??"")||0,retryAt:old.retryAt??0,state:old.state,reason:old.reason}}:{};
  }
  eventDue(now=Date.now()){
    return ["bsc","ethereum"].some(c=>now-(this.get("evm_event_attempt_"+c)??0)>=180000&&!!selectEventProvider(c,this.eventSources(c),now,this.env));
  }
  async eventScan(){
    if(this.eventRunning||this.settings().paused)return;
    const now=Date.now(),preferred=this.get("evm_event_next")??"bsc",order=[preferred,preferred==="bsc"?"ethereum":"bsc"];
    const chain=order.find(c=>now-(this.get("evm_event_attempt_"+c)??0)>=180000&&!!selectEventProvider(c,this.eventSources(c),now,this.env));if(!chain)return;
    this.eventRunning=true;this.put("evm_event_attempt_"+chain,now);this.put("evm_event_next",chain==="bsc"?"ethereum":"bsc");
    try{
      const sources=this.eventSources(chain),provider=selectEventProvider(chain,sources,now,this.env);if(!provider)return;
      const result=await scanFinalizedPairs(chain,this.get("evm_event_cursor_"+chain),{provider,env:this.env,gap:this.get("evm_gaps_"+chain)?.[0]});
      sources[provider]={lastAttempt:now,retryAt:result.retryAt??0,state:result.ok?"ok":"degraded",reason:result.reason??null};this.put("evm_event_sources_"+chain,sources);
      if(provider.startsWith("alchemy://")){this.put("provider_health_alchemy-"+chain,{ok:Boolean(result.ok),state:result.ok?"ok":result.retryAt?"cooldown":"degraded",reason:result.reason??null,http:result.httpStatus??null,retryAt:result.retryAt??null,at:new Date().toISOString()});}
      const {rows=[],recoveredRows,...status}=result;
      if(result.ok){
        for(const e of rows){
          const prior=[...this.sql.exec("SELECT payload FROM evm_pools WHERE network=? AND mint=?",chain,e.mint)][0];
          // New factory evidence may seed research but never replace an existing valued market.
          if(!prior)this.sql.exec("INSERT OR IGNORE INTO evm_pools VALUES(?,?,?,?)",chain,e.mint,e.observedAt,JSON.stringify(e));
        }
        this.ingestCompetitive(rows);
        status.pendingBlocks=commitFinalizedScan(this,chain,result);
      }
      this.put("evm_event_status_"+chain,{...status,provider,sources,received:rows.length,state:result.ok?"ok":"degraded",at:new Date().toISOString()});
    }catch{this.put("evm_event_status_"+chain,{state:"degraded",reason:"Finalized event persistence unavailable",at:new Date().toISOString(),retryAt:now+180000});}
    finally{this.eventRunning=false;}
  }
  async resolveIdentity(chain,mint,candidate=null,{allowRemote=true}={}){
    const k=identityKey(chain,mint);
    if(!k)return {status:"unsupported",name:null,symbol:null,decimals:null,isPoolContract:false,source:null,reason:"Invalid chain or contract address"};
    const rawCached=[...this.sql.exec("SELECT * FROM token_identities WHERE k=?",k)][0]??null;
    const cacheEntry=rawCached?{...rawCached,isPoolContract:Boolean(rawCached.is_pool),updatedAt:rawCached.updated_at,retryAt:rawCached.retry_at}:null;
    const now=Date.now(),canRemote=allowRemote&&!this.env?.PREVIEW_MODE;
    const res=await resolveTokenIdentity({
      chain,
      mint,
      candidate,
      cacheEntry,
      now,
      alchemyMetadataFn:canRemote?(c,addr)=>this.runAdapter("alchemy-"+c,(c==="bsc"?"bnb-mainnet.g.alchemy.com":"eth-mainnet.g.alchemy.com"),({now:aNow,prior})=>alchemyTokenMetadata(c,this.env,addr,{now:aNow,prior})):null,
      evmRpcCallFn:canRemote?async(c,method,params)=>(await alchemyRpc(c,this.env,method,params,{now:Date.now()})).result??null:null,
      heliusAssetFn:canRemote?async id=>this.read("getAsset",{id}):null,
      bitgetLookupFn:canRemote&&(this.get("provider_cooldown_bopenapi.bgwapi.io")?.retryAt??0)<=now?async(c,addr)=>{
        const r=await this.runAdapter("bitget-web3","bopenapi.bgwapi.io",({now:bNow,prior})=>bitgetBatchBaseInfo(c,[addr],this.env,{now:bNow,prior}));
        return r.ok?r.items?.[0]??null:null;
      }:null
    });
    const normMint=chain==="solana"?String(mint).trim():String(mint).trim().toLowerCase();
    const nextIsPool=res.isPoolContract?1:0;
    const changed=!rawCached||rawCached.status!==res.status||rawCached.name!==(res.name??null)||rawCached.symbol!==(res.symbol??null)||rawCached.decimals!==(res.decimals??null)||rawCached.is_pool!==nextIsPool||rawCached.tries!==(res.tries??0)||rawCached.retry_at!==(res.retryAt??now);
    if(changed){
      this.sql.exec("INSERT OR REPLACE INTO token_identities VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)",k,chain,normMint,res.status,res.name??null,res.symbol??null,res.decimals??null,nextIsPool,res.source??null,res.reason??null,res.tries??0,res.updatedAt??new Date(now).toISOString(),res.retryAt??now);
    }
    return res;
  }
  async evmScan(){
    const geckoReady=!this.env?.BITGET_WEB3_API_KEY&&(this.get("provider_cooldown_api.geckoterminal.com")?.retryAt??0)<=Date.now();
    if(this.evmRunning||this.settings().paused)return;
    if(geckoReady&&Date.now()-(this.get("evm_attempt")??0)<90000)return;
    if(!geckoReady&&Date.now()-(this.get("evm_enrich_attempt")??0)<90000)return;
    this.evmRunning=true;this.put(geckoReady?"evm_attempt":"evm_enrich_attempt",Date.now());
    try{
      let selectedChain;
      if(geckoReady){
        selectedChain=(this.get("evm_discovery_cursor")??"bsc");
        this.put("evm_discovery_cursor",selectedChain==="bsc"?"ethereum":"bsc");
      }else{
        selectedChain=(this.get("evm_enrich_cursor")??"ethereum");
        this.put("evm_enrich_cursor",selectedChain==="bsc"?"ethereum":"bsc");
      }
      for(const chain of [selectedChain]){
      const key="evm_status_"+chain;try{
        let rows=[];
        if(geckoReady){
          const network=chain==="ethereum"?"eth":"bsc";const r=await this.providerJSON("gecko-"+chain,"https://api.geckoterminal.com/api/v2/networks/"+network+"/new_pools?include=base_token",x=>Array.isArray(x?.data));
          if(r.ok)rows=poolObservations(r.data,chain,Date.parse(r.at));
          else if(!this.get(key))this.put(key,{state:"degraded",at:new Date().toISOString(),reason:r.reason});
        }
        if(!rows.length){
          rows=[...this.sql.exec("SELECT payload FROM evm_pools WHERE network=? ORDER BY observed DESC LIMIT 12",chain)].map(x=>JSON.parse(x.payload));
        }
        const oldPayloads=new Map();
        for(const r of this.sql.exec("SELECT mint,payload FROM evm_pools WHERE network=?",chain))oldPayloads.set(r.mint,r.payload);
        for(const e of rows){const rawOld=oldPayloads.get(e.mint);if(rawOld){const prev=JSON.parse(rawOld);if(prev.market?.pairAddress===e.market?.pairAddress)e.firstPoolObserved=prev.firstPoolObserved??prev.observedAt;e.sellability=(["blocked","no-route-returned","high-impact"].includes(prev.sellability?.state)||prev.market?.pairAddress===e.market?.pairAddress)?prev.sellability??e.sellability:e.sellability;e.evmContractAudit=prev.evmContractAudit??null;e.thirdPartyRisk=prev.thirdPartyRisk??null;e.holders=prev.holders??null;e.socialEvidence=prev.socialEvidence??null;e.priceHistory=Array.isArray(prev.priceHistory)?prev.priceHistory.slice(-47):[];e.liveMarket=prev.liveMarket??null;if(!e.name&&prev.name)e.name=prev.name;if(!e.symbol&&prev.symbol)e.symbol=prev.symbol;if(prev.decimals!=null&&e.decimals==null)e.decimals=prev.decimals;if(prev.isPoolContract)e.isPoolContract=true;}}
        // Resolve up to 3 missing EVM token identities cleanly before risk/market steps.
        let idProbes=0;
        for(const e of rows){
          if(hasResolvedIdentity(e)&&!e.isPoolContract){await this.resolveIdentity(chain,e.mint,e,{allowRemote:false});continue;}
          if(idProbes>=3)break;
          idProbes++;
          try{
            const idRes=await this.resolveIdentity(chain,e.mint,e,{allowRemote:true});
            if(idRes.name)e.name=idRes.name;
            if(idRes.symbol)e.symbol=idRes.symbol;
            if(idRes.decimals!=null)e.decimals=idRes.decimals;
            if(idRes.isPoolContract)e.isPoolContract=true;
            e.identityStatus=idRes.status;
          }catch{}
        }
        const selected=rows.filter(e=>!e.isPoolContract&&(e.market?.liquidityUsd>0||e.liveMarket?.liquidityUsd>0||e.kind==="provider-pool")&&riskDue(this.withPublicSocial(e),Date.now(),{protectedCandidate:this.protectedCandidates().has(chain+":"+e.mint),adverse:["blocked","high-impact","no-route-returned"].includes(e.sellability?.state)})).sort((a,b)=>Date.parse(a.sellability?.checkedAt??"1970-01-01")-Date.parse(b.sellability?.checkedAt??"1970-01-01"))[0];
        if(selected){
          if(selected.market?.pairAddress){
            try{
              const p=await this.providerJSON("honeypot-"+chain,"https://api.honeypot.is/v2/IsHoneypot?address="+selected.mint+"&chainID="+CHAINS[chain].id+"&pair="+selected.market.pairAddress,x=>!!x&&typeof x==="object");
              if(p.ok)selected.sellability=retainAdverseSell(selected.sellability,honeypotEvidence(p.data,chain,selected.mint,Date.now(),selected.market.pairAddress));
              else if(p.state==="unsupported")selected.sellability=retainAdverseSell(selected.sellability,{state:"unknown",notIndexed:true,source:"Honeypot.is (not indexed)",checkedAt:p.at});
            }catch{}
          }
          try{
            const gp=await this.auditGoPlus(chain,selected.mint);
            if(gp){
              selected.sellability=retainAdverseSell(selected.sellability,gp.sellability);
              if(gp.evmContractAudit)selected.evmContractAudit=gp.evmContractAudit;
              if(gp.thirdPartyRisk)selected.thirdPartyRisk=gp.thirdPartyRisk;
              if(!selected.holders&&(Number.isFinite(gp.holderCount)||Number.isFinite(gp.top10HolderPct)))selected.holders={complete:gp.holderCount!=null&&gp.top10HolderPct!=null,holderCount:gp.holderCount,top10OwnerPct:gp.top10HolderPct,source:"GoPlus Security API"};
            }
          }catch{}
        }
        const marketRows=rows.filter(e=>!e.isPoolContract);
        const solNow=Date.now(),solMarks=this.get("coverage_v71")?.marks??{};
        const solRaw=[...this.sql.exec("SELECT payload FROM events ORDER BY observed DESC LIMIT 30")].map(x=>JSON.parse(x.payload));
        const solMints=[...new Set(solRaw.map(e=>e.mint).filter(m=>isMint(m)&&!(solNow-Date.parse(solMarks["solana:"+m]?.liveMarket?.checkedAt??"")<120000)))].slice(0,30);
        // Consolidate EVM + Solana Bitget lookups into a SINGLE signed batch call per evmScan tick.
        let bgHits=new Map();
        const bgReady=Boolean(this.env?.BITGET_WEB3_API_KEY&&this.env?.BITGET_WEB3_API_SECRET&&!this.env?.PREVIEW_MODE)&&(this.get("provider_cooldown_bopenapi.bgwapi.io")?.retryAt??0)<=solNow;
        if(bgReady&&(marketRows.length||solMints.length)){
          const combined=[
            ...marketRows.map(e=>({chain,mint:e.mint})),
            ...solMints.map(m=>({chain:"solana",mint:m}))
          ].slice(0,100);
          try{
            const bg=await this.bitgetBatchShared(combined,solNow);
            if(bg.ok&&bg.items?.length){
              for(const item of bg.items){
                const c=item.network??item.chain??chain,norm=c==="solana"?item.mint:item.mint.toLowerCase();
                bgHits.set(c+":"+norm,item);
              }
            }
          }catch{}
        }
        if(marketRows.length){
          const bitgetMatched=new Set();
          rows=rows.map(e=>{
            const hit=bgHits.get(chain+":"+e.mint.toLowerCase());
            if(hit?.liveMarket?.priceUsd>0){bitgetMatched.add(e.mint.toLowerCase());return {...e,name:sanitizeIdentityLabel(e.name,e.mint)??hit.name??e.name,symbol:sanitizeIdentityLabel(e.symbol,e.mint)??hit.symbol??e.symbol,liveMarket:hit.liveMarket};}
            return e;
          });
          const missingDex=marketRows.filter(e=>!bitgetMatched.has(e.mint.toLowerCase()));
          if(missingDex.length){
            try{const p=await this.providerJSON("dex-market-"+chain,"https://api.dexscreener.com/tokens/v1/"+chain+"/"+missingDex.map(e=>e.mint).join(","),Array.isArray);if(p.ok)rows=attachMarket(rows,p.data,chain,Date.parse(p.at));}catch{}
          }
        }
        for(const e of rows){
          if((e.market?.priceUsd??0)>0){const pt={at:e.market.checkedAt,price:e.market.priceUsd,venue:"dex:"+e.market.pairAddress};const lastPt=e.priceHistory?.[e.priceHistory.length-1];if(!lastPt||lastPt.at!==pt.at||lastPt.price!==pt.price)e.priceHistory=[...(e.priceHistory??[]),pt].slice(-48);}
          e.priceRange=priceRange(e.priceHistory??[]);
          const encoded=JSON.stringify(e);
          if(oldPayloads.get(e.mint)!==encoded)this.sql.exec("INSERT OR REPLACE INTO evm_pools VALUES(?,?,?,?)",chain,e.mint,e.observedAt,encoded);
        }
        if(geckoReady||rows.some(e=>e.liveMarket?.priceUsd>0))this.put(key,{state:"ok",at:new Date().toISOString(),received:rows.length});
        // Reuse the consolidated Bitget hits for Solana events without firing a second Bitget request.
        if(solMints.length){
          const needDex=solMints.filter(m=>!(bgHits.get("solana:"+m)?.liveMarket?.priceUsd>0));
          let dexAttached=[];
          if(needDex.length){
            const p=await this.providerJSON("dex-market-solana","https://api.dexscreener.com/tokens/v1/solana/"+needDex.join(","),Array.isArray);
            if(p.ok)dexAttached=attachMarket(solRaw.filter(e=>needDex.includes(e.mint)),p.data,"solana",Date.parse(p.at));
          }
          const dexByMint=new Map(dexAttached.filter(e=>e.liveMarket).map(e=>[e.mint,e.liveMarket]));
          const attached=solRaw.map(e=>{
            const b=bgHits.get("solana:"+e.mint),d=dexByMint.get(e.mint);
            if(!b?.liveMarket&&!d)return e;
            return {...e,name:sanitizeIdentityLabel(e.name,e.mint)??b?.name??e.name,symbol:sanitizeIdentityLabel(e.symbol,e.mint)??b?.symbol??e.symbol,liveMarket:d??b.liveMarket};
          });
          for(const e of attached)if(e.liveMarket){const stored=[...this.sql.exec("SELECT payload FROM events WHERE signature=? AND kind=?",e.signature,e.kind)][0];if(stored){const current=JSON.parse(stored.payload);current.liveMarket=e.liveMarket;if(!current.name&&e.name)current.name=e.name;if(!current.symbol&&e.symbol)current.symbol=e.symbol;current.socialEvidence=socialProfile({...current,market:{...current.market,socialClaims:e.liveMarket.socialClaims}});const encoded=JSON.stringify(current);if(encoded!==stored.payload)this.sql.exec("UPDATE events SET payload=? WHERE signature=? AND kind=?",encoded,e.signature,e.kind);}}
        }
      }catch(e){this.put(key,{state:"degraded",at:new Date().toISOString(),reason:/^HTTP \d{3}$/.test(e?.message??"")?e.message:"Provider unavailable"});}
    }
      if(Date.now()-(this.get("evm_cleanup_at")??0)>=300000){
        this.put("evm_cleanup_at",Date.now());
        const cutoff=new Date(Date.now()-86400000).toISOString();
        if([...this.sql.exec("SELECT 1 FROM evm_pools WHERE observed<? LIMIT 1",cutoff)].length)this.sql.exec("DELETE FROM evm_pools WHERE observed<?",cutoff);
      }
    }finally{this.evmRunning=false;}
  }
  async solSafety(e,decimals){
    const last=this.get("jupiter_attempt")??0;if(Date.now()-last<15000)return;this.put("jupiter_attempt",Date.now());
    const priorSell=e.sellability,priorAudit=e.jupiterAudit;e.sellability={state:"unknown",source:"Jupiter",checkedAt:new Date().toISOString()};e.jupiterAudit=null;
    try{const p=await this.providerJSON("jupiter-audit","https://api.jup.ag/tokens/v2/search?query="+e.mint,Array.isArray);if(p.ok)e.jupiterAudit=tokenAudit(p.data,e.mint);else e.sellability={state:"unknown",source:"Jupiter audit: "+p.reason,checkedAt:new Date().toISOString()};}catch{}
    if(e.jupiterAudit?.links?.length)e.metadataClaims={...(e.metadataClaims??{}),links:[...(e.metadataClaims?.links??[]),...e.jupiterAudit.links]};
    if(priorAudit?.suspicious===true&&e.jupiterAudit?.suspicious!==false)e.jupiterAudit=priorAudit;
    const amount=sellAmount(e.market?.priceUsd??e.curveValue?.priceUsd??e.jupiterAudit?.priceUsd,decimals??e.jupiterAudit?.decimals);if(!amount){e.sellability=retainAdverseSell(priorSell,e.sellability);return;}
    await new Promise(resolve=>setTimeout(resolve,2200));
    this.put("jupiter_attempt",Date.now());try{const p=await this.providerJSON("jupiter-quote","https://api.jup.ag/swap/v2/order?inputMint="+e.mint+"&outputMint="+EXIT_SOL+"&amount="+amount,x=>!!x&&typeof x==="object");if(p.ok)e.sellability=solQuoteEvidence(p.data,e.mint,amount);else e.sellability={state:"unknown",source:"Jupiter quote: "+p.reason,checkedAt:new Date().toISOString()};}catch{}
    e.sellability=retainAdverseSell(priorSell,e.sellability);
  }
  withPublicSocial(e){return {...e,publicSocial:this.get("public_social_profiles")?.[profileKey(e.network??"solana",e.mint)]};}
  discoveryRows(){
    const raw=[...this.sql.exec("SELECT payload FROM events ORDER BY observed DESC LIMIT 100")].map(x=>JSON.parse(x.payload));const unique=new Map();for(const e of raw){const old=unique.get(e.mint);if(!old||Date.parse(e.checkedAt??e.observedAt??0)>Date.parse(old.checkedAt??old.observedAt??0))unique.set(e.mint,e);}const sol=[...unique.values()].slice(0,60).map(e=>this.enrichDisplay(e));
    const evm=[...this.sql.exec("SELECT payload FROM evm_pools ORDER BY observed DESC LIMIT 60")].map(x=>evmDisplay(this.withPublicSocial(JSON.parse(x.payload))));
    const profiles=this.env?.BITGET_WEB3_API_KEY&&this.env.BITGET_WEB3_API_SECRET
      ?researchCandidates(this.get("bitget_explore_v1"),Date.now())
      :(this.get("profile_discovery_rows")??[]);
    return [...sol,...evm,...profiles];
  }
  competitiveConfig(){return {...V4_CONFIG,strict:true};}
  competitivePrevious(){return this.get("competitive_snapshot")??this.get("alpha_snapshot")??{};}
  protectedCandidates(){return new Set(Object.entries(this.competitivePrevious()).filter(([,v])=>Object.keys(v.ranks??{}).length>0).map(([k])=>k));}
  recordCompetitiveDecision(e){const id=[e.at,e.key,e.view??"cohort",e.code].join("|");this.sql.exec("INSERT OR IGNORE INTO competitive_decisions VALUES(?,?,?)",id,e.at,JSON.stringify(e));}
  ingestCompetitive(rows,now=Date.now()){
    for(const row of rows){if(!validCandidate(row))continue;const chain=row.network??"solana",k=chain+":"+(chain==="solana"?row.mint:row.mint.toLowerCase());const old=[...this.sql.exec("SELECT * FROM competitive_candidates WHERE k=?",k)][0],prev=old?JSON.parse(old.payload):null;
      const next=mergeCandidate(prev,row,now);if(!next)continue;
      // No rediscovery of an old cached row or churn of an archived record.
      if(old?.state==="ARCHIVED"&&Date.parse(next.lastSeen)<=Date.parse(old.lastSeen))continue;
      const payload=JSON.stringify(next);if(old&&payload===old.payload)continue;
      const oldPriority=prev?researchPriority(prev,now):null,newPriority=researchPriority(next,now);
      const recovered=oldPriority?.priority==="NO_SOCIAL"&&newPriority.priority!=="NO_SOCIAL";
      const due=old?.state==="ARCHIVED"||recovered?new Date(now).toISOString():old?.due??new Date(now).toISOString();
      if(recovered&&chain==="solana")this.sql.exec("UPDATE research_queue SET next=? WHERE mint=?",new Date(now).toISOString(),next.mint);
      this.sql.exec("INSERT OR REPLACE INTO competitive_candidates VALUES(?,?,?,?,?,?,?,?,?)",k,chain,old?.state==="ARCHIVED"?"RESEARCH_PENDING":old?.state??"DISCOVERED",next.firstObserved,next.lastSeen,due,old?.lastAttempt??null,old?.retries??0,payload);
    }
  }
  trimCompetitive(now=Date.now(),maintenance=false){
    const cfg=this.competitiveConfig(),protectedKeys=this.protectedCandidates();
    const rows=[...this.sql.exec("SELECT k,chain,state,lastSeen FROM competitive_candidates WHERE state!='ARCHIVED'")];
    for(const e of evictionPlan(rows,protectedKeys,now,cfg).slice(0,maintenance?3:rows.length)){this.sql.exec("UPDATE competitive_candidates SET state='ARCHIVED' WHERE k=?",e.k);this.recordCompetitiveDecision({at:new Date(now).toISOString(),key:e.k,policy:V4,code:e.reason,reason:"Bounded research retention; archived, not a risk verdict"});}
    if(maintenance||now-(this.get("trim_cleanup_at")??0)<300000)return;
    this.put("trim_cleanup_at",now);
    const cutoff=new Date(now-cfg.archiveDays*86400000).toISOString();
    if([...this.sql.exec("SELECT 1 FROM competitive_candidates WHERE state='ARCHIVED' AND lastSeen<? LIMIT 1",cutoff)].length)this.sql.exec("DELETE FROM competitive_candidates WHERE state='ARCHIVED' AND lastSeen<?",cutoff);
    if([...this.sql.exec("SELECT 1 FROM competitive_candidates WHERE state='ARCHIVED' LIMIT 1 OFFSET ?",cfg.archiveCap)].length)this.sql.exec("DELETE FROM competitive_candidates WHERE state='ARCHIVED' AND k IN (SELECT k FROM competitive_candidates WHERE state='ARCHIVED' ORDER BY lastSeen DESC LIMIT -1 OFFSET ?)",cfg.archiveCap);
    if([...this.sql.exec("SELECT 1 FROM competitive_decisions WHERE at<? LIMIT 1",cutoff)].length)this.sql.exec("DELETE FROM competitive_decisions WHERE at<?",cutoff);
    if([...this.sql.exec("SELECT 1 FROM competitive_decisions LIMIT 1 OFFSET 5000")].length)this.sql.exec("DELETE FROM competitive_decisions WHERE id IN (SELECT id FROM competitive_decisions ORDER BY at DESC LIMIT -1 OFFSET 5000)");
  }
  async runAutomatedAuditBatch(now=Date.now(),{maxTargets=3,minIntervalMs=90000,forceKeys=null}={}){
    if(this.settings().paused)return {audited:0,skipped:"paused"};
    const prevStatus=this.get("automated_audit_status");
    if(!forceKeys&&prevStatus?.at&&now-Date.parse(prevStatus.at)<minIntervalMs)return {audited:0,skipped:"interval"};
    const rows=[...this.sql.exec("SELECT k,chain,state,payload FROM competitive_candidates WHERE state!='ARCHIVED' ORDER BY due,k LIMIT 260")];
    const byKey=new Map(rows.map(r=>[r.k,r]));
    const marks=this.get("coverage_v71")?.marks??{};
    const parsed=rows.map(r=>{
      const token=JSON.parse(r.payload),mark=marks[r.k],applied=applyMark(token,mark,now);
      // Audit selection uses last-known market for tier priority; evidence freshness is unchanged.
      return mark?.liveMarket&&!applied.liveMarket&&Number.isFinite(mark.liveMarket.priceUsd)&&mark.liveMarket.priceUsd>0
        ?{...applied,liveMarket:mark.liveMarket}:applied;
    }).filter(e=>validCandidate(e)&&!isPoolMintMismatch(e));
    const targets=Array.isArray(forceKeys)&&forceKeys.length
      ?forceKeys.map(k=>byKey.get(k)).filter(Boolean).map(r=>JSON.parse(r.payload)).slice(0,maxTargets)
      :hotBatchForAudit(parsed,now,{limit:maxTargets});
    if(!targets.length)return {audited:0,skipped:"none-due"};
    const bgReady=Boolean(this.env?.BITGET_WEB3_API_KEY&&this.env?.BITGET_WEB3_API_SECRET&&!this.env?.PREVIEW_MODE)&&(this.get("provider_cooldown_bopenapi.bgwapi.io")?.retryAt??0)<=now;
    let audited=0,updated=0,lastChain=null,lastState="pending";
    for(const rawTarget of targets){
      const chain=rawTarget.network??"solana",k=chain+":"+(chain==="solana"?rawTarget.mint:rawTarget.mint.toLowerCase());
      const current=byKey.get(k);if(!current)continue;
      const e=applyMark(JSON.parse(current.payload),marks[k],now);
      e.lastRiskAttempt=new Date(now).toISOString();
      lastChain=chain;
      try{
        if(chain==="solana"){
          const previous=e.sellability,oldAudit=e.jupiterAudit;
          if(!e.authorities&&this.env?.HELIUS_API_KEY&&!this.env?.PREVIEW_MODE){
            try{const acct=await this.read("getAccountInfo",[e.mint,{encoding:"jsonParsed",commitment:"confirmed"}]);const auth=mintEvidence(acct);if(auth)e.authorities=auth;}catch{}
          }
          await this.solSafety(e,e.jupiterAudit?.decimals);
          const gp=await this.auditGoPlus("solana",e.mint);
          if(gp){
            e.sellability=retainAdverseSell(e.sellability,gp.sellability);
            if(gp.thirdPartyRisk?.materialFlag||!e.thirdPartyRisk)e.thirdPartyRisk=gp.thirdPartyRisk;
            if(gp.authorities&&!e.authorities)e.authorities=gp.authorities;
            if(gp.top10HolderPct!=null&&e.top10OwnerPct==null)e.top10OwnerPct=gp.top10HolderPct;
            if(!e.holders&&(Number.isFinite(gp.holderCount)||Number.isFinite(gp.top10HolderPct)))e.holders={complete:gp.holderCount!=null&&gp.top10HolderPct!=null,holderCount:gp.holderCount,top10OwnerPct:gp.top10HolderPct,source:"GoPlus Security API"};
          }else if(!e.thirdPartyRisk&&bgReady){
            const sec=await this.runAdapter("bitget-web3","bopenapi.bgwapi.io",({now:bgNow,prior})=>bitgetTokenSecurity("solana",e.mint,this.env,{now:bgNow,prior}));
            if(sec.ok&&sec.risk?.isHoneypot)e.sellability=retainAdverseSell(e.sellability,{state:"blocked",source:sec.risk.source,checkedAt:sec.risk.checkedAt,sellTax:sec.risk.sellTax});
          }
          if(!hasResolvedIdentity(e)){
            const idRes=await this.resolveIdentity("solana",e.mint,e,{allowRemote:true});
            if(idRes?.name)e.name=idRes.name;
            if(idRes?.symbol)e.symbol=idRes.symbol;
            if(idRes?.status)e.identityStatus=idRes.status;
          }
          e.sellability=retainAdverseSell(previous,e.sellability);
          if(oldAudit?.suspicious===true&&e.jupiterAudit?.suspicious!==false)e.jupiterAudit=oldAudit;
          lastState=e.sellability?.state??"unknown";
        }else{
          const m=e.liveMarket??e.market,pair=m?.pairAddress;
          if(/^0x[0-9a-fA-F]{40}$/.test(pair??"")){
            const p=await this.providerJSON("honeypot-"+chain,"https://api.honeypot.is/v2/IsHoneypot?address="+e.mint+"&chainID="+CHAINS[chain].id+"&pair="+pair,x=>!!x&&typeof x==="object");
            if(p.ok)e.sellability=retainAdverseSell(e.sellability,honeypotEvidence(p.data,chain,e.mint,Date.now(),pair));
            else if(p.state==="unsupported")e.sellability=retainAdverseSell(e.sellability,{state:"unknown",notIndexed:true,source:"Honeypot.is (not indexed)",checkedAt:p.at});
            lastState=p.ok?(e.sellability?.state??"unknown"):(p.state==="unsupported"?"unsupported":(p.state??"degraded"));
          }
          const gp=await this.auditGoPlus(chain,e.mint);
          if(gp){
            e.sellability=retainAdverseSell(e.sellability,gp.sellability);
            if(gp.evmContractAudit)e.evmContractAudit=gp.evmContractAudit;
            if(gp.thirdPartyRisk)e.thirdPartyRisk=gp.thirdPartyRisk;
            if(gp.top10HolderPct!=null&&e.top10OwnerPct==null)e.top10OwnerPct=gp.top10HolderPct;
            if(!e.holders&&(Number.isFinite(gp.holderCount)||Number.isFinite(gp.top10HolderPct)))e.holders={complete:gp.holderCount!=null&&gp.top10HolderPct!=null,holderCount:gp.holderCount,top10OwnerPct:gp.top10HolderPct,source:"GoPlus Security API"};
            if(lastState==="pending"||lastState==="degraded"||e.sellability?.state==="blocked")lastState=e.sellability?.state??lastState;
          }
          if(!hasResolvedIdentity(e)){
            const idRes=await this.resolveIdentity(chain,e.mint,e,{allowRemote:true});
            if(idRes?.name)e.name=idRes.name;
            if(idRes?.symbol)e.symbol=idRes.symbol;
            if(idRes?.decimals!=null)e.decimals=idRes.decimals;
            if(idRes?.isPoolContract)e.isPoolContract=true;
            if(idRes?.status)e.identityStatus=idRes.status;
          }
        }
        audited++;
      }catch{lastState="degraded";}
      const latestRow=[...this.sql.exec("SELECT payload FROM competitive_candidates WHERE k=?",k)][0];
      if(latestRow){
        const old=JSON.parse(latestRow.payload),merged=mergeCandidate(old,e,Date.now());
        merged.lastSeen=old.lastSeen;merged.lastRiskAttempt=e.lastRiskAttempt;
        if(e.isPoolContract)merged.isPoolContract=true;
        if(e.identityStatus)merged.identityStatus=e.identityStatus;
        if(e.authorities&&!merged.authorities)merged.authorities=e.authorities;
        if(e.top10OwnerPct!=null&&merged.top10OwnerPct==null)merged.top10OwnerPct=e.top10OwnerPct;
        const encoded=JSON.stringify(merged);
        if(encoded!==latestRow.payload){this.sql.exec("UPDATE competitive_candidates SET payload=? WHERE k=?",encoded,k);updated++;}
      }
    }
    const statusAt=new Date(now).toISOString();
    if(!prevStatus||prevStatus.state!==lastState||prevStatus.chain!==lastChain||now-Date.parse(prevStatus.at??"")>=300000){
      this.put("automated_audit_status",{at:statusAt,chain:lastChain,state:lastState,audited,updated});
      this.put("competitive_risk_status",{at:statusAt,chain:lastChain,state:lastState});
    }
    return {audited,updated,chain:lastChain,state:lastState};
  }
  async refreshCompetitive(now=Date.now(),{bypassPaced=false}={}){
    const previousTask=this.get("evidence_task");
    if(this.settings().paused||now-(previousTask?.started??this.get("competitive_refresh_at")??0)<60000)return;
    const cfg=this.competitiveConfig(),chains=["solana","bsc","ethereum"],index=(previousTask?.next??this.get("competitive_chain_cursor")??0)%chains.length;
    const dexReady=(this.get("provider_cooldown_api.dexscreener.com")?.retryAt??0)<=now,jupReady=(this.get("provider_cooldown_api.jup.ag")?.retryAt??0)<=now;
    const bitgetReady=!this.env?.PREVIEW_MODE&&Boolean(this.env?.BITGET_WEB3_API_KEY&&this.env?.BITGET_WEB3_API_SECRET)&&(this.get("provider_cooldown_bopenapi.bgwapi.io")?.retryAt??0)<=now;
    const infraStatus=this.infra.status();
    const canBypass=bypassPaced&&(infraStatus.budgetBreakdown?.researchRemaining??0)>400;
    let rows=[];
    const marks=this.get("coverage_v71")?.marks??{};
    const isRowFresh=r=>{
      const mark=marks[r.k],age=now-Date.parse(mark?.liveMarket?.checkedAt??mark?.curveValue?.checkedAt??"");
      if(age>=0&&age<120000)return true;
      const p=JSON.parse(r.payload);
      if(isPoolMintMismatch(p))return true;
      if(Number.isFinite(p.marketRetryAt)&&p.marketRetryAt>now)return true;
      return false;
    };
    const effectiveBudget=canBypass?{...infraStatus,mode:"normal",profile:true}:infraStatus;
    let task=plan({now,cursor:index,dex:dexReady||bitgetReady,jupiter:jupReady,budget:effectiveBudget,due:c=>{
      rows=[...this.sql.exec("SELECT * FROM competitive_candidates WHERE chain=? AND state!='ARCHIVED' AND due<=? ORDER BY due,k LIMIT 240",c,new Date(now).toISOString())].filter(r=>!isRowFresh(r));
      return rows.length>0;
    }});
    if(!task.chain&&canBypass){
      const nextChain=chains[index];
      rows=[...this.sql.exec("SELECT * FROM competitive_candidates WHERE chain=? AND state!='ARCHIVED' AND due<=? ORDER BY due,k LIMIT 240",nextChain,new Date(now).toISOString())].filter(r=>!isRowFresh(r));
      if(rows.length&&(dexReady||bitgetReady||jupReady))task={chain:nextChain,next:(index+1)%chains.length,limit:30,deadline:now+20000,mode:"hot-paced"};
    }
    if(!task.chain)return;
    const {chain}=task;
    this.put("evidence_task",{...task,started:now});
    if(!dexReady&&!bitgetReady)rows=rows.map(r=>({...r,due:r.lastAttempt??r.due}));
    const protectedKeys=this.protectedCandidates();
    const allDue=[...this.sql.exec("SELECT * FROM competitive_candidates WHERE state!='ARCHIVED' AND due<=? ORDER BY due,k LIMIT 260",new Date(now).toISOString())].filter(r=>!isRowFresh(r));
    const allParsed=allDue.map(r=>({row:r,payload:JSON.parse(r.payload)})).filter(x=>validCandidate(x.payload));
    const hotOrdered=hotBatchForMarket(allParsed.map(x=>x.payload),now,{limit:100,savedMarks:marks});
    const rowByKey=new Map(allDue.map(r=>[r.k,r]));
    // Prioritize Bitget batch across Hot/Warm cohorts (up to 100 assets in 1 signed call) when active and not rate-limited
    let bgMultiHits=new Map();
    if(bitgetReady&&hotOrdered.length){
      const entries=hotOrdered.map(e=>({chain:e.network??"solana",mint:e.mint,row:rowByKey.get((e.network??"solana")+":"+(e.network==="solana"?e.mint:e.mint.toLowerCase())),payload:e})).filter(x=>x.row);
      if(entries.length){
        const bg=await this.bitgetBatchShared(entries.map(x=>({chain:x.chain,mint:x.mint})),now);
        if(bg.ok&&bg.items?.length){
          for(const item of bg.items){
            const c=item.network??item.chain??chain,k=c+":"+(c==="solana"?item.mint:item.mint.toLowerCase());
            bgMultiHits.set(k,{item,at:bg.at});
          }
        }
      }
    }
    const batch=priorityBatch(rows,now,protectedKeys,Math.min(cfg.batch,task.limit),{marks});if(!batch.length&&!bgMultiHits.size)return;
    const missingFromBg=batch.filter(r=>!(bgMultiHits.get(r.k)?.item?.liveMarket?.priceUsd>0));
    const mints=missingFromBg.map(r=>JSON.parse(r.payload).mint).filter(m=>validCandidate({network:chain,mint:m}));
    let result={ok:bgMultiHits.size>0,state:bgMultiHits.size>0?"ok":"cooldown",at:new Date(now).toISOString(),reason:null,retryAt:null},source=bgMultiHits.size>0?"Bitget Web3":"DEX Screener";
    const extraDexByKey=new Map();
    if(mints.length){
      const dexRes=dexReady?await this.providerJSON("competitive-"+chain,"https://api.dexscreener.com/tokens/v1/"+chain+"/"+mints.join(","),Array.isArray):{ok:false,state:"cooldown",reason:"DEX provider cooldown",retryAt:this.get("provider_cooldown_api.dexscreener.com")?.retryAt};
      if(dexRes.ok){result=dexRes;source=bgMultiHits.size>0?"Bitget Web3 + DEX Screener":"DEX Screener";}
      else if(!result.ok)result=dexRes;
      if(!result.ok&&chain==="solana"&&jupReady&&Date.now()<task.deadline){const fallback=await this.providerJSON("jupiter-competitive","https://api.jup.ag/tokens/v2/search?query="+mints.join(","),Array.isArray);if(fallback.ok){result=fallback;source="Jupiter aggregate";}else if(fallback.retryAt&&(!result.retryAt||fallback.retryAt<result.retryAt))result={...result,retryAt:fallback.retryAt};}
    }
    // When Bitget misses or cools, run bounded extra DexScreener batches for the other chains' Hot stale tokens so BNB/ETH/SOL never starve.
    if(!bitgetReady&&dexReady&&!bgMultiHits.size&&Date.now()<task.deadline-3000){
      for(const otherChain of chains.filter(c=>c!==chain)){
        if((this.get("provider_cooldown_api.dexscreener.com")?.retryAt??0)>Date.now()||Date.now()>=task.deadline-2000)break;
        const otherMints=hotOrdered.filter(e=>e.network===otherChain&&!bgMultiHits.has(otherChain+":"+(otherChain==="solana"?e.mint:e.mint.toLowerCase()))).slice(0,20).map(e=>e.mint);
        if(!otherMints.length)continue;
        const extraRes=await this.providerJSON("competitive-"+otherChain,"https://api.dexscreener.com/tokens/v1/"+otherChain+"/"+otherMints.join(","),Array.isArray);
        if(extraRes.ok&&Array.isArray(extraRes.data)){
          const t=Date.parse(extraRes.at);
          for(const m of otherMints){
            const ek=otherChain+":"+(otherChain==="solana"?m:m.toLowerCase());
            const r=rowByKey.get(ek);if(!r)continue;
            const obs=refreshFromPairs(JSON.parse(r.payload),extraRes.data,t);
            if(obs)extraDexByKey.set(ek,{obs,row:r});
          }
        }
      }
    }
    let refreshed=0,absent=0,aggregates=0;
    if(!result.ok&&!bgMultiHits.size&&!extraDexByKey.size&&(result.state==="cooldown"||result.http===429||result.state==="deferred")){
      const prevRS=this.get("competitive_refresh_status");
      if(!prevRS||prevRS.state!==result.state||prevRS.reason!==result.reason||now-Date.parse(prevRS.at??"")>=300000){
        this.put("competitive_refresh_status",{at:new Date().toISOString(),chain,source,state:result.state,reason:result.reason,requested:batch.length,refreshed:0,retryAt:result.retryAt??null});
      }
      return;
    }
    const targetRows=new Map(batch.map(r=>[r.k,r]));
    for(const [k] of bgMultiHits){if(!targetRows.has(k)){const r=rowByKey.get(k)??[...this.sql.exec("SELECT * FROM competitive_candidates WHERE k=? AND state!='ARCHIVED'",k)][0];if(r)targetRows.set(k,r);}}
    for(const [k,x] of extraDexByKey){if(!targetRows.has(k))targetRows.set(k,x.row);}
    for(const r of targetRows.values()){
      const e=JSON.parse(r.payload),bgHit=bgMultiHits.get(r.k)?.item??null,extraObs=extraDexByKey.get(r.k)?.obs??null;
      const dexObs=extraObs??(Array.isArray(result.data)?refreshFromPairs(e,result.data,Date.parse(result.at)):null);
      const jupObs=source==="Jupiter aggregate"&&result.ok?jupiterRefresh(e,result.data,Date.parse(result.at)):null;
      const observed=dexObs??(bgHit?.liveMarket?.priceUsd>0?{...e,...(!sanitizeIdentityLabel(e.name,e.mint)&&bgHit.name?{name:bgHit.name}:{}),...(!sanitizeIdentityLabel(e.symbol,e.mint)&&bgHit.symbol?{symbol:bgHit.symbol}:{}),liveMarket:bgHit.liveMarket}:null)??jupObs;
      const current=[...this.sql.exec("SELECT * FROM competitive_candidates WHERE k=?",r.k)][0];if(!current||current.state==="ARCHIVED")continue;
      const prior=JSON.parse(current.payload);
      if(source==="Jupiter aggregate"&&jupObs&&!bgHit){
        if(Date.parse(prior.aggregateObservation?.checkedAt)>=Date.parse(jupObs.liveMarket.checkedAt)){continue;}
        aggregates++;
        this.sql.exec("UPDATE competitive_candidates SET lastAttempt=?,payload=? WHERE k=?",new Date(now).toISOString(),JSON.stringify({...prior,aggregateObservation:jupObs.liveMarket}),r.k);
        continue;
      }
      const next=observed?mergeCandidate(prior,observed,Date.now()):{...prior};
      if(observed){
        refreshed++;next.lastSeen=prior.lastSeen;next.lastSuccessfulRefresh=observed.liveMarket.checkedAt;
        if(bgHit?.top10HolderPct!=null&&next.top10OwnerPct==null)next.top10OwnerPct=bgHit.top10HolderPct;
        if(bgHit?.devHolderPct!=null&&next.devHolderPct==null)next.devHolderPct=bgHit.devHolderPct;
        if(bgHit?.holders!=null&&next.holders==null)next.holders=bgHit.holders;
        delete next.marketMisses;delete next.marketRetryAt;
        if(now-Date.parse(prior.lastSeen)>240000)absent++;
        if(r.chain==="solana"&&researchPriority(prior,now).priority==="NO_SOCIAL"&&researchPriority(next,now).deepAllowed)this.sql.exec("UPDATE research_queue SET next=? WHERE mint=?",new Date(now).toISOString(),next.mint);
      }else if(result.ok&&r.chain===chain){
        const misses=(prior.marketMisses??0)+1;
        next.marketMisses=misses;
        if(misses>=2)next.marketRetryAt=now+Math.min(6*3600000,900000*2**(misses-2));
      }
      const priority=researchPriority(next,now,{protectedCandidate:protectedKeys.has(r.k),adverse:current.state==="QUARANTINED"}),retries=observed?0:result.state==="deferred"?current.retries:Math.min(10,current.retries+1),delay=observed?priority.marketMs:Math.max(priority.marketMs,Math.min(1800000,cfg.refreshMs*Math.max(1,retries)));
      const due=new Date(result.state==="deferred"?Math.max(now+60000,result.retryAt??0):Math.max(now+delay,next.marketRetryAt??0,result.retryAt??0)).toISOString();
      const encodedNext=JSON.stringify(next);
      if(!observed&&encodedNext===current.payload&&current.retries===retries&&due<=current.due)continue;
      this.sql.exec("UPDATE competitive_candidates SET due=?,lastAttempt=?,retries=?,payload=? WHERE k=?",due,new Date(now).toISOString(),retries,encodedNext,r.k);
    }
    this.put("competitive_refresh_status",{at:new Date().toISOString(),chain,source:extraDexByKey.size?source+" + multi-chain DEX":source,state:result.ok||bgMultiHits.size>0||extraDexByKey.size>0?"ok":result.state??"degraded",reason:result.reason??null,requested:Math.max(batch.length,bgMultiHits.size+extraDexByKey.size),refreshed,aggregates,absentFromRecentDiscovery:absent,retryAt:result.retryAt??null});
    const selected=batch.map(r=>[...this.sql.exec("SELECT * FROM competitive_candidates WHERE k=?",r.k)][0]).filter(r=>r&&riskDue(JSON.parse(r.payload),now,{protectedCandidate:protectedKeys.has(r.k),adverse:r.state==="QUARANTINED"})).sort((a,b)=>Number(protectedKeys.has(b.k))-Number(protectedKeys.has(a.k))||(Date.parse(JSON.parse(a.payload).lastRiskAttempt??"1970-01-01")||0)-(Date.parse(JSON.parse(b.payload).lastRiskAttempt??"1970-01-01")||0))[0];
    if(Date.now()<task.deadline&&!this.settings().paused){
      await this.runAutomatedAuditBatch(now,{maxTargets:selected?2:1,minIntervalMs:60000,forceKeys:selected?[selected.k]:null});
    }
  }
  top10(){
    const now=Date.now(),maintenance=this.get("coverage_v71")??{};
    const rows=[...this.sql.exec("SELECT k,due,payload FROM competitive_candidates WHERE state!='ARCHIVED' ORDER BY lastSeen DESC,k LIMIT 260")].map(r=>applyMark(JSON.parse(r.payload),maintenance.marks?.[r.k],now));
    applyWarnings(rows,this.get("bitget_explore_v1")?.flagged);
    for(const row of rows){
      const k=(row.network??"solana")+":"+row.mint,mark=maintenance.marks?.[k];
      // Only confirmed adverse FullInfo findings are material. Legacy warningAt marks
      // from the prior warning-as-risk logic are downgraded to advisory warnings.
      if(mark?.securityEvidence?.materialFlag)row.thirdPartyRisk={...row.thirdPartyRisk,materialFlag:true,source:"Bitget Web3 FullInfo",checkedAt:mark.securityEvidence.checkedAt};
      else if(mark?.warningAt||mark?.providerWarningAt||mark?.securityEvidence?.warnings?.length){
        row.providerWarnings=[...new Set([...(row.providerWarnings??[]),...(mark.securityEvidence?.warnings??[]),"Bitget provider warning recorded"])];
      }
      // Map real Bitget FullInfo distribution and safety fields into the existing
      // evidence schema. Missing fields stay missing; no defaults are invented.
      const shares=mark?.providerShares;
      const top10=Number.isFinite(row.top10OwnerPct)?row.top10OwnerPct:(Number.isFinite(shares?.top10)?shares.top10:null);
      const holderCount=Number.isFinite(row.liveMarket?.holders)?row.liveMarket.holders:(Number.isFinite(row.holders?.holderCount)?row.holders.holderCount:null);
      if(top10!==null&&holderCount!==null&&row.holders?.complete!==true){
        row.holders={...row.holders,complete:true,top10OwnerPct:top10,holderCount,source:row.holders?.source??"Bitget Web3 FullInfo"};
      }else if(top10!==null&&row.holders&&!Number.isFinite(row.holders.top10OwnerPct)){
        row.holders={...row.holders,top10OwnerPct:top10};
      }
      const creator=Number.isFinite(row.creatorHoldingPct)?row.creatorHoldingPct:(Number.isFinite(row.devHolderPct)?row.devHolderPct:(Number.isFinite(shares?.dev)?shares.dev:null));
      if(creator!==null)row.creatorHoldingPct=creator;
      if(!Array.isArray(row.assessment?.flags))row.assessment={...(row.assessment??{}),flags:[]};
    }
    const idMap=new Map([...this.sql.exec("SELECT k,status,name,symbol,decimals,is_pool FROM token_identities")].map(r=>[r.k,r]));
    for(const r of rows){
      const id=idMap.get((r.network??"solana")+":"+(r.network==="solana"?r.mint:String(r.mint).toLowerCase()));
      if(!id)continue;
      if(!sanitizeIdentityLabel(r.name,r.mint)&&id.name)r.name=id.name;
      if(!sanitizeIdentityLabel(r.symbol,r.mint)&&id.symbol)r.symbol=id.symbol;
      if(r.decimals==null&&id.decimals!=null)r.decimals=id.decimals;
      if(id.is_pool)r.isPoolContract=true;
      if(!r.identityStatus)r.identityStatus=id.status;
    }
    const input=rows.length?rows:this.discoveryRows(),rawByKey=new Map(input.map(x=>[(x.network??"solana")+":"+x.mint,x])),result=competitiveRank(input,REVIEWED_PROJECTS,Date.now(),this.competitivePrevious(),this.competitiveConfig());
    const social=socialCohort(input);let autoReviews=0,partialAudits=0,failedRiskAudits=0;const autoFor=e=>buildAutomatedProjectReview({...(rawByKey.get(e.key)??{}),...e},now);
    for(const list of [result.live,result.overall,result.refresh,result.pending,...Object.values(result.liveByChain),...Object.values(result.chains),...Object.values(result.refreshByChain),...Object.values(result.pendingByChain)])for(const e of list){e.socialIntelligence=social[e.key]??null;if(!e.automatedReview)e.automatedReview=autoFor(e);}
    for(const e of result.allCandidates??[]){
      if(!e.automatedReview)e.automatedReview=autoFor(e);
      if(e.automatedReview?.status==="AUTO_VERIFIED")autoReviews++;
      else if(["PARTIAL_EVIDENCE","PARTIAL_AUDIT"].includes(e.automatedReview?.status))partialAudits++;
      else if(["FAIL_RISK","FAILED_RISK"].includes(e.automatedReview?.status))failedRiskAudits++;
    }
    const idResolved=rows.filter(e=>hasResolvedIdentity(e)&&!isPoolMintMismatch(e)).length;
    const idPool=rows.filter(e=>isPoolMintMismatch(e)).length;
    const idUnsupported=rows.filter(e=>e.identityStatus==="unsupported"||e.identityStatus==="pool-mismatch").length;
    const identityResolution={total:rows.length,resolved:idResolved,poolMismatch:idPool,unsupported:idUnsupported,pending:Math.max(0,rows.length-idResolved-idPool),pct:rows.length?Math.round((idResolved/rows.length)*1000)/10:0};
    const backedOffKeys=new Set(Object.entries(maintenance.assetBackoff??{}).filter(([,v])=>v?.retryAt>now).map(([k])=>k));
    const tiers=tierSummary(rows,now,{protectedKeys:this.protectedCandidates(),savedMarks:maintenance.marks??{},backedOffKeys});
    result.registry={requestMetrics:this.get("adaptive_request_metrics"),researchPriority:priorityCounts(rows,Date.now(),this.protectedCandidates()),lastPrefilter:this.get("research_prefilter_status"),dailyPrefilter:this.get("research_prefilter_daily"),riskRefresh:this.get("competitive_risk_status"),active:rows.length,archived:[...this.sql.exec("SELECT COUNT(*) AS n FROM competitive_candidates WHERE state='ARCHIVED'")][0].n,backlog:[...this.sql.exec("SELECT COUNT(*) AS n FROM competitive_candidates WHERE state!='ARCHIVED' AND due<=?",new Date().toISOString())][0].n,oldestDue:[...this.sql.exec("SELECT MIN(due) AS at FROM competitive_candidates WHERE state!='ARCHIVED'")][0].at,refresh:this.get("competitive_refresh_status"),lastCycle:this.get("competitive_cycle"),identityResolution,tiers,hotCohort:tiers.hotCohort};
    result.intelligence.coverage=coverageSummary(rows,now);
    result.registry.freshnessSegments=freshnessSegments(rows,now,{rankingKeys:new Set([...(result.publicTop10??[]),...(result.live??[]),...(result.overall??[])].map(e=>(e.network??"solana")+":"+(e.network&&e.network!=="solana"?String(e.mint).toLowerCase():e.mint)))});
    const activeDue=new Set([...this.sql.exec("SELECT k FROM competitive_candidates WHERE state!='ARCHIVED' AND due<=?",new Date(now).toISOString())].map(row=>row.k));
    let nextExpiry=Math.min(Infinity,...Object.values(result.publicTop10ByChain??{}).flat().map(e=>e.publicExpiresAt));
    const covered=rows.filter(e=>{
      const m=marketSample(e,now);
      const at=Date.parse(m?.at);
      if(!m?.venue||!m.source||/aggregate/i.test(m.source)||!(at<=now&&now-at<EVIDENCE_TTLS.marketMs))return false;
      nextExpiry=Math.min(nextExpiry,at+EVIDENCE_TTLS.marketMs);
      return activeDue.has(e.network+":"+e.mint);
    }).length;
    const totalFreshActive=Object.values(result.intelligence.coverage??{}).reduce((n,c)=>n+(c?.fresh??0),0);
    const marketObserved=rows.filter(e=>Boolean(marketSample(e,now))).length;
    const stageCounts={discovered:rows.length,identitiesResolved:idResolved,metadataScreened:rows.filter(e=>Boolean(e.metadataClaims?.links?.length||e.metadataJsonClaims?.links?.length||e.socialEvidence?.website||e.socialEvidence?.x||e.publicSocial?.links?.length)).length,marketFetched:marketObserved,marketObserved,securityChecked:rows.filter(e=>Boolean(e.checkedAt||e.authorities||e.evmContractAudit||e.thirdPartyRisk||(e.sellability?.state&&e.sellability.state!=="unknown"))).length,researchPending:result.pending?.length??0,underReview:rows.filter(e=>Boolean(e.checkedAt||e.authorities||e.holders||e.evmContractAudit)).length,automatedAudited:autoReviews,autoVerified:autoReviews,partialAudits,failedRiskAudits,hotTotal:tiers.hotCohort?.total??0,hotFresh:tiers.hotCohort?.fresh??0,hotFreshPct:tiers.hotCohort?.freshPct??0,watchlistEligible:rows.filter(e=>e.lifecycle==="WATCHLIST_ELIGIBLE").length,eliteEligible:result.overall?.length??0,refreshPending:result.refresh?.length??0,quarantined:rows.filter(e=>e.lifecycle==="QUARANTINED").length,deepStarted:result.registry.dailyPrefilter?.deepStarted??0,deepStartedDaily:result.registry.dailyPrefilter?.deepStarted??0,metadataOnlyDaily:result.registry.dailyPrefilter?.metadataOnly??0};
    result.registry.stageTelemetry=stageCounts;
    result.registry.activeFreshness={fresh:totalFreshActive,total:rows.length,pct:rows.length?Math.round((totalFreshActive/rows.length)*1000)/10:0};
    result.registry.exactRefreshBacklog=activeDue.size-covered;
    result.registry.coveredWhileDue=covered;
    result.registry.nextMarketExpiry=Number.isFinite(nextExpiry)?nextExpiry:null;
    const decisionsList=this.get("maintenance_decisions")??[];
    result.intelligence.maintenance=decisionsList[0]??null;
    result.intelligence.freshnessCost=freshnessCostReport(decisionsList,this.infra.status(),now);
    result.intelligence.sources=maintenance.sources??null;
    result.intelligence.maintenanceState=maintenance.state??null;
    if(Date.parse(maintenance.at)>Date.parse(result.registry.lastCycle?.at??"1970-01-01")){
      result.registry.lastCycle={at:maintenance.at,id:maintenance.id,policy:maintenance.policy,mode:"minimum coverage"};
    }
    result.intelligence.reviewCount=REVIEWED_PROJECTS.length;
    result.intelligence.automatedReviewCount=autoReviews;
    result.intelligence.task=this.get("evidence_task");
    result.summary=Object.fromEntries(["all","solana","bsc","ethereum"].map(chain=>[chain,cohortSummary(result,chain)]));
    result.decisions=[...this.sql.exec("SELECT payload FROM competitive_decisions ORDER BY at DESC LIMIT 40")].map(r=>JSON.parse(r.payload));
    return result;
  }
  async recordAggregate(next){
    const now=Date.now(),samples={...(next.alphaObservations??{})},prior=this.get("aggregate_outcome_v51");
    const due=aggregateDue(prior,now,30,samples);
    if(due.length&&now-(this.get("aggregate_attempt_v51")??0)>=120000&&(this.get("provider_cooldown_api.jup.ag")?.retryAt??0)<=now){
      this.put("aggregate_attempt_v51",now);
      const mints=due.map(k=>k.slice(7)).filter(isMint);
      if(mints.length){const r=await this.providerJSON("alpha-history-jupiter","https://api.jup.ag/tokens/v2/search?query="+mints.join(","),Array.isArray);
        if(r.ok)for(const k of due){const m=aggregateMark(r.data,k.slice(7),Date.parse(r.at));if(m)samples[k]={...samples[k],market:m};}
      }
    }
    const state=advanceAggregate(prior,samples,Date.now());
    if(JSON.stringify(state)!==JSON.stringify(prior))this.put("aggregate_outcome_v51",state);
  }
  recoveryState(){
    return recoveryReport({providers:this.providerHealth(),network:{solana:this.get("status"),bsc:this.get("evm_status_bsc"),ethereum:this.get("evm_status_ethereum")},events:{bsc:this.get("evm_event_status_bsc"),ethereum:this.get("evm_event_status_ethereum")},metrics:this.get("adaptive_request_metrics"),outcomes:this.alphaOutcomeSummary().horizons,aggregate:aggregateSummary(this.get("aggregate_outcome_v51")),previous:this.get("recovery_status_v51")});
  }
  async recordAlpha(next){
    const now=Date.parse(next.at),samples={...(next.alphaObservations??{})};
    // Seed from ALL active observed candidates with a valid real venue & checkedAt within 60m (decoupled from ranking eligibility).
    const marks=this.get("coverage_v71")?.marks??{};
    const activeRows=[...this.sql.exec("SELECT k,payload FROM competitive_candidates WHERE state!='ARCHIVED' LIMIT 260")];
    for(const r of activeRows){
      if(samples[r.k]?.market?.venue)continue;
      const merged=applyMark(JSON.parse(r.payload),marks[r.k],now);
      const m=marketSample(merged,now);
      const mAt=Date.parse(m?.at??"");
      if(m?.venue&&m.source&&!/aggregate/i.test(m.source)&&Number.isFinite(m.price)&&m.price>0&&Number.isFinite(mAt)&&mAt<=now&&now-mAt<=3600000){
        samples[r.k]={...(samples[r.k]??{}),market:m,lifecycle:merged.lifecycle??null,qualified:false,liveLead:false,critical:merged.critical??null,scores:null};
      }
    }
    // Bound work by the existing durable due queue; never fabricate old prices.
    const known=new Set([...this.sql.exec("SELECT k FROM alpha_baselines")].map(x=>x.k));
    for(const [k,s] of Object.entries(samples)){if(known.has(k))continue;if(!s.market?.venue||!Number.isFinite(s.market.price)||s.market.price<=0)continue;const baseline={...s,at:next.at,minPrice:s.market.price,gate:s.decision,decision:freezeDecision(s,next.at)};this.sql.exec("INSERT OR IGNORE INTO alpha_baselines VALUES(?,?,?,?,?)",k,next.at,new Date(now+HORIZONS[0]*60000).toISOString(),0,JSON.stringify(baseline));}
    const due=[...this.sql.exec("SELECT k,step,payload FROM alpha_baselines WHERE step<? AND due<=? ORDER BY due LIMIT 150",HORIZONS.length,next.at)];
    // Follow exact pairs even after they leave the live shortlist. Limit to three
    // existing free provider batches every three minutes, and honor host cooldown.
    const dexFollowable=new Set(["DEX Screener","DEX Screener batched market observation","Bitget Web3 API"]);
    if(due.length&&(this.get("provider_cooldown_api.dexscreener.com")?.retryAt??0)<=Date.now()&&Date.now()-(this.get("alpha_history_attempt")??0)>=180000){
      this.put("alpha_history_attempt",Date.now());
      for(const chain of ["solana","bsc","ethereum"]){
        const eligible=due.filter(r=>{
          const b=JSON.parse(r.payload),m=b.market,current=samples[r.k]?.market,minutes=HORIZONS[r.step],deadline=Date.parse(b.at)+minutes*60000+Math.max(5,Math.min(60,Math.ceil(minutes*.1)))*60000;
          return Date.now()<=deadline&&r.k.startsWith(chain+":")&&m?.venue?.startsWith("dex:")&&dexFollowable.has(m.source)&&!(current?.venue===m.venue&&current?.source===m.source&&Date.parse(current.at)>=Date.parse(b.at)+HORIZONS[r.step]*60000);
        }).slice(0,30);
        if(!eligible.length)continue;
        const mints=eligible.map(r=>r.k.slice(chain.length+1)).filter(m=>chain==="solana"?isMint(m):/^0x[0-9a-fA-F]{40}$/.test(m));
        if(!mints.length)continue;
        const p=await this.providerJSON("alpha-history-"+chain,"https://api.dexscreener.com/tokens/v1/"+chain+"/"+mints.join(","),Array.isArray);
        if(p.ok)for(const r of eligible){const observed=exactDexOutcome(p.data,r.k,JSON.parse(r.payload),Date.parse(p.at));if(observed)samples[r.k]={...observed,critical:samples[r.k]?.critical??null};}
      }
    }
    const evaluatedAt=Date.now();
    for(const row of due){
      const base=JSON.parse(row.payload),current=samples[row.k],minutes=HORIZONS[row.step],out=horizonOutcome(base,current,minutes,evaluatedAt);
      if(!out)continue;
      if(current?.historicalMarketOnly)out.critical=null;
      if(out.status==="observed"){out.price=current.market.price;out.liquidity=current.market.liquidity;out.source=current.market.source;out.exitFeasibility=current.historicalMarketOnly?null:current.exitFeasibility??null;}
      if(out.status==="observed"&&Number.isFinite(current?.market?.price))base.minPrice=Math.min(base.minPrice??current.market.price,current.market.price);
      out.sampledDrawdownPct=Number.isFinite(base.minPrice)&&base.market?.price>0?100*(base.minPrice/base.market.price-1):null;
      this.sql.exec("INSERT OR IGNORE INTO alpha_outcomes VALUES(?,?,?,?)",row.k,minutes,next.at,JSON.stringify(out));
      const step=row.step+1,due=step<HORIZONS.length?new Date(Date.parse(base.at)+HORIZONS[step]*60000).toISOString():"9999-12-31T00:00:00.000Z";
      this.sql.exec("UPDATE alpha_baselines SET step=?,due=?,payload=? WHERE k=?",step,due,JSON.stringify(base),row.k);
    }
    this.sql.exec("DELETE FROM alpha_baselines WHERE step>=? AND at<?",HORIZONS.length,new Date(now-30*86400000).toISOString());
    this.sql.exec("DELETE FROM alpha_outcomes WHERE at<?",new Date(now-30*86400000).toISOString());
    if(now-(this.get("alpha_holdout_at")??0)>=3600000){const rows=[...this.sql.exec("SELECT b.k AS key,b.at AS baselineAt,b.payload AS baseline,o.minutes,o.payload AS outcome FROM alpha_baselines b JOIN alpha_outcomes o ON o.k=b.k ORDER BY b.at DESC LIMIT 2500")].map(r=>({key:r.key,baselineAt:r.baselineAt,minutes:r.minutes,liveLead:JSON.parse(r.baseline).liveLead,baseline:JSON.parse(r.baseline),outcome:JSON.parse(r.outcome)}));this.put("v71_strata",HORIZONS.map(h=>evaluate(rows,h)));this.put("alpha_holdout",HORIZONS.map(h=>alphaHoldout(rows,h)));this.put("adaptive_disagreement_audit",HORIZONS.map(h=>disagreementAudit(rows,h)));this.put("adaptive_shadow_calibration",HORIZONS.map(h=>shadowCalibration(rows,h)));this.put("adaptive_drift_audit",HORIZONS.map(h=>driftAudit(rows,h)));this.put("adaptive_frozen_disagreements",HORIZONS.map(h=>frozenDisagreementReport(rows,h)));this.put("adaptive_paper_summary",paperSummary(rows));this.put("alpha_holdout_at",now);}
  }
  async runOutcomeSampling(now=Date.now(),{minIntervalMs=120000,snapshotOnly=false}={}){
    if(this.settings().paused)return {ok:false,skipped:"paused"};
    const infraNow=this.infra.status();
    if(!snapshotOnly&&(infraNow.budgetBreakdown?.researchRemaining??0)<=400)return {ok:false,skipped:"budget"};
    if(snapshotOnly&&(infraNow.overrun||infraNow.spentUnits>=infraNow.totalLimit-1024))return {ok:false,skipped:"budget"};
    if(now-(this.get("alpha_outcome_paced_at")??0)<minIntervalMs)return {ok:false,skipped:"interval"};
    const rank=this.lastComputedRank??this.top10();
    this.lastComputedRank=rank;
    if(!rank)return {ok:false,skipped:"no-rank"};
    this.put("alpha_outcome_paced_at",now);
    const prevAlphaSt=this.get("alpha_outcome_status");
    try{
      await this.recordAlpha(rank);
      if(!prevAlphaSt||prevAlphaSt.state!=="ok"||now-Date.parse(prevAlphaSt.at??"")>=300000)this.put("alpha_outcome_status",{state:"ok",at:rank.at,snapshotOnly});
    }catch{
      this.put("alpha_outcome_status",{state:"degraded",at:rank.at,reason:"Outcome persistence failed"});
    }
    if(!snapshotOnly){
      try{
        await this.recordAggregate(rank);
        const prevAggSt=this.get("aggregate_status_v51");
        if(!prevAggSt||prevAggSt.state!=="ok"||now-Date.parse(prevAggSt.at??"")>=300000)this.put("aggregate_status_v51",{state:"ok",at:new Date(now).toISOString()});
      }catch{
        this.put("aggregate_status_v51",{state:"degraded",at:new Date(now).toISOString()});
      }
    }
    return {ok:true,at:rank.at,snapshotOnly};
  }
  alphaOutcomeSummary(discovery={}){
    const counts=[...this.sql.exec("SELECT minutes,COUNT(*) AS total,SUM(CASE WHEN json_extract(payload,'$.status')='observed' THEN 1 ELSE 0 END) AS observed FROM alpha_outcomes GROUP BY minutes")];
    const calibration=this.get("adaptive_shadow_calibration")??[];
    const drift=this.get("adaptive_drift_audit")??[];
    const disagreementAuditList=this.get("adaptive_disagreement_audit")??[];
    const paper=this.get("adaptive_paper_summary");
    const benchmark=resourceBenchmark(this.get("maintenance_decisions")??[],this.infra.status(),discovery);
    const pick60=xs=>xs.find(x=>x?.minutes===60)??xs[0]??null;
    return {horizons:HORIZONS.map(minutes=>{const row=counts.find(x=>x.minutes===minutes);return {minutes,total:row?.total??0,observed:row?.observed??0,missing:(row?.total??0)-(row?.observed??0)};}),tracking:[...this.sql.exec("SELECT COUNT(*) AS n FROM alpha_baselines WHERE step<?",HORIZONS.length)][0]?.n??0,mode:"Bounded discovery cohort; exact DEX follow-up within shared free quota; missing outcomes explicit",aggregate:aggregateSummary(this.get("aggregate_outcome_v51")),aggregateStatus:this.get("aggregate_status_v51"),holdout:this.get("alpha_holdout")??[],disagreementAudit:disagreementAuditList,strata:this.get("v71_strata")??[],calibration,driftAudit:drift,frozenDisagreements:this.get("adaptive_frozen_disagreements")??[],paper,benchmark,capabilityAudit:auditCapabilities(),promotionGate:promotionGate({calibration:pick60(calibration),drift:pick60(drift),disagreement:pick60(disagreementAuditList),paper,benchmark}),shadow:this.get("lab_evaluation")?.model??null,status:this.get("alpha_outcome_status")};
  }
  async refreshRetainedRanking(){
    if(this.rankingRunning||this.settings().paused)return;
    this.rankingRunning=true;
    try{
      const next=this.top10(),last=this.get("top10_snapshot");
      this.lastComputedRank=next;
            const nextTop10={at:next.at,overall:next.overall,live:next.live.map(e=>({key:e.key,name:e.name,rank:e.rank,network:e.network,score:e.score}))};
      if(JSON.stringify(nextTop10)!==JSON.stringify(last))this.put("top10_snapshot",nextTop10);
      const priorCycle=this.get("competitive_cycle");
      if(priorCycle?.at!==next.at)this.put("competitive_cycle",{at:next.at,previousAt:priorCycle?.at??last?.at??null,policy,id:policy+"/"+next.at,task:this.get("evidence_task")});
    }finally{this.rankingRunning=false;} 
  }
  async updateTop10({skipRefresh=false}={}){
    if(this.rankingRunning||this.settings().paused)return;
    const last=this.get("top10_snapshot");if(last&&Date.now()-Date.parse(last.at)<this.infra.status().rankingMs)return;
    this.rankingRunning=true;
    try{
      const now=Date.now(),before=this.competitivePrevious();this.ingestCompetitive(this.discoveryRows(),now);this.trimCompetitive(now);
      if(!skipRefresh)try{await this.refreshCompetitive(now);}catch{this.put("competitive_refresh_status",{state:"degraded",at:new Date().toISOString(),reason:"Refresh failed; prior observations retained"});}
      const next=this.top10(),changes=rankingChanges(last,next);this.lastComputedRank=next;
      const decisions=decisionEvents(before,next.alphaObservations,next.at);for(const d of decisions)this.recordCompetitiveDecision(d);
      const riskAlerts=[...new Map(decisions.filter(d=>["CRITICAL_RISK","LIQUIDITY_COLLAPSE"].includes(d.code)&&before[d.key]&&before[d.key].lifecycle!=="QUARANTINED"&&Object.keys(before[d.key].ranks??{}).length>0).map(d=>[d.key,d])).values()];
      for(const [k,s] of Object.entries(next.alphaObservations)){
        if(before[k]?.lifecycle!==s.lifecycle)this.sql.exec("UPDATE competitive_candidates SET state=? WHERE k=? AND state!='ARCHIVED' AND state!=?",s.lifecycle,k,s.lifecycle);
        if(s.liquidityReference||before[k]?.liquidityReference){const memory={critical:s.critical,liquidityReference:s.liquidityReference,market:s.market,lastRank:s.lastRank};const old=[...this.sql.exec("SELECT payload FROM competitive_candidates WHERE k=?",k)][0];if(old){const e=JSON.parse(old.payload);if(JSON.stringify(e.competitiveRiskMemory)!==JSON.stringify(memory)){e.competitiveRiskMemory=memory;this.sql.exec("UPDATE competitive_candidates SET payload=? WHERE k=?",JSON.stringify(e),k);}}}
      }
      for(const [k,s] of Object.entries(next.alphaObservations))if(Object.keys(s.ranks??{}).length){const due=new Date(Date.now()+120000).toISOString();this.sql.exec("UPDATE competitive_candidates SET due=? WHERE k=? AND due>? AND state!='ARCHIVED'",due,k,due);if(k.startsWith("solana:"))this.sql.exec("UPDATE research_queue SET next=? WHERE mint=? AND next>?",due,k.slice(7),due);}
      const snapChanged=JSON.stringify(before)!==JSON.stringify(next.alphaObservations);
      const lastSnapAt=Date.parse(last?.at??"");
      if(snapChanged||!Number.isFinite(lastSnapAt)||Date.now()-lastSnapAt>=300000){
        this.put("competitive_snapshot",next.alphaObservations);
        this.put("competitive_cycle",{at:next.at,previousAt:last?.at??null,policy,id:policy+"/"+next.at,task:this.get("evidence_task")});
      }
      const liveChanges=rankingChanges({overall:last?.live??[]},{at:next.at,overall:next.live,alphaObservations:next.alphaObservations});
      const nextTop10={at:next.at,overall:next.overall,live:next.live.map(e=>({key:e.key,name:e.name,rank:e.rank,network:e.network,score:e.score}))};
      if(snapChanged||liveChanges.entered.length||liveChanges.removed.length||liveChanges.moved.length||!Number.isFinite(lastSnapAt)||Date.now()-lastSnapAt>=300000){
        this.put("top10_snapshot",nextTop10);
      }
      if(liveChanges.entered.length||liveChanges.removed.length||liveChanges.moved.length){const compact=xs=>xs.map(e=>({key:e.key,name:e.name,network:e.network,rank:e.rank,score:e.score,reason:e.reason??null,alpha:e.alpha?Object.fromEntries(Object.entries(e.alpha.scores).map(([k,v])=>[k,v.score])):null}));this.put("top10_live_history",[{at:next.at,entered:compact(liveChanges.entered),removed:compact(liveChanges.removed),moved:liveChanges.moved},...(this.get("top10_live_history")??[])].slice(0,30));}
      if(!skipRefresh)try{await this.runOutcomeSampling(Date.now());}catch{}
      if(this.infra.status().profile){
       try{this.put("recovery_status_v51",this.recoveryState());}catch{}
      }
      const settings=this.settings(),at=Date.now();
      const history=this.get("top10_history")??[];
      if(changes.entered.length||changes.removed.length||changes.moved.length){
        history.unshift(changes);history.length=Math.min(history.length,30);this.put("top10_history",history);
      }
      const lines=material(settings,changes,riskAlerts,at);
      if(lines.length)await this.sendReport("ranking:"+next.at,"top10-change",["GemRadar AI | Top 10 research update",...lines,"Evidence ranking only"].join("\n"));
      const allByKey=new Map((next.allCandidates??[]).map(x=>[x.key,x]));
      const watchSet=new Set((this.get("watchlist")??[]).map(x=>isEvmAddr(x)?x.toLowerCase():x));
      const dayKey=new Date(at).toISOString().slice(0,10);
      for(const d of riskAlerts){
        const e=allByKey.get(d.key);
        if(e&&allowed(settings,e.network,"risk",at))await this.sendReport("risk:"+e.key+":"+d.code,"risk-alert",rankDetailReport(e),{html:true,replyMarkup:rankingDetailKeyboard(e)});
      }
      for(const e of next.allCandidates??[]){
        const prevLife=before[e.key]?.lifecycle??null;
        if(e.lifecycle==="ELITE_ELIGIBLE"&&prevLife!=="ELITE_ELIGIBLE"&&allowed(settings,e.network,"entry",at)){
          await this.sendReport("elite:"+e.key,"elite-eligible",rankDetailReport(e),{html:true,replyMarkup:rankingDetailKeyboard(e)});
        }else if(settings.alertMode==="qualified-research"&&e.lifecycle==="WATCHLIST_ELIGIBLE"&&prevLife!=="WATCHLIST_ELIGIBLE"&&allowed(settings,e.network,"entry",at)){
          await this.sendReport("live:"+e.key,"live-eligible",rankDetailReport(e),{html:true,replyMarkup:rankingDetailKeyboard(e)});
        }
        if((e.lifecycle==="ELITE_ELIGIBLE"||(settings.alertMode==="qualified-research"&&e.lifecycle==="WATCHLIST_ELIGIBLE"))&&Number.isFinite(e.alpha?.market?.change5m)&&e.alpha.market.change5m>=15&&allowed(settings,e.network,"movement",at)){
          await this.sendReport("surge:"+e.key+":"+dayKey,"momentum-surge",rankDetailReport(e),{html:true,replyMarkup:rankingDetailKeyboard(e)});
        }
        if((watchSet.has(e.mint)||watchSet.has(e.key))&&prevLife&&prevLife!==e.lifecycle&&allowed(settings,e.network,"discovery",at)){
          await this.sendReport("watch:"+e.key+":"+e.lifecycle,"watchlist-update",rankDetailReport(e),{html:true,replyMarkup:rankingDetailKeyboard(e)});
        }
      }
      if(!lines.length&&settings.digest&&allowed(settings,null,"digest",at)&&new Date(at).getUTCHours()>=12){
        const id="digest:"+next.at.slice(0,10);
        if(![...this.sql.exec("SELECT 1 FROM alerts WHERE mint=? AND kind=?",id,"digest")].length)
          await this.sendReport(id,"digest",digest(settings,next,history,this.alphaOutcomeSummary(),this.recoveryState(),at));
      }
    }finally{this.rankingRunning=false;}
  }
  async alarm(){
    if(this.env?.PREVIEW_MODE||this.alarmRunning)return;
    this.alarmRunning=true;
    const alarmStart=Date.now();
    let heavyDue=null,clocks=null,leaseHeld=false,paused=false,maintenanceDue=false,maintenanceHandled=false;
    const priorityEnabled=!!(this.env?.BITGET_WEB3_API_KEY&&this.env?.BITGET_WEB3_API_SECRET);
    const alarmId=this.alarmWorkerId??=globalThis.crypto?.randomUUID?.()??("alarm-"+Math.random().toString(36).slice(2));
    const priorScheduled=this.schedulerState?.scheduledDueMs??null;
    const lagMs=priorScheduled!=null?Math.max(0,alarmStart-priorScheduled):null;
    this.schedulerState={...(this.schedulerState??{}),actualStartAt:new Date(alarmStart).toISOString(),schedulerLagMs:lagMs};
    let infra;
    try{
      infra=this.infra.status();
      const recoveryKey="v9.3-recovery";
      if((infra.budgetBreakdown?.researchRemaining??0)>=256&&this.get("v9_provider_recovery_key")!==recoveryKey){
        const setIfDiff=(k,v)=>{if(JSON.stringify(this.get(k))!==JSON.stringify(v))this.put(k,v);};
        setIfDiff("v9_provider_recovery_key",recoveryKey);
        if(this.infra.venueCost>48)this.infra.venueCost=Math.min(this.infra.venueCost,24);
        setIfDiff("goplus_token",null);
        if(!(this.get("provider_cooldown_api.gopluslabs.io")?.retryAt>Date.now())){
          setIfDiff("provider_cooldown_api.gopluslabs.io",null);
          setIfDiff("provider_429_strikes_api.gopluslabs.io",0);
        }
        for(const gk of ["provider_health_goplus-bsc","provider_health_goplus-ethereum","provider_health_goplus-solana"]){
          const gh=this.get(gk);
          if(gh&&/signature verification failure/i.test(gh.reason??""))setIfDiff(gk,null);
        }
        const alSol=this.get("provider_health_alchemy-solana");
        if(alSol&&/Block not available|was skipped|Transaction version/i.test(alSol.reason??"")){
          setIfDiff("provider_health_alchemy-solana",{...alSol,ok:true,state:"ok",authState:"authenticated",retryAt:null});
          setIfDiff("alchemy_solana_retry_at",0);
        }
        for(const ch of ["bsc","ethereum"]){
          const src=this.get("evm_event_sources_"+ch);
          if(src&&src["alchemy://"+ch]?.reason==="HTTP 400"){
            setIfDiff("evm_event_sources_"+ch,{...src,["alchemy://"+ch]:{lastAttempt:0,retryAt:0,state:"ok",reason:null}});
          }
        }
      }
      infra=this.infra.status();
      const hadClocks=Boolean(this.get("clocks_v1"));
      clocks=createClocks(alarmStart,this.get("clocks_v1"),{stagger:priorityEnabled});
      if(!hadClocks&&!priorityEnabled){for(const name of Object.keys(clocks.due))clocks.due[name]=alarmStart;}
      const claimed=acquireLease(clocks,alarmId,alarmStart,50000);
      if(!claimed){
        await this.scheduleAlarm(Math.max(5000,(clocks.lease?.until??alarmStart)-Date.now()+1000));
        return;
      }
      clocks=claimed;leaseHeld=true;
      paused=this.settings().paused;
      maintenanceDue=isDue(clocks,"maintenance",alarmStart);
      this.cycle={remaining:infra.mode==="normal"?14:8,deadline:Date.now()+(maintenanceDue?45000:20000)};
      // Telegram is independent of the market and research clocks.
      if(this.infra.canCommand()){
        try{await this.drainTelegramInbox(6);}catch(e){if(!(e instanceof BudgetExhausted))console.log(JSON.stringify({event:"tg_inbox_drain_err",type:errorCode(e)}));}
        try{await this.infra.runCommandScope(128,async()=>{await this.pollCommands(true);});}catch(e){if(!(e instanceof BudgetExhausted))console.log(JSON.stringify({event:"tg_poll_err",type:errorCode(e)}));}
        try{await this.infra.runCommandScope(128,async()=>{await this.sendAnnouncementOutbox(40);});}catch(e){if(!(e instanceof BudgetExhausted))console.log(JSON.stringify({event:"tg_outbox_err",type:errorCode(e)}));}
      }
      // The delivery clock is a real interval; advance it after delivery work so a
      // due delivery clock cannot re-arm the alarm every watchdog minimum forever.
      if(isDue(clocks,"delivery",alarmStart))clocks=advanceClock(clocks,"delivery",alarmStart,CLOCK_POLICY.deliveryMs);
      // 1) Market clock: one bounded Bitget batch every 3 minutes. It never waits for research spending.
      if(!paused&&priorityEnabled&&isDue(clocks,"market",Date.now())){
        const nowMs=Date.now();
        const cooling=(this.get("provider_cooldown_bopenapi.bgwapi.io")?.retryAt??0)>nowMs;
        if(cooling){
          clocks=advanceClock(clocks,"market",nowMs,60000);
        }else if(this.infra.startCoverage()){
          try{
            this.infra.coverageLeft=Math.min(this.infra.coverageLeft,24*this.infra.policy.rowCost);
            const marketResult=await priorityMarket(this,nowMs,clocks.due.maintenance??0);
            if(marketResult?.updated>0){this.lastComputedRank=null;this.readSnapshot=null;this.publicRankCache=null;}
          }catch(e){if(!(e instanceof BudgetExhausted))console.log(JSON.stringify({event:"market_clock_err",type:errorCode(e)}));}
          finally{this.infra.coverageLeft=null;}
          clocks=advanceClock(clocks,"market",Date.now(),CLOCK_POLICY.marketMs);
        }else{
          clocks=advanceClock(clocks,"market",nowMs,60000);
        }
      }
      // 2) Security clock: one bounded GoPlus/authority target every 10 minutes, even in paced mode.
      if(!paused&&isDue(clocks,"security",Date.now())&&this.infra.canCommand()){
        const nowSec=Date.now();
        try{
          await this.infra.runCommandScope(192,async()=>{await this.runAutomatedAuditBatch(nowSec,{maxTargets:1,minIntervalMs:CLOCK_POLICY.securityMs});});
        }catch(e){if(!(e instanceof BudgetExhausted))console.log(JSON.stringify({event:"security_clock_err",type:errorCode(e)}));}
        clocks=advanceClock(clocks,"security",nowSec,CLOCK_POLICY.securityMs);
      }
      // 3) Research clock: bounded shortlist refresh every 15 minutes while total budget remains.
      if(!paused&&isDue(clocks,"research",Date.now())){
        const nowRes=Date.now(),resInfra=this.infra.status();
        const canSpend=!resInfra.overrun&&this.infra.canCommand()&&resInfra.spentUnits<resInfra.coverageLimit-1024&&(resInfra.budgetBreakdown?.researchRemaining??0)>600;
        if(canSpend){
          try{await this.refreshCompetitive(nowRes,{bypassPaced:true});}catch(e){if(!(e instanceof BudgetExhausted))console.log(JSON.stringify({event:"research_clock_err",type:errorCode(e)}));}
        }
        clocks=advanceClock(clocks,"research",nowRes,CLOCK_POLICY.researchMs);
      }
      // 4) Full maintenance pass: only when its own clock is due.
      if(!this.infra.canResearch()){
        if(!paused&&maintenanceDue&&this.infra.startCoverage()){
          let venueOnly=false,summary=null;
          try{
            summary=await maintain(this,BUILD_RELEASE);
            venueOnly=summary?.venueOnly===true;
            if(summary)await this.verifyDelivery(this.lastComputedRank);
          }finally{
            // Close coverage timing right after maintain() so independent paced tasks never inflate venueCost.
            this.infra.finishCoverage(infra.spentUnits,venueOnly);
          }
          const postInfra=this.infra.status();
          const nextMaintenance=Math.max(CLOCK_POLICY.maintenanceMs,this.infra.workDelay(infra,Date.now()-alarmStart));
          clocks=advanceClock(clocks,"maintenance",Date.now(),nextMaintenance);maintenanceHandled=true;
          if(postInfra.mode==="paced"&&postInfra.spentUnits<postInfra.researchLimit*(Date.now()%86400000)/86400000+1500&&(postInfra.budgetBreakdown?.researchRemaining??0)>600&&Date.now()<this.cycle.deadline-6000){
            try{
              const cursor=this.get("paced_step_cursor")??0;
              this.put("paced_step_cursor",(cursor+1)%5);
              if(cursor===2)await this.evmScan();
              else if(cursor===3&&!venueOnly)await this.profileScan();
              else if(cursor===4&&!venueOnly&&postInfra.spentUnits+400<this.infra.policy.researchLimit)await this.scan();
            }catch{}
          }
        }
        // 4b) Ranking clock: recompute from retained evidence in recovery-only mode
        // without new upstream research calls, inside the bounded command reserve.
        if(!paused&&isDue(clocks,"ranking",Date.now())&&this.infra.canCommand()){
          const nowRank=Date.now();
          try{await this.infra.runCommandScope(64,async()=>{await this.refreshRetainedRanking();});}
          catch(e){if(!(e instanceof BudgetExhausted))console.log(JSON.stringify({event:"ranking_clock_err",type:errorCode(e)}));}
          clocks=advanceClock(clocks,"ranking",nowRank,CLOCK_POLICY.rankingMs);
        }
        // 5) Outcomes clock: bounded sampling after fresh evidence is retained.
        if(!paused&&isDue(clocks,"outcomes",Date.now())){
          const nowOut=Date.now(),outInfra=this.infra.status();
          const snapshotOnly=outInfra.mode==="recovery-only"||(outInfra.budgetBreakdown?.researchRemaining??0)<=400;
          try{await this.runOutcomeSampling(nowOut,{snapshotOnly,minIntervalMs:CLOCK_POLICY.outcomesMs});}catch{}
          clocks=advanceClock(clocks,"outcomes",nowOut,CLOCK_POLICY.outcomesMs);
        }
        return;
      }
      if(!maintenanceDue)return;
      const now=Date.now(),solAge=now-Date.parse(this.get("status")?.started??""),solDue=!paused&&!this.running&&(!Number.isFinite(solAge)||solAge>=(infra.mode==="normal"?60000:120000)),evmDue=!paused&&!this.evmRunning&&now-(this.get("evm_attempt")??0)>=90000&&(this.get("provider_cooldown_api.geckoterminal.com")?.retryAt??0)<=now,profileDue=!priorityEnabled&&(infra.profile||(this.get("provider_cooldown_api.dexscreener.com")?.retryAt??0)>now&&(this.get("provider_cooldown_api.jup.ag")?.retryAt??0)<=now)&&!paused&&!this.profileRunning&&now-(this.get("profile_discovery_attempt")??0)>=180000;
      const task=researchPlan({now,solDue,evmDue,profileDue,eventDue:!paused&&!this.eventRunning&&this.eventDue(now),previous:this.get("adaptive_discovery_cursor")});
      if(task)this.put("adaptive_discovery_cursor",task);
      // Telegram commands already ran at the start of this alarm, independent of research.
      // Alternate first access to the shared provider budget.
      const rankFirst=["solana","event"].includes(task)&&this.get("status")?.release===BUILD_RELEASE;
      if(rankFirst&&this.infra.canResearch())try{await this.updateTop10();}catch(e){if(e instanceof BudgetExhausted)return;}
      if(task&&this.infra.canResearch()&&Date.now()<this.cycle.deadline)try{await (task==="solana"?this.scan():task==="evm"?this.evmScan():task==="event"?this.eventScan():this.profileScan());}catch(e){if(e instanceof BudgetExhausted)return;}
      if(!rankFirst&&this.infra.canResearch())try{await this.updateTop10();}catch{}
      if(this.lastComputedRank&&this.infra.canResearch())await this.verifyDelivery(this.lastComputedRank);
      if(!paused&&isDue(clocks,"outcomes",Date.now())){
        const nowOut=Date.now(),outInfra=this.infra.status();
        const snapshotOnly=outInfra.mode==="recovery-only"||(outInfra.budgetBreakdown?.researchRemaining??0)<=400;
        try{await this.runOutcomeSampling(nowOut,{snapshotOnly,minIntervalMs:CLOCK_POLICY.outcomesMs});}catch{}
        clocks=advanceClock(clocks,"outcomes",nowOut,CLOCK_POLICY.outcomesMs);
      }
      clocks=advanceClock(clocks,"maintenance",Date.now(),Math.max(CLOCK_POLICY.maintenanceMs,this.infra.workDelay(infra,Date.now()-alarmStart)));maintenanceHandled=true;
    }catch(e){console.log(JSON.stringify({event:"infra_recovery",type:e?.name??"Error"}));}
    finally{
      this.cycle=null;
      this.running=this.evmRunning=this.profileRunning=this.eventRunning=this.rankingRunning=this.polling=false;
      const end=Date.now();
      if(leaseHeld&&clocks){
        if(maintenanceDue&&!maintenanceHandled&&!paused)clocks=advanceClock(clocks,"maintenance",end,CLOCK_POLICY.maintenanceMs);
        if(Number.isFinite(clocks.due?.market)&&clocks.due.market<end-5000)clocks=advanceClock(clocks,"market",end,CLOCK_POLICY.marketMs);
        clocks=releaseLease(clocks,alarmId);
        try{this.put("clocks_v1",clocks);}catch{}
        const delayMs=nextDelay(clocks,end,{min:5000,max:300000});
        this.schedulerState={...(this.schedulerState??{}),actualEndAt:new Date(end).toISOString(),scheduledDueMs:end+delayMs,clocks:clockSummary(clocks,end)};
        try{await this.scheduleAlarm(delayMs);this.infra.checkpoint(infra);}
        catch(e){console.log(JSON.stringify({event:"infra_alarm_deferred",type:e?.name??"Error"}));}
      }
      this.alarmRunning=false;
    }
  }
  async tick(){
    if(this.env?.PREVIEW_MODE)return;
    // Cron is only a watchdog; it must not start a second scan or Telegram poll.
    await this.ensureAlarm();
  }
  settings(){const saved=this.get("settings")??{};return {paused:false,alerts:true,...saved,alertMode:alertMode(saved)};}
  async activity(e){
    if(!e.transactionConfirmed||!isMint(e.curveAddress))return null;
    const rows=await this.read("getSignaturesForAddress",[e.curveAddress,{limit:8,commitment:"confirmed"}]);
    if(!Array.isArray(rows))return null;
    const list=rows.filter(x=>x.err===null&&typeof x.signature==="string").slice(0,4);
    const result=await Promise.allSettled(list.map(async x=>({signature:x.signature,tx:await this.read("getTransaction",[x.signature,{encoding:"jsonParsed",commitment:"confirmed",maxSupportedTransactionVersion:0}])})));
    const valid=result.filter(x=>x.status==="fulfilled"&&x.value.tx);
    const now=Date.now(),trades=valid.flatMap(x=>tradeEvents(x.value.tx,e.mint,e.curveAddress,x.value.signature)),buyers=sampledBuyers(trades,now),prior=[];
    for(const wallet of buyers){
      for(const r of this.sql.exec("SELECT w.wallet,w.mint,w.firstAt,o.payload FROM wallet_observed_buy w JOIN alpha_outcomes o ON o.k=('solana:'||w.mint) AND o.minutes=60 WHERE w.wallet=? AND w.mint!=? ORDER BY w.firstAt DESC LIMIT 20",wallet,e.mint)){const out=JSON.parse(r.payload);if(out.status==="observed")prior.push({...r,outcomeAt:out.at,returnPct:out.returnPct});}
      this.sql.exec("INSERT OR IGNORE INTO wallet_observed_buy VALUES(?,?,?)",wallet,e.mint,new Date(now).toISOString());
    }
    e.walletIntelligence=walletCohort(buyers,prior,now);
    return activitySample(trades,list.length,valid.length,now);
  }
  enrichDisplay(e,prefetchedSnapshots=null){
    const rows=[...this.sql.exec("SELECT payload FROM lab_observations WHERE mint=? ORDER BY bucket DESC LIMIT 288",e.mint)].map(r=>JSON.parse(r.payload));
    const snapRows=prefetchedSnapshots?.get(e.mint)??[...this.sql.exec("SELECT at,price,cap,liquidity FROM snapshots WHERE mint=? ORDER BY at DESC LIMIT 96",e.mint)];
    const mergedSeries=new Map();
    for(const r of rows){if(Number.isFinite(r.price)&&r.price>0)mergedSeries.set(r.at,{at:r.at,price:r.price,liquidity:r.liquidity??null,cap:null,source:"observation"});}
    for(const s of snapRows){if(Number.isFinite(s.price)&&s.price>0){const prev=mergedSeries.get(s.at)??{};mergedSeries.set(s.at,{at:s.at,price:s.price,liquidity:s.liquidity??prev.liquidity??null,cap:s.cap??prev.cap??null,source:"snapshot"});}}
    const series=[...mergedSeries.values()].sort((a,b)=>Date.parse(a.at)-Date.parse(b.at)).slice(-96);
    const withPublic={...e,publicSocial:this.get("public_social_profiles")?.[profileKey("solana",e.mint)]};
    const display={...withPublic,socialProfile:socialProfile(withPublic),priceRange:priceRange(rows),series,riskLabel:riskLabel(e),links:tokenLinks(e.mint)};
    return {...display,displayPrice:currentPrice(display),researchState:researchState(display),missingEvidence:candidateReasons(display)};
  }
  recordObservation(e){
    const o=observation(e);if(!o)return;
    this.sql.exec("INSERT OR IGNORE INTO lab_observations VALUES(?,?,?,?)",o.mint,Math.floor(Date.parse(o.at)/300000),o.at,JSON.stringify(o));
  }
  evaluate(){
    const last=this.get("lab_evaluation");if(last&&Date.now()-Date.parse(last.at)<3600000)return;
    const rows=[...this.sql.exec("SELECT payload FROM lab_observations ORDER BY at DESC LIMIT 2500")].map(r=>JSON.parse(r.payload));
    const result=evaluateOutcomes(rows),model=shadowModel(result.evaluated);delete result.evaluated;
    this.put("lab_evaluation",{...result,model,at:new Date().toISOString(),window:"Up to 2,500 retained observations, bounded selection"});
    this.sql.exec("DELETE FROM lab_observations WHERE at<?",new Date(Date.now()-30*86400000).toISOString());
  }
  reserve(cost){const b=reserveBudget(this.get("credit_budget"),cost);this.put("credit_budget",{day:b.day,used:b.used,limit:b.limit});if(!b.allowed)throw Error("Daily research credit budget reached");}
  async solanaRpc(method,params,{reserveCost=0}={}){
    const now=Date.now();
    if(this.env?.PREVIEW_MODE)throw Error("RPC disabled in preview mode");
    const heliusCooling=(this.get("helius_retry_at")??0)>now;
    const hasHelius=typeof this.env?.HELIUS_API_KEY==="string"&&this.env.HELIUS_API_KEY.trim()!=="";
    const hasAlchemy=typeof this.env?.ALCHEMY_API_KEY==="string"&&this.env.ALCHEMY_API_KEY.trim()!=="";
    const alchemyCooling=(this.get("alchemy_solana_retry_at")??0)>now;
    const standardMethod=!["getTokenAccounts","getAsset"].includes(method);
    const upgradeTxParams=(p)=>method==="getTransaction"&&Array.isArray(p)&&p[1]&&typeof p[1]==="object"&&p[1].maxSupportedTransactionVersion===0?[p[0],{...p[1],maxSupportedTransactionVersion:1}]:null;
    if(reserveCost>0)this.reserve(reserveCost);
    const putHealth=(healthKey,status)=>{
      const prev=this.get(healthKey);
      if(!prev||prev.ok!==status.ok||prev.state!==status.state||prev.authState!==status.authState||prev.reason!==status.reason||prev.retryAt!==status.retryAt||now-Date.parse(prev.at??"")>=120000){
        this.put(healthKey,status);
      }
    };
    if(hasHelius&&!heliusCooling){
      let res=await heliusRpc(this.env,method,params,{now});
      if(res.txVersionUnsupported){
        const upgraded=upgradeTxParams(params);
        if(upgraded)res=await heliusRpc(this.env,method,upgraded,{now:Date.now()});
      }
      putHealth("provider_health_helius-rpc",{ok:res.ok||Boolean(res.txVersionUnsupported||res.slotUnavailable),state:res.txVersionUnsupported?"unsupported-tx-version":res.slotUnavailable?"slot-unavailable":res.state,authState:res.authState??(res.ok?"authenticated":null),reason:res.reason??null,retryAt:res.retryAt??null,latencyMs:res.latencyMs??null,at:res.at});
      if(res.ok)return res.result;
      if(res.retryAt&&res.retryAt>now)this.put("helius_retry_at",Math.max(this.get("helius_retry_at")??0,res.retryAt));
      if(res.slotUnavailable&&method==="getBlockTime"){
        this.skippedSlots=[...(this.skippedSlots??[]),{slot:params?.[0]??null,at:res.at}].slice(-20);
        const err=Error(res.reason??"Block not available for slot");err.slotUnavailable=true;throw err;
      }
      if((res.txVersionUnsupported||res.slotUnavailable)&&(!standardMethod||!hasAlchemy||alchemyCooling)){
        const err=Error(res.reason??"Unsupported transaction version or pruned slot");err.txVersionUnsupported=Boolean(res.txVersionUnsupported);err.slotUnavailable=Boolean(res.slotUnavailable);throw err;
      }
      if(!standardMethod||!hasAlchemy||alchemyCooling){
        const error=Error(res.http?"RPC HTTP "+res.http:(res.reason??"RPC returned error"));
        if(res.retryAt)error.retryAt=res.retryAt;
        throw error;
      }
    }
    if(standardMethod&&hasAlchemy&&!alchemyCooling){
      let res=await alchemyRpc("solana",this.env,method,params,{now});
      if(res.txVersionUnsupported){
        const upgraded=upgradeTxParams(params);
        if(upgraded)res=await alchemyRpc("solana",this.env,method,upgraded,{now:Date.now()});
      }
      putHealth("provider_health_alchemy-solana",{ok:res.ok||Boolean(res.txVersionUnsupported||res.slotUnavailable),state:res.txVersionUnsupported?"unsupported-tx-version":res.slotUnavailable?"slot-unavailable":res.state,authState:res.authState??(res.ok?"authenticated":null),reason:res.reason??null,retryAt:res.retryAt??null,latencyMs:res.latencyMs??null,at:res.at});
      if(res.ok)return res.result;
      if(res.retryAt&&res.retryAt>now)this.put("alchemy_solana_retry_at",Math.max(this.get("alchemy_solana_retry_at")??0,res.retryAt));
      const error=Error(res.http?"RPC HTTP "+res.http:(res.reason??"Alchemy Solana RPC unavailable"));
      if(res.txVersionUnsupported)error.txVersionUnsupported=true;
      if(res.slotUnavailable)error.slotUnavailable=true;
      if(res.retryAt)error.retryAt=res.retryAt;
      throw error;
    }
    throw Error(heliusCooling?"RPC cooldown":"RPC not configured");
  }
  async read(method,params){
    return this.solanaRpc(method,params,{reserveCost:["getTokenAccounts","getAsset"].includes(method)?10:1});
  }
  async solPrice(){const old=this.get("sol_quote");if(old&&Date.now()-Date.parse(old.checkedAt)<180000)return old;
    const last=this.get("sol_attempt")??0;if(Date.now()-last<60000)return null;this.put("sol_attempt",Date.now());
    try{const r=await this.providerJSON("dex-sol-quote","https://api.dexscreener.com/token-pairs/v1/solana/"+SOL,Array.isArray);if(r.ok){const q=solQuote(r.data,Date.parse(r.at));if(q){this.put("sol_quote",q);return q;}}}catch{}
    return this.coinbaseQuote();
  }
  async venueSol(curves){
    const hasRpc=Boolean(this.env?.HELIUS_API_KEY||this.env?.ALCHEMY_API_KEY);
    if(!curves.length||!hasRpc||this.env?.PREVIEW_MODE)return {state:"unavailable",marks:[]};
    const now=Date.now(),heliusCooling=(this.get("helius_retry_at")??0)>now,alchemyCooling=(this.get("alchemy_solana_retry_at")??0)>now;
    if((!this.env?.HELIUS_API_KEY||heliusCooling)&&(!this.env?.ALCHEMY_API_KEY||alchemyCooling))return {state:"cooldown",retryAt:this.get("helius_retry_at")??this.get("alchemy_solana_retry_at"),marks:[]};
    // Debit both reads before dispatch. No refunds for an incomplete batch.
    this.reserve(2);
    const quote=await this.coinbaseQuote(false);
    const marks=await curveBatch(curves,(method,params)=>this.solanaRpc(method,params),quote);
    return {state:marks.length?"ok":"degraded",marks,curveState:marks.length?"observed":"no comparable quote"};
  }
  async maintenanceSol(curves,now){
    const started=new Date(now).toISOString();
    let events=[],added=0,event=null,marks=[],curveState="unavailable",source="PumpPortal maintenance sample";
    if(now-(this.get("pumpportal_failure")??0)>3600000){
      try{events=await sample();}catch{this.put("pumpportal_failure",Date.now());}
    }
    if(!events.length&&this.env.HELIUS_API_KEY&&!(this.get("helius_retry_at")>Date.now())){
      try{
        const fallback=await parsedDiscovery(this.env,this.read.bind(this),this.reserve.bind(this));
        events=fallback.events;
        source=fallback.source;
      }catch{}
    }
    for(const e of events.slice(0,2)){
      if(!this.sql.exec("INSERT OR IGNORE INTO events VALUES(?,?,?,?)",e.signature,e.kind,e.observedAt,JSON.stringify(e)).rowsWritten)continue;
      event=e;added++;
      this.sql.exec("INSERT OR IGNORE INTO research_queue(mint,signature,kind,created,next,tries) VALUES(?,?,?,?,?,0)",e.mint,e.signature,e.kind,e.observedAt,e.observedAt);
      break;
    }
    const finished=new Date().toISOString(),state=events.length?"ok":"degraded";
    this.put("status",{release:BUILD_RELEASE,started,finished,state,partial:true,source,received:events.length,added,lastSuccessfulScan:events.length?finished:this.get("status")?.lastSuccessfulScan??null});
    if(this.env.HELIUS_API_KEY||this.env.ALCHEMY_API_KEY){
      try{
        if(event&&!event.transactionConfirmed){
          const tx=await this.read("getTransaction",[event.signature,{encoding:"jsonParsed",commitment:"confirmed",maxSupportedTransactionVersion:0}]);
          const decoded=parsePumpTransaction(tx,event.signature).find(e=>e.mint===event.mint&&e.kind===event.kind);
          if(decoded)event={...event,...decoded,network:"solana"};
        }
        if(event?.transactionConfirmed)curves.unshift(event);
        if(curves.length){
          const quote=await this.coinbaseQuote();
          marks=await curveBatch(curves,this.read.bind(this),quote);
          curveState=marks.length?"observed":"no comparable quote";
        }
      }catch{curveState="degraded";}
    }
    return {event,marks,curveState,received:events.length,state};
  }
  async coinbaseQuote(cache=true){
    const old=this.get("sol_quote");
    if(old&&Date.now()-Date.parse(old.observedAt??old.checkedAt)<120000)return old;
    if(this.get("coinbase_retry_at")>Date.now())return null;
    try{
      const r=await fetch("https://api.exchange.coinbase.com/products/SOL-USD/ticker",{signal:AbortSignal.timeout(5000),redirect:"manual"});
      if(!r.ok){this.put("coinbase_retry_at",Date.now()+Math.max(60000,retryDelay(r.status,r.headers.get("retry-after"))));return null;}
      const quote=quoteFallback(await boundedJSON(r));
      if(cache&&quote)this.put("sol_quote",quote);
      return quote;
    }catch{return null;}
  }
  async scan(){
    if(this.running)return;
    if(this.settings().paused){this.put("status",{state:"paused",finished:new Date().toISOString()});return;}
    const last=this.get("status");
    if(last?.release===(BUILD_RELEASE)&&last?.started&&Date.now()-Date.parse(last.started)<45000)return;
    this.running=true;
    const started=new Date().toISOString();if(!last||last.state!=="sampling"||Date.now()-Date.parse(last.started??"")>=60000)this.put("status",scanStarting(last,BUILD_RELEASE,started,this.get("last_successful_scan")));
    try{
      let discovery,feedError=null;try{
      const lastFailure=this.get("pumpportal_failure")??0;
      if(Date.now()-lastFailure>60*60000){
        try{const events=await sample();if(events.length)discovery={events,inspected:null,source:"PumpPortal sample"};else throw Error("Empty PumpPortal sample");}
        catch{feedError="PumpPortal unavailable; using RPC";this.put("pumpportal_failure",Date.now());}
      }
      if(!discovery){
        const lastParsed=this.get("last_parsed_attempt")??0;
        if(Date.now()-lastParsed>=170000){
          this.put("last_parsed_attempt",Date.now());
          try{discovery=await parsedDiscovery(this.env,this.read.bind(this),this.reserve.bind(this));}
          catch(e){feedError="Filtered scan unavailable; using standard RPC ("+(e?.message?.startsWith("Parsed scan HTTP ")?e.message:"request failed")+")";}
        }
        if(!discovery)discovery=await rpcDiscovery(this.env,this.read.bind(this));
      }
      }catch(e){feedError=e?.message==="Daily research credit budget reached"?e.message:"Discovery provider temporarily unavailable";discovery={events:[],source:"Unavailable",inspected:0,partial:true,failed:true};}
      const events=discovery.events;let added=0;const candidates=[];
      for(const e of events){
        if([...this.sql.exec("SELECT 1 FROM events WHERE signature=? AND kind=?",e.signature,e.kind)].length)continue;
        this.sql.exec("INSERT INTO events VALUES(?,?,?,?)",e.signature,e.kind,e.observedAt,JSON.stringify(e));added++;candidates.push(e);
        this.sql.exec("INSERT INTO research_queue(mint,signature,kind,created,next,tries) VALUES(?,?,?,?,?,0) ON CONFLICT(mint) DO UPDATE SET signature=CASE WHEN excluded.kind='migration' THEN excluded.signature ELSE research_queue.signature END,kind=CASE WHEN excluded.kind='migration' THEN excluded.kind ELSE research_queue.kind END,next=CASE WHEN excluded.kind='migration' THEN excluded.next ELSE research_queue.next END",e.mint,e.signature,e.kind,e.observedAt,e.observedAt);
      }
      let enriched=0,sent=0,metadataOnly=0,deepStarted=0,metadataProbes=0;const qualified=[];let quote=null;const scanDeadline=Date.now()+35000;
      const stallCutoff=new Date(Date.now()-15*60000).toISOString();
      const stallDay=new Date(Date.now()-86400000).toISOString();
      if([...this.sql.exec("SELECT 1 FROM research_queue WHERE tries=0 AND next<? AND created>=? LIMIT 1",stallCutoff,stallDay)].length){
        this.sql.exec("UPDATE research_queue SET next=? WHERE tries=0 AND next<? AND created>=?",new Date().toISOString(),stallCutoff,stallDay);
      }
      if([...this.sql.exec("SELECT 1 FROM competitive_candidates WHERE state='DISCOVERED' AND retries=0 AND due<? LIMIT 1",stallCutoff)].length){
        this.sql.exec("UPDATE competitive_candidates SET due=? WHERE state='DISCOVERED' AND retries=0 AND due<?",new Date().toISOString(),stallCutoff);
      }
      const preferRepeat=Math.floor(Date.now()/60000)%3===0;const deep=preferRepeat;const watched=JSON.stringify(this.get("watchlist")??[]);
      const dueRows=[...this.sql.exec("SELECT * FROM research_queue WHERE next<=? AND created>=? ORDER BY CASE WHEN mint IN (SELECT value FROM json_each(?)) THEN 0 ELSE 1 END, next ASC LIMIT 24",new Date().toISOString(),new Date(Date.now()-86400000).toISOString(),watched)];
      const protectedKeys=this.protectedCandidates(),ownerSet=new Set(this.get("watchlist")??[]),priorityOrder={INCUMBENT:0,RISK_REVIEW:1,HIGH:2,MEDIUM:3,LOW:4,NO_SOCIAL:5};
      const prepared=dueRows.map(q=>{const row=[...this.sql.exec("SELECT payload FROM events WHERE signature=? AND kind=?",q.signature,q.kind)][0];if(!row)return null;const e=JSON.parse(row.payload),k="solana:"+q.mint,reg=[...this.sql.exec("SELECT payload,state FROM competitive_candidates WHERE k=?",k)][0],stored=reg?JSON.parse(reg.payload):{};const merged={...e,...stored,publicSocial:this.get("public_social_profiles")?.[k]??stored.publicSocial??e.publicSocial};const priority=researchPriority(merged,Date.now(),{protectedCandidate:protectedKeys.has(k),ownerWatched:ownerSet.has(q.mint),adverse:reg?.state==="QUARANTINED"});return {q,priority};}).filter(Boolean);
      const strong=prepared.filter(x=>x.priority.deepAllowed).sort((a,b)=>priorityOrder[a.priority.priority]-priorityOrder[b.priority.priority]||Date.parse(a.q.next)-Date.parse(b.q.next));
      const explore=prepared.filter(x=>!x.priority.deepAllowed).sort((a,b)=>Date.parse(a.q.next)-Date.parse(b.q.next));
      const deepLimit=deep?2:2,due=[...strong.slice(0,deepLimit),...explore.slice(0,3)].map(x=>x.q);
      for(const q of due){
        if(Date.now()>scanDeadline)break;
        const row=[...this.sql.exec("SELECT payload FROM events WHERE signature=? AND kind=?",q.signature,q.kind)][0];
        if(!row)continue;
        const e=JSON.parse(row.payload);const priorRiskEvidence=e.thirdPartyRisk;
        const k="solana:"+e.mint,reg=[...this.sql.exec("SELECT payload,state FROM competitive_candidates WHERE k=?",k)][0],stored=reg?JSON.parse(reg.payload):null;
        const protectedCandidate=this.protectedCandidates().has(k),ownerWatched=(this.get("watchlist")??[]).includes(e.mint),adverse=reg?.state==="QUARANTINED"||e.thirdPartyRisk?.materialFlag===true||e.assessment?.flags?.length>0||["blocked","high-impact","no-route-returned"].includes(e.sellability?.state);
        const opts={protectedCandidate,ownerWatched,adverse};
        const publicSocial=this.get("public_social_profiles")?.[k];
        if(stored){for(const f of ["metadataClaims","metadataJsonClaims","publicSocial","providerSocial","liveMarket"])if(stored[f]&&(!e[f]||Date.parse(stored[f].checkedAt)>Date.parse(e[f].checkedAt)))e[f]=stored[f];}
        if(publicSocial)e.publicSocial=publicSocial;
        if(!hasResolvedIdentity(e)){
          try{
            const idRes=await this.resolveIdentity("solana",e.mint,e,{allowRemote:metadataProbes<2});
            if(idRes.name)e.name=idRes.name;
            if(idRes.symbol)e.symbol=idRes.symbol;
            if(idRes.decimals!=null)e.decimals=idRes.decimals;
            e.identityStatus=idRes.status;
          }catch{}
        }
        let priority=researchPriority(e,Date.now(),opts);
        if(!priority.deepAllowed){
          if(!this.env?.BITGET_WEB3_API_KEY&&metadataProbes<2&&(!e.metadataProbeAt||Date.now()-Date.parse(e.metadataProbeAt)>=1800000)){
            metadataProbes++;e.metadataProbeAt=new Date().toISOString();
            try{
              const asset=await this.read("getAsset",{id:e.mint});
              if(asset?.id===e.mint){
                const links=asset.content?.links??{},md=asset.content?.metadata??{};
                const mdName=sanitizeIdentityLabel(md.name,e.mint),mdSym=sanitizeIdentityLabel(md.symbol,e.mint);
                if(!sanitizeIdentityLabel(e.name,e.mint)&&mdName)e.name=mdName;
                if(!sanitizeIdentityLabel(e.symbol,e.mint)&&mdSym)e.symbol=mdSym;
                if(mdName||mdSym)await this.resolveIdentity("solana",e.mint,e,{allowRemote:false});
                e.metadataClaims={checkedAt:new Date().toISOString(),links:[links.external_url,links.website,links.twitter,links.x,links.telegram,links.discord,links.github,md.external_url,md.website,md.twitter,md.x,md.telegram,md.discord,md.github].filter(x=>typeof x==="string").slice(0,12)};
                const uri=asset.content?.json_uri??e.metadataUri;
                if(uri){const ls=await readMetadata(uri);e.metadataJsonAt=new Date().toISOString();if(ls.length)e.metadataJsonClaims={links:ls,source:"Mint-bound public IPFS metadata",checkedAt:e.metadataJsonAt};}
              }
            }catch{}
            if(!e.metadataJsonClaims){
              try{
                let uri=e.metadataUri;
                if(!uri&&e.signature){
                  const tx=await this.read("getTransaction",[e.signature,{encoding:"jsonParsed",commitment:"confirmed",maxSupportedTransactionVersion:0}]);
                  const decoded=parsePumpTransaction(tx,e.signature,Date.now(),86400000).find(x=>x.mint===e.mint&&x.kind===e.kind);
                  if(decoded){e.transactionConfirmed=true;for(const field of ["curveAddress","curveTokenAccount","globalAddress","creator","metadataUri","name","symbol"])if(decoded[field]!=null)e[field]=decoded[field];uri=decoded.metadataUri??uri;}
                }
                if(uri){const ls=await readMetadata(uri);e.metadataJsonAt=new Date().toISOString();if(ls.length)e.metadataJsonClaims={links:ls,source:"Mint-bound public IPFS metadata (standard RPC URI)",checkedAt:e.metadataJsonAt};}
              }catch{}
            }
          }
          priority=researchPriority(e,Date.now(),opts);
          if(!priority.deepAllowed){
            // Light standard-RPC authority & top-accounts check on unverified items so discovery does not stall at 0 screened.
            if(!e.checkedAt&&metadataProbes<=2){
              try{
                const [account,largest,supply]=await Promise.all([this.read("getAccountInfo",[e.mint,{encoding:"jsonParsed",commitment:"confirmed"}]),this.read("getTokenLargestAccounts",[e.mint,{commitment:"confirmed"}]),this.read("getTokenSupply",[e.mint,{commitment:"confirmed"}])]);
                e.authorities=mintEvidence(account);
                e.top10TokenAccountsPct=accountConcentration(largest,supply);
                if(Number.isFinite(e.top10TokenAccountsPct))e.holders={complete:false,top10OwnerPct:e.top10TokenAccountsPct,source:"SPL largest accounts screening (partial)"};
                e.checkedAt=new Date().toISOString();
                if(e.authorities)enriched++;
              }catch{}
            }
            metadataOnly++;e.researchPriority=priority.priority;e.socialEvidence=socialProfile(e);
            this.sql.exec("UPDATE events SET payload=? WHERE signature=? AND kind=?",JSON.stringify(e),e.signature,e.kind);
            this.ingestCompetitive([e]);
            this.sql.exec("UPDATE research_queue SET tries=tries+1,next=? WHERE mint=?",new Date(Date.now()+(e.metadataProbeAt?Math.min(priority.deepMs,600000):180000)).toISOString(),q.mint);
            continue;
          }
        }
        if(!protectedCandidate&&!ownerWatched&&q.tries>0&&e.checkedAt&&Date.now()-Date.parse(e.checkedAt)<priority.deepMs){this.sql.exec("UPDATE research_queue SET next=? WHERE mint=?",new Date(Date.parse(e.checkedAt)+priority.deepMs).toISOString(),q.mint);continue;}
        if(deepStarted>=deepLimit+1){this.sql.exec("UPDATE research_queue SET next=? WHERE mint=?",new Date(Date.now()+60000).toISOString(),q.mint);continue;}
        deepStarted++;e.researchPriority=priority.priority;if(!quote)quote=await this.solPrice();
        try{
          const [account,tx,largest,supply]=await Promise.all([this.read("getAccountInfo",[e.mint,{encoding:"jsonParsed",commitment:"confirmed"}]),this.read("getTransaction",[e.signature,{encoding:"jsonParsed",commitment:"confirmed",maxSupportedTransactionVersion:0}]),this.read("getTokenLargestAccounts",[e.mint,{commitment:"confirmed"}]),this.read("getTokenSupply",[e.mint,{commitment:"confirmed"}])]);
          e.authorities=mintEvidence(account);
          e.chainBlockTime=Number.isFinite(tx?.blockTime)?new Date(tx.blockTime*1000).toISOString():null;
          const decoded=parsePumpTransaction(tx,e.signature,Date.now(),86400000).find(x=>x.mint===e.mint&&x.kind===e.kind);
          e.transactionConfirmed=!!decoded;
          if(decoded){for(const k of ["curveAddress","curveTokenAccount","globalAddress","creator","metadataUri","name","symbol"])if(decoded[k]!=null)e[k]=decoded[k];}
          const cachedMarket=stored?.market??e.market;const cacheAge=Date.now()-Date.parse(cachedMarket?.checkedAt??"");e.market=cacheAge>=0&&cacheAge<120000?cachedMarket:null;e.onChainCurve=null;e.curveValue=null;e.curveMovement=null;e.holders=null;e.creatorHoldingPct=null;e.top10NonCurveAccountsPct=null;e.signal=null;
          e.top10TokenAccountsPct=accountConcentration(largest,supply);
          e.insiderPct=null;e.sniperPct=null;e.bundlerPct=null;e.utilityVerified=false;e.largestAccounts=Array.isArray(largest?.value)?largest.value.slice(0,10).map(a=>({address:a.address,amount:a.amount})):null;
          try{
            const market=e.market||e.liveMarket?.priceUsd>0?null:await this.providerJSON("dex-sol-research","https://api.dexscreener.com/token-pairs/v1/solana/"+e.mint,Array.isArray);
            if(market?.ok){e.market=marketEvidence(market.data,e.mint,Date.parse(market.at));if(e.market)this.sql.exec("INSERT OR IGNORE INTO snapshots VALUES(?,?,?,?,?)",e.mint,e.market.checkedAt,e.market.priceUsd,e.market.marketCap,e.market.liquidityUsd);}
          }catch{}
          if(e.authorities)enriched++;
          if(e.transactionConfirmed&&e.curveAddress&&e.globalAddress){
            try{const [curve,global]=await Promise.all([this.read("getAccountInfo",[e.curveAddress,{encoding:"base64",commitment:"confirmed"}]),this.read("getAccountInfo",[e.globalAddress,{encoding:"base64",commitment:"confirmed"}])]);e.onChainCurve=decodeCurve(curve,global);}catch{}
          }
          if(e.onChainCurve){
            const curve=e.onChainCurve;
            e.creatorHoldingPct=null;e.top10NonCurveAccountsPct=null;
            if(isMint(curve.creator)){
              try{const owned=await this.read("getTokenAccountsByOwner",[curve.creator,{mint:e.mint},{encoding:"jsonParsed",commitment:"confirmed"}]);e.creatorHoldingPct=creatorShare(owned,supply);}catch{}
            }
            e.top10NonCurveAccountsPct=nonCurveAccountShare(largest,supply,e.curveTokenAccount);
            const price=Number(curve.virtualQuoteRaw)/Number(curve.virtualBaseRaw);
            const old=[...this.sql.exec("SELECT progress,ratio,at FROM curve_samples WHERE mint=? ORDER BY at DESC LIMIT 1",e.mint)][0];
            const at=new Date().toISOString();
            if(Number.isFinite(price)&&price>0&&curve.quoteMint){
              this.sql.exec("INSERT OR IGNORE INTO curve_samples VALUES(?,?,?,?)",e.mint,at,curve.estimatedProgressPct,price);
              e.curveMovement=old&&old.ratio>0?{observedChangePct:100*(price/old.ratio-1),previousAt:old.at,observedAt:at}:null;
            }
          }
          if(e.onChainCurve){e.curveValue=curveValuation(e.onChainCurve,supply,quote);}
          // Expensive DAS checks reserved for fresh candidates with a usable price, on every third minute.
          if(e.transactionConfirmed&&deep){
            try{
              const result=await this.read("getTokenAccounts",{mint:e.mint,page:1,limit:1000,options:{showZeroBalance:false}});
              if(Array.isArray(result?.token_accounts)&&result.token_accounts.length===1000){const second=await this.read("getTokenAccounts",{mint:e.mint,page:2,limit:1000,options:{showZeroBalance:false}});if(Array.isArray(second?.token_accounts))result.token_accounts.push(...second.token_accounts);}
              e.holders=holderEvidence(result,supply,e.mint,e.curveAddress,e.onChainCurve?.creator??e.creator);
              if(e.holders?.complete&&e.holders.creatorHoldingPct!==null)e.creatorHoldingPct=e.holders.creatorHoldingPct;
            }catch{}
            if(!e.holders&&Number.isFinite(e.top10NonCurveAccountsPct??e.top10TokenAccountsPct)){
              e.holders={complete:false,top10OwnerPct:e.top10NonCurveAccountsPct??e.top10TokenAccountsPct,creatorHoldingPct:e.creatorHoldingPct,source:"SPL largest non-curve accounts fallback (partial)"};
            }
            try{
              const asset=!this.env?.BITGET_WEB3_API_KEY&&(!e.metadataClaims?.checkedAt||Date.now()-Date.parse(e.metadataClaims.checkedAt)>=3600000)?await this.read("getAsset",{id:e.mint}):null;
              if(asset?.id===e.mint){const links=asset.content?.links??{},md=asset.content?.metadata??{};const label=metadataName(asset,e.mint);if(label&&!e.name)e.name=label;e.metadataClaims={name:typeof md.name==="string"?md.name.slice(0,80):null,description:typeof md.description==="string"?md.description.slice(0,300):null,checkedAt:new Date().toISOString(),links:[links.external_url,links.website,links.twitter,links.x,links.telegram,links.discord,md.external_url,md.website,md.twitter,md.x,md.telegram,md.discord,links.github,md.github].filter(x=>typeof x==="string").slice(0,12)};const uri=asset.content?.json_uri??e.metadataUri;if(!this.env?.BITGET_WEB3_API_KEY&&uri&&(!e.metadataJsonAt||Date.now()-Date.parse(e.metadataJsonAt)>3600000)){const links=await readMetadata(uri);e.metadataJsonAt=new Date().toISOString();if(links.length)e.metadataJsonClaims={links,source:"Mint-bound public IPFS metadata",checkedAt:e.metadataJsonAt};}}
            }catch{}
          }
          // Mint-bound content can be read on the first confirmed creation, independent of slow DAS holder checks.
          if(!this.env?.BITGET_WEB3_API_KEY&&e.transactionConfirmed&&e.metadataUri&&!e.metadataJsonClaims&&(!e.metadataJsonAt||Date.now()-Date.parse(e.metadataJsonAt)>3600000)){const links=await readMetadata(e.metadataUri);e.metadataJsonAt=new Date().toISOString();if(links.length)e.metadataJsonClaims={links,source:"Mint-bound public IPFS metadata",checkedAt:e.metadataJsonAt};}
          // Independent source review is not inferred from a wallet, name or metadata. No auto-fill.
          e.independentReview=null;e.activity=null;e.creatorHistory=null;e.thirdPartyRisk=(riskFresh(priorRiskEvidence)||priorRiskEvidence?.materialFlag===true)?priorRiskEvidence:null;
          if(e.transactionConfirmed&&e.kind==="create"&&Date.now()-Date.parse(e.chainBlockTime)<3600000&&deep){
            try{e.activity=await this.activity(e);}catch{}
            const creator=e.onChainCurve?.creator??e.creator;
            if(isMint(creator)){try{e.creatorHistory=creatorHistory(await this.read("getSignaturesForAddress",[creator,{limit:20,commitment:"confirmed"}]));}catch{}try{const rows=[...this.sql.exec("SELECT payload FROM events WHERE kind='create' AND (json_extract(payload,'$.creator')=? OR json_extract(payload,'$.onChainCurve.creator')=?) ORDER BY observed DESC LIMIT 100",creator,creator)].map(r=>JSON.parse(r.payload));e.creatorIntelligence=creatorCohort(e,rows);}catch{}}
          }
          // Cache-only risk lookups + optional authenticated GoPlus Solana security, bounded per 5m cycle.
          const priorRisk=this.get("risk_lookup_at")??0;
          if(e.transactionConfirmed&&Date.now()-priorRisk>=300000&&e.kind==="create"){
            this.put("risk_lookup_at",Date.now());
            try{const response=await fetch("https://api.rugcheck.xyz/v1/tokens/"+e.mint+"/report/summary?cacheOnly=true",{headers:{Accept:"application/json"},redirect:"manual",signal:AbortSignal.timeout(6000)});if(response.ok){const observed=riskSummary(await response.json(),e.mint);if(observed)e.thirdPartyRisk=observed;}}catch{}
            try{
              const gp=await this.auditGoPlus("solana",e.mint);
              if(gp){
                if(gp.sellability)e.sellability=retainAdverseSell(e.sellability,gp.sellability);
                if(gp.thirdPartyRisk?.materialFlag||!e.thirdPartyRisk)e.thirdPartyRisk=gp.thirdPartyRisk;
              }
            }catch{}
          }
          if(deep&&e.transactionConfirmed)await this.solSafety(e,supply?.value?.decimals);
          e.socialEvidence=socialProfile({...e,publicSocial:this.get("public_social_profiles")?.[profileKey("solana",e.mint)],socialEvidence:null});
          if(!e.name){const prior=[...this.sql.exec("SELECT payload FROM events WHERE json_extract(payload,'$.mint')=? AND kind='create' ORDER BY observed DESC LIMIT 1",e.mint)][0];if(prior){const known=JSON.parse(prior.payload);if(known.name)e.name=known.name;}}
          e.enrichmentError=false;e.checkedAt=new Date().toISOString();e.assessment=assess(e);if(e.thirdPartyRisk?.materialFlag)e.assessment.flags.push("Third-party material risk flag; review RugCheck");
          e.signal=signal(e)??earlySignal(e);
          if(!e.curveAddress||!e.holders?.complete||!Number.isFinite(e.holders.top10OwnerPct)||e.holders.top10OwnerPct>20||!Number.isFinite(e.creatorHoldingPct)||e.creatorHoldingPct>5||e.assessment.flags.length)e.signal=null;
          e.utilityGate=utilityGate(e);e.candidate=solAlertGate(e)?candidate(e):null;e.signal=e.candidate?.kind??null;if(!solAlertGate(e)){e.utilityGate={...e.utilityGate,eligible:false,reasons:[...(e.utilityGate.reasons??[]),"Fresh sell route and organic activity gate not passed"]};}
          this.recordObservation(e);
          this.sql.exec("UPDATE events SET payload=? WHERE signature=? AND kind=?",JSON.stringify(e),e.signature,e.kind);
          const settings=this.settings();
          if(canNotify(settings,e))qualified.push(e);
        }catch{e.enrichmentError=true;e.signal=null;this.sql.exec("UPDATE events SET payload=? WHERE signature=? AND kind=?",JSON.stringify(e),e.signature,e.kind);}
        const age=Date.now()-Date.parse(q.created);
        const delay=protectedCandidate||ownerWatched?priority.deepMs:Math.max(priority.deepMs,age<30*60000?180000:age<3600000?600000:3600000);
        this.sql.exec("UPDATE research_queue SET tries=tries+1,next=? WHERE mint=?",new Date(Date.now()+delay).toISOString(),q.mint);
      }
      const prefilter={policy:PRIORITY_POLICY,at:new Date().toISOString(),metadataOnly,deepStarted,metadataProbes};this.put("research_prefilter_status",prefilter);const day=prefilter.at.slice(0,10),prior=this.get("research_prefilter_daily");this.put("research_prefilter_daily",{day,metadataOnly:(prior?.day===day?prior.metadataOnly:0)+metadataOnly,deepStarted:(prior?.day===day?prior.deepStarted:0)+deepStarted,metadataProbes:(prior?.day===day?prior.metadataProbes:0)+metadataProbes});
      for(const e of qualified.sort((a,b)=>b.candidate.rank-a.candidate.rank)){if(canNotify(this.settings(),e)&&solAlertGate(e)&&candidate(e)&&await this.notify(this.enrichDisplay(e))){sent++;break;}}
      if(Date.now()-(this.get("scan_cleanup_at")??0)>=300000){
        this.put("scan_cleanup_at",Date.now());
        this.sql.exec("DELETE FROM research_queue WHERE created<?",new Date(Date.now()-86400000).toISOString());
        this.sql.exec("DELETE FROM snapshots WHERE at<?",new Date(Date.now()-7*86400000).toISOString());this.sql.exec("DELETE FROM curve_samples WHERE at<?",new Date(Date.now()-7*86400000).toISOString());
        this.sql.exec("DELETE FROM events WHERE observed < ?",new Date(Date.now()-7*86400000).toISOString());this.sql.exec("DELETE FROM wallet_observed_buy WHERE firstAt<?",new Date(Date.now()-30*86400000).toISOString());
      }
      try{this.evaluate();}catch{}
      if(!discovery.failed)this.put("last_successful_scan",new Date().toISOString());
      this.put("status",{release:BUILD_RELEASE,started,finished:new Date().toISOString(),state:discovery.failed?"degraded":"ok",lastSuccessfulScan:this.get("last_successful_scan"),reason:discovery.failed?feedError:null,received:events.length,added,enriched,sent,source:discovery.source,inspected:discovery.inspected,matched:discovery.matched??null,scanned:discovery.scanned??null,partial:discovery.partial??true,credits:discovery.credits??null,estimatedCreditBudget:this.get("credit_budget"),feedError,mode:"bounded minute sampling; launches can be missed"});
    }catch(e){this.put("status",{release:BUILD_RELEASE,started,finished:new Date().toISOString(),state:"error",lastSuccessfulScan:this.get("last_successful_scan")??last?.lastSuccessfulScan??(last?.state==="ok"?last.finished:null),source:last?.source??null,reason:e?.message==="Daily research credit budget reached"?e.message:typeof e?.message==="string"&&/^RPC HTTP \d{3}$/.test(e.message)?e.message:"Discovery unavailable; inspect provider status and quotas",mode:"bounded discovery"});}
    finally{this.running=false;const t=this.get("status");console.log(JSON.stringify({event:"radar_scan",release:BUILD_RELEASE,state:t?.state,received:t?.received??null,added:t?.added??null,enriched:t?.enriched??null,source:t?.source??null}));}
  }
  telegramReady(){return !(this.get("telegram_retry_at")>Date.now());}
  telegramResult(response,json){
    if(response.status===429||json?.error_code===429){
      const seconds=Number(json?.parameters?.retry_after??response.headers?.get("retry-after"));
      this.put("telegram_retry_at",Date.now()+1000*(Number.isFinite(seconds)&&seconds>0?seconds:60));
    }
    return response.ok&&json?.ok===true?"sent":"rejected";
  }
  async telegramWebhookSecret(){
    if(typeof this.env?.TELEGRAM_WEBHOOK_SECRET==="string"&&this.env.TELEGRAM_WEBHOOK_SECRET.trim())return this.env.TELEGRAM_WEBHOOK_SECRET.trim();
    const token=this.env?.TELEGRAM_BOT_TOKEN;if(!token)return null;
    const digest=await crypto.subtle.digest("SHA-256",new TextEncoder().encode("gemradar-webhook:"+token));
    return "grwh_"+[...new Uint8Array(digest)].slice(0,20).map(b=>b.toString(16).padStart(2,"0")).join("");
  }
  recordTelegramLatency({receivedAt,startedAt,ackedAt=null,sentAt=null,messageDateMs=null,mode="polling"}){
    const end=sentAt??Date.now();
    const workerStart=Number.isFinite(receivedAt)?receivedAt:(Number.isFinite(startedAt)?startedAt:null);
    const workerMs=Number.isFinite(workerStart)?Math.max(0,end-workerStart):null;
    const preWebhookMs=Number.isFinite(messageDateMs)&&Number.isFinite(receivedAt)?Math.max(0,receivedAt-messageDateMs):null;
    const endToEndMs=Number.isFinite(messageDateMs)?Math.max(0,end-messageDateMs):workerMs;
    if(!Number.isFinite(workerMs))return;
    const prev=this.get("telegram_latency_samples")??{samples:[],mode};
    const samples=[...(prev.samples??[]),{ms:workerMs,workerMs,preWebhookMs,endToEndMs,ackMs:Number.isFinite(ackedAt)&&Number.isFinite(startedAt)?Math.max(0,ackedAt-startedAt):null,at:new Date(end).toISOString()}].slice(-60);
    this.put("telegram_latency_samples",{samples,mode,updatedAt:new Date(end).toISOString()});
  }
  telegramLatencyStats(){
    const saved=this.get("telegram_latency_samples");
    const pct=(arr,p)=>{const s=arr.filter(Number.isFinite).sort((a,b)=>a-b);return s.length?s[Math.min(s.length-1,Math.floor((s.length-1)*p))]:null;};
    const list=saved?.samples??[];
    const workerVals=list.map(x=>x.workerMs??x.ms);
    const preVals=list.map(x=>x.preWebhookMs);
    const e2eVals=list.map(x=>x.endToEndMs??x.ms);
    const last=list.at(-1)??null;
    const webhookInfo=this.get("telegram_webhook_info");
    return {
      count:workerVals.filter(Number.isFinite).length,
      mode:webhookInfo?.active?"webhook":(saved?.mode??"polling"),
      p50Ms:pct(workerVals,0.5),
      p95Ms:pct(workerVals,0.95),
      p99Ms:pct(workerVals,0.99),
      lastMs:last?(last.workerMs??last.ms??null):null,
      postWebhook:{count:workerVals.filter(Number.isFinite).length,p50Ms:pct(workerVals,0.5),p95Ms:pct(workerVals,0.95),p99Ms:pct(workerVals,0.99),lastMs:last?(last.workerMs??last.ms??null):null},
      preWebhook:{count:preVals.filter(Number.isFinite).length,p50Ms:pct(preVals,0.5),p95Ms:pct(preVals,0.95),p99Ms:pct(preVals,0.99),lastMs:last?.preWebhookMs??null},
      endToEnd:{count:e2eVals.filter(Number.isFinite).length,p50Ms:pct(e2eVals,0.5),p95Ms:pct(e2eVals,0.95),p99Ms:pct(e2eVals,0.99),lastMs:last?(last.endToEndMs??last.ms??null):null},
      updatedAt:saved?.updatedAt??null,
      webhookActive:Boolean(webhookInfo?.active)
    };
  }
  async telegramApi(method,body,timeoutMs=7000){
    const token=this.env?.TELEGRAM_BOT_TOKEN;if(!token)throw Error("Telegram not configured");
    if(!this.telegramReady())throw Error("Cooldown");
    const r=await fetch("https://api.telegram.org/bot"+token+"/"+method,{method:"POST",redirect:"manual",headers:{"Content-Type":"application/json"},body:JSON.stringify(body),signal:AbortSignal.timeout(timeoutMs)});
    const j=await boundedJSON(r);
    const tState=this.telegramResult(r,j);
    if(tState!=="sent"){
      const err=Error("Telegram "+method+" rejected ("+(j?.description??r.status)+")");
      err.telegramState=tState;err.status=r.status;err.errorCode=j?.error_code;err.description=j?.description;err.retryAfter=j?.parameters?.retry_after;
      throw err;
    }
    return j.result;
  }
  async ensureTelegramBotProfile(){
    if(this.env?.PREVIEW_MODE||this.get("telegram_commands_release")===BUILD_RELEASE||!this.telegramReady())return;
    this.put("telegram_commands_release",BUILD_RELEASE);
    const commands=[
      {command:"start",description:"Open GemRadar AI command hub"},
      {command:"top10",description:"Ranked multi-chain research shortlist"},
      {command:"gems",description:"Strict verified gems shortlist"},
      {command:"new",description:"Latest SOL, BNB & ETH launches"},
      {command:"sol",description:"Solana ranked research shortlist"},
      {command:"bnb",description:"BNB Chain ranked research shortlist"},
      {command:"eth",description:"Ethereum ranked research shortlist"},
      {command:"check",description:"Security audit for a contract"},
      {command:"whales",description:"Top token accounts inspection"},
      {command:"watchlist",description:"Open saved contract watchlist"},
      {command:"research",description:"Research lab evaluation & model gate"},
      {command:"performance",description:"Outcome horizons & command latency"},
      {command:"status",description:"Scanner health & delivery status"},
      {command:"alerts",description:"Recent delivered alert history"},
      {command:"lang",description:"Switch between 7 languages (RTL Arabic)"},
      {command:"calc",description:"Hypothetical P/L calculator"},
      {command:"token",description:"Official $GRADAR status & overview"},
      {command:"price",description:"$GRADAR price (post-launch only)"},
      {command:"tokenomics",description:"$GRADAR supply & independence policy"},
      {command:"contract",description:"$GRADAR contract (post-launch only)"},
      {command:"website",description:"Official GemRadar AI website link"},
      {command:"socials",description:"Verified X, Bot, GitHub & support"},
      {command:"subscribe",description:"Opt in to official GemRadar AI news"},
      {command:"unsubscribe",description:"Stop official announcement messages"},
      {command:"news",description:"Latest official GemRadar AI updates"},
      {command:"admin",description:"Owner-only announcement panel"},
      {command:"broadcast",description:"Owner-only announcement draft & send"},
      {command:"help",description:"How to use & safety disclaimer"}
    ];
    try{
      await this.telegramApi("setMyCommands",{commands},5000);
      await this.telegramApi("setMyDescription",{description:"GemRadar AI — Discover. Research. Verify. Autonomous multi-chain token intelligence for Solana, BNB Chain & Ethereum with multi-provider security screening and transparent evidence scoring. Research only; never trading or financial advice."},5000);
    }catch{}
  }
  async isWebhookActive(){
    const cached=this.get("telegram_webhook_info"),now=Date.now();
    const healthyRecent=cached?.active===true&&!cached?.lastError&&!(cached?.pending>0)&&now-(cached.checkedAt??0)<600000;
    const unhealthyRecent=cached&&now-(cached.checkedAt??0)<120000;
    if(healthyRecent||unhealthyRecent)return Boolean(cached.active);
    try{
      const info=await this.telegramApi("getWebhookInfo",{},5000);
      const active=typeof info?.url==="string"&&info.url.startsWith("https://");
      const lastErrorAt=Number.isFinite(info?.last_error_date)&&info.last_error_date>0?new Date(info.last_error_date*1000).toISOString():null;
      const lastError=typeof info?.last_error_message==="string"&&info.last_error_message.trim()?info.last_error_message.trim().slice(0,120):null;
      this.put("telegram_webhook_info",{active,urlHost:active?new URL(info.url).hostname:null,pending:info?.pending_update_count??0,lastErrorAt,lastError,checkedAt:now});
      return active;
    }catch{return Boolean(cached?.active);}
  }
  enqueueAlert(id,kind,payloadObj){
    const now=new Date().toISOString();
    const dedupeKey=kind+":"+id;
    const traceId="tg_"+Math.random().toString(36).slice(2,10);
    this.sql.exec("INSERT OR IGNORE INTO alert_outbox(id,kind,dedupe_key,payload,status,attempts,next_retry_at,last_error,receipt_message_id,sent_at,created_at,trace_id) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)",id,kind,dedupeKey,JSON.stringify(payloadObj),"pending",0,now,null,null,null,now,traceId);
    return dedupeKey;
  }
  async flushAlertOutbox(){
    if(this.env?.PREVIEW_MODE||!this.telegramReady())return 0;
    const token=this.env?.TELEGRAM_BOT_TOKEN,chat=this.env?.TELEGRAM_CHAT_ID;
    if(!token||!/^\d+$/.test(chat??""))return 0;
    const nowIso=new Date().toISOString();
    const rows=[...this.sql.exec("SELECT id,kind,dedupe_key,payload,attempts FROM alert_outbox WHERE status IN ('pending','retry') AND (next_retry_at IS NULL OR next_retry_at<=?) ORDER BY created_at ASC LIMIT 4",nowIso)];
    let sent=0;
    for(const row of rows){
      if(!this.telegramReady())break;
      const body=JSON.parse(row.payload);
      try{
        const res=await this.telegramApi("sendMessage",{chat_id:chat,...body,link_preview_options:{is_disabled:true}},8000);
        const msgId=Number.isSafeInteger(res?.message_id)?res.message_id:null;
        this.sql.exec("UPDATE alert_outbox SET status='sent',attempts=attempts+1,receipt_message_id=?,sent_at=?,last_error=NULL WHERE dedupe_key=?",msgId,new Date().toISOString(),row.dedupe_key);
        this.sql.exec("UPDATE alerts SET state='sent' WHERE mint=? AND kind=?",row.id,row.kind);
        sent++;
      }catch(e){
        const attempts=row.attempts+1,nextDelay=e.retryAfter?e.retryAfter*1000:Math.min(900000,30000*2**(attempts-1));
        const status=attempts>=3?"failed":"retry";
        this.sql.exec("UPDATE alert_outbox SET status=?,attempts=?,next_retry_at=?,last_error=? WHERE dedupe_key=?",status,attempts,new Date(Date.now()+nextDelay).toISOString(),String(e?.message??"Send failed").slice(0,180),row.dedupe_key);
        if(status==="failed")this.sql.exec("UPDATE alerts SET state='rejected' WHERE mint=? AND kind=?",row.id,row.kind);
      }
    }
    return sent;
  }
  async sendAnnouncementOutbox(limit=15){
    if(this.env?.PREVIEW_MODE||!this.telegramReady())return {processed:0,sent:0,failed:0,skipped:0,retried:0,ambiguous:0};
    return processAnnouncementBatch(this.ctx.storage.sql,{
      limit,
      sendFn:async(targetChatId,formatted)=>{
        try{
          return await this.telegramApi("sendMessage",{chat_id:targetChatId,text:formatted.html,parse_mode:"HTML",reply_markup:formatted.keyboard,link_preview_options:{is_disabled:true}},8000);
        }catch(e){
          const wrapped=Error(e?.description??e?.message??"Telegram send failed");
          wrapped.error_code=e?.errorCode??e?.status??0;
          wrapped.description=e?.description??e?.message;
          if(e?.retryAfter)wrapped.parameters={retry_after:e.retryAfter};
          wrapped.ambiguous=e?.name==="TimeoutError"||e?.name==="AbortError"||/timeout|aborted|ECONNRESET|socket hang up/i.test(String(e?.message??""));
          throw wrapped;
        }
      },
    });
  }
  async verifyDelivery(rank,release=BUILD_RELEASE){
    if(this.env?.PREVIEW_MODE)return;
    // Fixed deployment smoke ID. Only the already configured private owner
    // destination can receive it. No public request or callback triggers this.
    const id="v9-private-delivery",kind="release-check";
    if(!/^[0-9a-f]{40}$/.test(release)||!allowed(this.settings(),null,"digest")||
       [...this.sql.exec("SELECT 1 FROM alerts WHERE mint=? AND kind=?",id,kind)].length)return;
    await this.sendReport(id,kind,["GemRadar AI · V9 delivery check",release.slice(0,8)+" · "+rank.at,
      "Strict Top 10 · "+rank.qualified+" eligible",
      ...Object.entries(rank.intelligence.coverage).map(([c,v])=>c+" · "+v.fresh+"/"+v.tracked+" fresh venue observations"),
      "Service test only. No trade or investment recommendation."].join("\n"));
  }
  async sendReport(id,kind,text,opts={}){
    if(this.env?.PREVIEW_MODE)return "disabled";
    const token=this.env.TELEGRAM_BOT_TOKEN,chat=this.env.TELEGRAM_CHAT_ID;
    if(!token||!/^\d+$/.test(chat??""))return;
    const cutoff=new Date(Date.now()-3600000).toISOString();
    if([...this.sql.exec("SELECT COUNT(*) AS n FROM alerts WHERE at>=?",cutoff)][0].n>=3)return;
    if(!this.sql.exec("INSERT OR IGNORE INTO alerts VALUES(?,?,?,?)",id,kind,new Date().toISOString(),"attempted").rowsWritten)return;
    const {html=false,replyMarkup=null}=opts??{};
    const body={text:html?text:plainReport(text),parse_mode:"HTML",...(replyMarkup?{reply_markup:replyMarkup}:{})};
    this.enqueueAlert(id,kind,body);
    if(!this.telegramReady())return "queued";
    let state="unknown";
    try{
      const reply=await this.telegramApi("sendMessage",{chat_id:chat,...body,link_preview_options:{is_disabled:true}},8000);
      const validPrivate=reply?.chat?.type==="private"&&String(reply.chat.id)===chat&&Number.isSafeInteger(reply.message_id);
      state=kind==="release-check"?(validPrivate?"sent":"unknown"):"sent";
      this.sql.exec("UPDATE alert_outbox SET status=?,attempts=attempts+1,receipt_message_id=?,sent_at=? WHERE dedupe_key=?",state==="sent"?"sent":"failed",reply?.message_id??null,new Date().toISOString(),kind+":"+id);
    }catch(e){
      if(e?.telegramState)state=e.telegramState;
      const nextDelay=e.retryAfter?e.retryAfter*1000:45000;
      this.sql.exec("UPDATE alert_outbox SET status='retry',attempts=attempts+1,next_retry_at=?,last_error=? WHERE dedupe_key=?",new Date(Date.now()+nextDelay).toISOString(),String(e?.message??"Send error").slice(0,180),kind+":"+id);
    }
    this.sql.exec("UPDATE alerts SET state=? WHERE mint=? AND kind=?",state,id,kind);
    return state;
  }
  async notify(e){
    if(this.env?.PREVIEW_MODE||!this.telegramReady()||!allowed(this.settings(),"solana","discovery")||!solAlertGate(e))return false;
    const token=this.env.TELEGRAM_BOT_TOKEN,chat=this.env.TELEGRAM_CHAT_ID;
    if(!token||!/^\d+$/.test(chat??""))return false;
    if([...this.sql.exec("SELECT 1 FROM alerts WHERE mint=? AND kind=?",e.mint,e.signal)].length)return false;
    const cutoff=new Date(Date.now()-3600000).toISOString();
    if([...this.sql.exec("SELECT COUNT(*) AS n FROM alerts WHERE at>=?",cutoff)][0].n>=3)return false;
    // Record before sending; outbox tracks retry/receipt without duplicate dispatch.
    this.sql.exec("INSERT INTO alerts VALUES(?,?,?,?)",e.mint,e.signal,new Date().toISOString(),"attempted");
    const lang=langOf(this.get("bot_language"));
    const body={text:plainReport(localAlert(e,lang)),parse_mode:"HTML",reply_markup:localKeyboard(tokenKeyboard(e),lang)};
    this.enqueueAlert(e.mint,e.signal,body);
    let state="unknown";
    try{
      const res=await this.telegramApi("sendMessage",{chat_id:chat,...body,link_preview_options:{is_disabled:true}},8000);
      state=Number.isSafeInteger(res?.message_id)?"sent":"unknown";
      this.sql.exec("UPDATE alert_outbox SET status='sent',attempts=attempts+1,receipt_message_id=?,sent_at=? WHERE dedupe_key=?",res?.message_id??null,new Date().toISOString(),e.signal+":"+e.mint);
    }catch(err){
      const nextDelay=err.retryAfter?err.retryAfter*1000:45000;
      this.sql.exec("UPDATE alert_outbox SET status='retry',attempts=attempts+1,next_retry_at=?,last_error=? WHERE dedupe_key=?",new Date(Date.now()+nextDelay).toISOString(),String(err?.message??"Send error").slice(0,180),e.signal+":"+e.mint);
    }
    this.sql.exec("UPDATE alerts SET state=? WHERE mint=? AND kind=?",state,e.mint,e.signal);
    return state==="sent";
  }
  async handleTelegramUpdate(u,{limited=false,mode="polling",receivedAt=Date.now()}={}){
    const chat=String(this.env?.TELEGRAM_CHAT_ID??"").trim();
    if(!this.env?.TELEGRAM_BOT_TOKEN||!/^\d+$/.test(chat))return {ok:false,reason:"unconfigured"};
    const q=u?.callback_query,msg=q?.message??u?.message,sender=q?.from??msg?.from,chatObj=msg?.chat;
    const isPrivate=chatObj?.type==="private";
    const senderId=String(sender?.id??"").trim(),chatId=String(chatObj?.id??"").trim();
    const ownerParsed=ownerUpdate(u,chat);
    const isOwner=Boolean(ownerParsed)&&isAuthorizedTelegramOwner(senderId,this.env);
    let m=ownerParsed;
    if(!m){
      if(!isPrivate||!/^\d{5,20}$/.test(chatId)||senderId!==chatId)return {ok:false,reason:"unauthorized"};
      if(q){
        if(typeof q.data!=="string"||new TextEncoder().encode(q.data).length>64)return {ok:false,reason:"unauthorized"};
        m={text:q.data,callbackId:q.id,messageId:msg.message_id,date:null};
      }else{
        m={text:msg?.text??"",date:msg?.date};
      }
    }
    const rawCmd=(m.text??"").trim().split(/\s+/)[0].split("@")[0].toLowerCase();
    const publicSafeCmds=new Set(["/start","/menu","/subscribe","/unsubscribe","/news","/help","/token","/price","/tokenomics","/contract","/website","/socials","/lang","/language"]);
    if(!isOwner&&!publicSafeCmds.has(rawCmd)){
      if(rawCmd==="/admin"||rawCmd==="/broadcast"){
        recordAudit(this.ctx.storage.sql,{actor:"tg:"+senderId,channel:"telegram",action:"unauthorized_admin_attempt",detail:rawCmd});
      }
      return {ok:false,reason:"unauthorized"};
    }
    if(!Number.isSafeInteger(u.update_id))return {ok:false,reason:"invalid-update-id"};
    const targetChat=isOwner?chat:chatId;
    const traceId="upd_"+u.update_id+"_"+Math.random().toString(36).slice(2,6);
    const startIso=new Date().toISOString(),messageDateMs=m.date?m.date*1000:null,recvMs=Number.isFinite(receivedAt)?receivedAt:(messageDateMs??Date.now());
    const inserted=this.sql.exec("INSERT OR IGNORE INTO telegram_updates(update_id,chat_id,kind,received_at,started_at,acked_at,sent_at,status,trace_id) VALUES(?,?,?,?,?,?,?,?,?)",u.update_id,targetChat,m.callbackId?"callback":"message",new Date(recvMs).toISOString(),startIso,null,null,"processing",traceId).rowsWritten;
    if(!inserted)return {ok:true,skipped:true,reason:"duplicate"};
    let language=langOf(this.get("bot_language"));
    // Track inbound user WITHOUT auto-subscribing (explicit opt-in required).
    try{upsertSubscriberTouch(this.ctx.storage.sql,sender??chatObj,{language,source:rawCmd==="/start"?"start":"inbound"});}catch{}
    let ackedAt=null;
    if(m.callbackId){
      try{await this.telegramApi("answerCallbackQuery",{callback_query_id:m.callbackId},mode==="webhook"?2000:4000);ackedAt=Date.now();}catch{}
      if(ackedAt)this.sql.exec("UPDATE telegram_updates SET acked_at=? WHERE update_id=?",new Date(ackedAt).toISOString(),u.update_id);
      const actionKey=targetChat+":"+m.messageId+":"+m.text.trim();
      const prevAt=this.chatActionAt.get(actionKey)??0;
      if(Date.now()-prevAt<1200){
        this.sql.exec("UPDATE telegram_updates SET status='coalesced' WHERE update_id=?",u.update_id);
        return {ok:true,skipped:true,reason:"coalesced"};
      }
      this.chatActionAt.set(actionKey,Date.now());
    }else if(!m.date||Date.now()-m.date*1000>15*60000){
      this.sql.exec("UPDATE telegram_updates SET status='expired' WHERE update_id=?",u.update_id);
      return {ok:true,skipped:true,reason:"expired"};
    }
    let input=m.text.trim();
    if(isOwner&&isContractAddr(input)){const pending=this.get("bot_input");input=(pending?.cmd==="/whales"?"/whales":"/check")+" "+input;this.put("bot_input",null);}
    let cmd=input.split(/\s+/)[0].split("@")[0].toLowerCase();
    let args=input.split(/\s+/).slice(1);
    if(cmd==="/history"){cmd="/top10";args=["history",...args];}
    const status=this.get("status")??{state:"not yet scanned"};
    const count=[...this.sql.exec("SELECT COUNT(*) AS n FROM events")][0].n;
    const t=k=>tr(language,k);let keyboard=homeKeyboard();let localized=false;
    const lookup=addr=>{
      if(isEvmAddr(addr)){const row=[...this.sql.exec("SELECT network,payload FROM evm_pools WHERE mint=? ORDER BY observed DESC LIMIT 1",addr.trim().toLowerCase())][0];return row?evmDisplay(this.withPublicSocial(JSON.parse(row.payload))):null;}
      const row=[...this.sql.exec("SELECT payload FROM events WHERE json_extract(payload,'$.mint')=? ORDER BY observed DESC LIMIT 1",addr)][0];return row?this.enrichDisplay(JSON.parse(row.payload)):null;
    };
    let reply,htmlReply=null;
    const getCachedRank=()=>{if(this.lastComputedRank&&Date.now()-Date.parse(this.lastComputedRank.at??"")<45000)return this.lastComputedRank;this.lastComputedRank=this.top10();return this.lastComputedRank;};
    if(limited&&["/whales","/refresh"].includes(cmd)){reply="GemRadar AI | Research pacing\nThis operation is temporarily deferred to preserve the daily infrastructure budget. Existing research reports and status remain available.";keyboard=homeKeyboard();}
    else if(cmd==="/subscribe"){
      setSubscriberConsent(this.ctx.storage.sql,targetChat,true,{language,source:"telegram-command"});
      reply="✅ Subscribed to official GemRadar AI announcements.\nYou will receive verified product updates only when confirmed by the owner. Send /unsubscribe anytime to opt out.";
      keyboard={inline_keyboard:[[{text:"📰 Official News",callback_data:"/news"},{text:"🔕 Unsubscribe",callback_data:"/unsubscribe"}],[{text:"🌐 Website",url:"https://gemradar-ai.vercel.app/"}]]};localized=true;
    }
    else if(cmd==="/unsubscribe"){
      setSubscriberConsent(this.ctx.storage.sql,targetChat,false,{language,source:"telegram-command"});
      reply="🔕 You have been unsubscribed from GemRadar AI announcements.\nYou can still read updates anytime with /news or opt back in with /subscribe.";
      keyboard={inline_keyboard:[[{text:"🔔 Subscribe Again",callback_data:"/subscribe"},{text:"📰 Official News",callback_data:"/news"}]]};localized=true;
    }
    else if(cmd==="/news"){
      const posts=listPublishedAnnouncements(this.ctx.storage.sql,5);
      if(!posts.length){reply="📰 GemRadar AI Official News\nNo official announcements have been published yet. Official updates appear here and on https://gemradar-ai.vercel.app/?view=news";}
      else{reply="📰 GemRadar AI Official News\n\n"+posts.map(p=>"• "+p.title+" ("+String(p.publishedAt).slice(0,10)+")\n"+p.body.slice(0,260)+(p.body.length>260?"…":"")+(p.xPostUrl?"\nX: "+p.xPostUrl:"")).join("\n\n");}
      const sub=getSubscriber(this.ctx.storage.sql,targetChat);
      keyboard={inline_keyboard:[[{text:sub?.subscribed?"🔕 Unsubscribe":"🔔 Subscribe to News",callback_data:sub?.subscribed?"/unsubscribe":"/subscribe"},{text:"🌐 Open News Page",url:"https://gemradar-ai.vercel.app/?view=news"}]]};localized=true;
    }
    else if(cmd==="/admin"){
      if(!isOwner)return {ok:false,reason:"unauthorized"};
      const st=subscriberStats(this.ctx.storage.sql);
      const ov=getAdminAnnouncementOverview(this.ctx.storage.sql);
      const latest=ov.announcements.slice(0,3).map(a=>"• "+a.id.slice(-8)+" ["+a.status+"] "+a.title+" (sent "+a.delivery.sent+"/queued "+a.delivery.queued+"/skip "+a.delivery.skipped+"/err "+a.delivery.failed+"/amb "+a.delivery.ambiguous+")").join("\n")||"No announcements yet.";
      reply="🔐 GemRadar AI Owner Admin Panel\n\nSubscribers (explicit opt-in only):\n• Total tracked: "+st.total+"\n• Subscribed (reachable): "+st.reachableSubscribed+"\n• Awaiting consent: "+st.awaitingConsent+"\n• Opted out: "+st.optedOut+" | Blocked: "+st.blocked+"\n\nRecent announcements:\n"+latest+"\n\nCommands:\n/broadcast Title | Body | Optional https://x.com/GemRadar_AI/status/...\n/broadcast migrate (recover historical IDs with subscribed=0)\n\nNote: Telegram API cannot list users missing from local history.";
      keyboard={inline_keyboard:[[{text:"Recover Historical IDs",callback_data:"/broadcast migrate"}],[{text:"📰 Official News",callback_data:"/news"},{text:"🏠 Home",callback_data:"/start"}]]};localized=true;
    }
    else if(cmd==="/broadcast"){
      if(!isOwner)return {ok:false,reason:"unauthorized"};
      const rawBody=input.replace(/^\/broadcast(?:@\w+)?\s*/i,"").trim();
      const subCmd=rawBody.split(/\s+/)[0]?.toLowerCase()??"";
      const subArg=rawBody.split(/\s+/)[1]??"";
      if(!rawBody||subCmd==="help"){
        reply="📢 Owner Broadcast Composer\nSend:\n/broadcast Title | Message body | https://x.com/GemRadar_AI/status/...\n\nNothing is ever sent until you preview, optionally test-send to yourself, and tap Confirm & Publish.";
        keyboard={inline_keyboard:[[{text:"🔐 Admin Overview",callback_data:"/admin"}]]};localized=true;
      }else if(subCmd==="migrate"){
        const mig=migrateHistoricalSubscribers(this.ctx.storage.sql,{ownerChatId:chat,actor:"owner",channel:"telegram"});
        reply="🗂 Historical Subscriber Recovery\nRecovered: "+mig.migrated+" new IDs (all set to subscribed=0; consent required)\nAlready tracked: "+mig.alreadyTracked+"\n\n"+mig.note;
        keyboard={inline_keyboard:[[{text:"🔐 Admin Overview",callback_data:"/admin"}]]};localized=true;
      }else if(subCmd==="test"&&subArg){
        const row=[...this.ctx.storage.sql.exec("SELECT * FROM announcements WHERE id=?",subArg)][0];
        if(!row){reply="Draft not found: "+subArg;keyboard={inline_keyboard:[[{text:"🔐 Admin",callback_data:"/admin"}]]};localized=true;}
        else{
          const ann=mapAnnouncementRow(row),formatted=formatTelegramAnnouncementMessage(ann,{isTest:true});
          await this.telegramApi("sendMessage",{chat_id:chat,text:formatted.html,parse_mode:"HTML",reply_markup:formatted.keyboard,link_preview_options:{is_disabled:true}},6000);
          this.ctx.storage.sql.exec("UPDATE announcements SET test_sent_at=?,updated_at=? WHERE id=?",new Date().toISOString(),new Date().toISOString(),subArg);
          recordAudit(this.ctx.storage.sql,{actor:"owner",channel:"telegram",action:"announcement_test_sent",targetId:subArg,detail:"Owner-only preview"});
          reply="✅ Owner test preview sent to your private chat only (0 subscribers contacted). Ready to confirm or cancel.";
          keyboard={inline_keyboard:[[{text:"✅ Confirm & Publish",callback_data:"/broadcast confirm "+subArg}],[{text:"❌ Cancel Draft",callback_data:"/broadcast cancel "+subArg}]]};localized=true;
        }
      }else if(subCmd==="confirm"&&subArg){
        const res=confirmAndQueueAnnouncement(this.ctx.storage.sql,subArg,{actor:"owner",channel:"telegram"});
        if(!res.ok){reply="Cannot confirm: "+res.error;keyboard={inline_keyboard:[[{text:"🔐 Admin",callback_data:"/admin"}]]};localized=true;}
        else{
          const flushed=this.telegramReady()?await this.sendAnnouncementOutbox(15):null;
          reply="📢 Announcement published to Website News and queued for subscribed bot users.\nTargets: "+res.announcement.delivery.totalTargets+" | Queued: "+res.announcement.delivery.queued+(flushed?"\nFirst batch sent: "+flushed.sent+", retried: "+flushed.retried+", skipped: "+flushed.skipped:"");
          keyboard={inline_keyboard:[[{text:"🔐 Admin Overview",callback_data:"/admin"},{text:"📰 View News",callback_data:"/news"}]]};localized=true;
        }
      }else if(subCmd==="cancel"&&subArg){
        const res=cancelAnnouncement(this.ctx.storage.sql,subArg,{actor:"owner",channel:"telegram"});
        reply=res.ok?"❌ Announcement cancelled ("+subArg+").":"Cancel failed: "+res.error;
        keyboard={inline_keyboard:[[{text:"🔐 Admin Overview",callback_data:"/admin"}]]};localized=true;
      }else{
        const parts=rawBody.split("|").map(s=>s.trim());
        const draftRes=createAnnouncementDraft(this.ctx.storage.sql,{title:parts[0]??"",body:parts[1]??"",xPostUrl:parts[2]??""},{actor:"owner",channel:"telegram"});
        if(!draftRes.ok){reply="Draft rejected: "+draftRes.error;keyboard={inline_keyboard:[[{text:"🔐 Admin",callback_data:"/admin"}]]};localized=true;}
        else{
          const ann=draftRes.announcement,st=subscriberStats(this.ctx.storage.sql);
          htmlReply=formatTelegramAnnouncementMessage(ann,{isTest:true}).html+"\n\n<b>Recipients if confirmed:</b> "+st.reachableSubscribed+" opted-in subscribers (+ Website News)";
          keyboard={inline_keyboard:[[{text:"🧪 Test Send (Owner)",callback_data:"/broadcast test "+ann.id}],[{text:"✅ Confirm & Publish",callback_data:"/broadcast confirm "+ann.id}],[{text:"❌ Cancel",callback_data:"/broadcast cancel "+ann.id}]]};localized=true;
        }
      }
    }
    else if(cmd==="/lang"||cmd==="/language"){if(languages.includes(args[0])){language=args[0];if(isOwner)this.put("bot_language",language);reply="🌐 "+t("saved")+" · "+t("self");keyboard=isOwner?homeKeyboard():{inline_keyboard:[[{text:"📰 Official News",callback_data:"/news"}]]};}else{reply="🌐 Choose language / भाषा चुनें / Selecciona idioma / اختر اللغة / Dil seçin / Pilih bahasa";keyboard=languageKeyboard();}localized=true;}
    else if(cmd==="/help"){const topic=localTopic(language,args[0]);reply="📘 GemRadar AI\n"+topic.title+"\n\n"+topic.body+"\n\nOfficial: https://gemradar-ai.vercel.app/ · X: https://x.com/GemRadar_AI · News: /news /subscribe /unsubscribe · Token: /token /price /tokenomics /contract /website /socials";keyboard=isOwner?helpKeyboard():{inline_keyboard:[[{text:"🔔 Subscribe",callback_data:"/subscribe"},{text:"📰 News",callback_data:"/news"}],[{text:"🌐 Website",url:"https://gemradar-ai.vercel.app/"}]]};localized=true;}
    else if(["/token","/price","/tokenomics","/contract","/website","/socials"].includes(cmd)){
      const snap=await fetchGradarTokenSnapshot(this.env,{cache:this.gradarCache,onCacheUpdate:c=>{this.gradarCache=c;}});
      const formatted=formatTelegramTokenCommand(cmd,snap);
      reply=formatted.text;keyboard=formatted.keyboard;localized=true;
    }
    else if(cmd==="/calc"){const values=args.map(Number);const r=values.length>=3&&values.length<=5?calculatePlan(...values):null;reply=localCalc(language,r);keyboard=helpKeyboard();localized=true;}
    else if(cmd==="/menu"&&args[0]){
      const sec=["discovery","research","watchlist","alerts","settings"].includes(args[0])?args[0]:"discovery";
      reply="💎 GemRadar AI · "+t(sec+"Menu")+"\n"+t("intro");keyboard=sectionKeyboard(sec);localized=true;
    }
    else if(cmd==="/start"||cmd==="/menu"){
      const sub=getSubscriber(this.ctx.storage.sql,targetChat);
      const subBtn=sub?.subscribed?{text:"🔕 Unsubscribe Updates",callback_data:"/unsubscribe"}:{text:"🔔 Subscribe to Official Updates",callback_data:"/subscribe"};
      if(!isOwner){
        reply="💎 GemRadar AI — Discover. Research. Verify.\nOfficial announcements & $GRADAR info.\nSubscription status: "+(sub?.subscribed?"Subscribed":"Not subscribed (opt-in only)")+"\n\nUse /news for latest updates, /token for $GRADAR info, or /subscribe to opt in to official announcements.";
        keyboard={inline_keyboard:[[subBtn],[{text:"📰 Official News",callback_data:"/news"},{text:"🪙 $GRADAR",callback_data:"/token"}],[{text:"🌐 Website",url:"https://gemradar-ai.vercel.app/"},{text:"𝕏 Official X",url:"https://x.com/GemRadar_AI"}]]};localized=true;
      }else{
        const settings=this.settings();const quote=this.get("sol_quote");const fresh=quote&&Date.now()-Date.parse(quote.checkedAt)<300000;
        reply="💎 GemRadar AI\n"+t("scanner")+": "+localState(language,status.state)+" | "+t("stored")+": "+count+"\n"+t("sol")+": "+(fresh?"$"+quote.usd.toFixed(2):t("unavailable"))+"\n"+t("mode")+": "+localMode(language,settings.alertMode)+"\n\n"+t("intro");
        keyboard={inline_keyboard:[...homeKeyboard().inline_keyboard,[subBtn,{text:"🔐 Owner Admin",callback_data:"/admin"}]]};localized=true;
      }
    }
    else if(cmd==="/watch"||cmd==="/unwatch"||cmd==="/watchlist"){
      let watch=this.get("watchlist")??[];
      const rawArg=args[0],normArg=isEvmAddr(rawArg)?rawArg.trim().toLowerCase():rawArg;
      if(cmd!=="/watchlist"&&isContractAddr(rawArg)){watch=cmd==="/watch"?[...new Set([normArg,...watch])].slice(0,25):watch.filter(x=>x!==normArg);this.put("watchlist",watch);}
      const chosen=watch.slice(0,5).map(mint=>lookup(mint)??{mint,network:isEvmAddr(mint)?"ethereum":"solana",name:"Waiting for observations"});
      htmlReply=tokenListReport(t("watchlist")+" ("+watch.length+"/25)",chosen,{network:"all",lastScan:status.finished??status.started,empty:t("noWatch"),note:t("sampled")});
      keyboard={inline_keyboard:[...chosen.filter(e=>isContractAddr(e.mint)).map(e=>[{text:"View "+String(e.name||e.symbol||e.mint.slice(0,10)).slice(0,35),callback_data:isEvmAddr(e.mint)?("/evm "+(e.network==="bsc"?"b":"e")+" "+e.mint):("/detail "+e.mint)}]),[{text:"📱 Mini App",web_app:{url:"https://gemradar-ai.vercel.app/?view=top10"}},{text:"Website",url:"https://gemradar-ai.vercel.app"}],[{text:"🏠 Home",callback_data:"/start"}]]};
    }
    else if((cmd==="/detail"||cmd==="/refresh")&&isMint(args[0])){
      const e=lookup(args[0])??{mint:args[0]};if(cmd==="/refresh"){const row=[...this.sql.exec("SELECT mint FROM research_queue WHERE mint=?",args[0])][0];if(row){this.sql.exec("UPDATE research_queue SET next=? WHERE mint=?",new Date(0).toISOString(),args[0]);reply=t("refreshQueued")+"\n\n"+localBrief(e,language);localized=true;}else {reply=t("empty")+"\n\n"+localBrief(e,language);localized=true;}}else {reply=localBrief(e,language);localized=true;}keyboard=tokenKeyboard(e);
    }
    else if(cmd==="/rank"||cmd==="/rankhi"){
      const chain={s:"solana",b:"bsc",e:"ethereum"}[args[0]],mint=args[1],rank=getCachedRank(),reportLang=cmd==="/rankhi"?"hi":"en";
      const rows=[...(rank.overall??[]),...(rank.live??[]),...Object.values(rank.chains??{}).flat(),...Object.values(rank.liveByChain??{}).flat(),...Object.values(rank.pendingByChain??{}).flat(),...Object.values(rank.refreshByChain??{}).flat(),...(rank.allCandidates??[])];
      const e=rows.find(x=>x.network===chain&&x.mint===mint);
      if(!e){reply="Research observation expired or not in current shortlist. Reopen Top 10 for fresh evidence.";keyboard=rankingKeyboard();}
      else{htmlReply=rankDetailReport(e,reportLang);keyboard=rankingDetailKeyboard(e,reportLang);}
    }
    else if(cmd==="/performance"){
      const rank=getCachedRank();
      htmlReply=performanceReport({alphaOutcomes:this.alphaOutcomeSummary(),rank,telegramLatency:this.telegramLatencyStats(),infra:this.infra.status()});
      keyboard=sectionKeyboard("research");
    }
    else if(["/best","/sol","/bnb","/eth","/gems","/momentum","/health"].includes(cmd)){
      const rank=getCachedRank(),view=({"/sol":"solana","/bnb":"bsc","/eth":"ethereum"})[cmd]??"all";
      const modeView=cmd==="/gems"?"gems":cmd==="/momentum"?"momentum":"live";
      const rows=rank.views[view][modeView].slice(0,cmd==="/best"?1:10);
      const health={solana:status,bsc:this.get("evm_status_bsc"),ethereum:this.get("evm_status_ethereum")};
      if(cmd==="/health"){
        const lat=this.telegramLatencyStats(),idSt=rank.registry?.identityResolution;
        reply="Research health · "+this.infra.status().mode+"\n"+Object.entries(health).map(([c,h])=>c+" · "+(h?.reason??h?.state??"unknown")+" · "+(h?.finished??h?.at??"unknown")).join("\n")+(idSt?"\nIdentities resolved: "+idSt.resolved+"/"+idSt.total+" ("+idSt.pct+"% · "+idSt.pending+" queued)":"")+(lat.count?"\nTelegram ("+lat.mode+"): p50 "+lat.p50Ms+"ms · p95 "+lat.p95Ms+"ms · p99 "+lat.p99Ms+"ms":"");
      }else htmlReply=rankingReport(rank,{view,mode:modeView,rows,health,infra:this.infra.status()});
      keyboard=rankingKeyboard(view,"live",rows);
    }
    else if(cmd==="/alpha"||cmd==="/top10"){
      const v=args[0]??"all";
      if(v==="history"&&cmd==="/alpha"){const rank=getCachedRank();reply="GemRadar AI | Competitive decision history\n"+(rank.decisions.slice(0,6).map(d=>d.code+" · "+d.key+"\nRank "+(d.oldRank??"—")+" → "+(d.newRank??"—")+" | "+(d.oldComposite??"—")+" → "+(d.newComposite??"—")+"\n"+d.reason+" · "+ist(d.at)).join("\n\n")||"No decisions recorded");keyboard=rankingKeyboard();}else if(v==="history"){const h=this.get(args[1]==="verified"?"top10_history":"top10_live_history")??[];reply="GemRadar AI | "+(args[1]==="verified"?"Verified":"Live research")+" ranking history\n"+(h.length?h.slice(0,5).map(x=>ist(x.at)+"\nEntered: "+(x.entered.map(e=>e.name).join(", ")||"none")+"\nRemoved: "+(x.removed.map(e=>e.name).join(", ")||"none")).join("\n\n"):"No qualifying ranking changes recorded.");keyboard=rankingKeyboard();}
      else{const view=["solana","bsc","ethereum"].includes(v)?v:"all",rank=getCachedRank(),modeView=["live","verified","pending","refresh"].includes(args[1])?args[1]:"live",rows=modeView==="refresh"?(view==="all"?rank.refresh:rank.refreshByChain[view]):modeView==="pending"?(view==="all"?rank.pending:rank.pendingByChain[view]):modeView==="verified"?(view==="all"?rank.overall:rank.chains[view]):rank.views[view].live;htmlReply=rankingReport(rank,{view,mode:modeView,rows,health:{solana:status,bsc:this.get("evm_status_bsc"),ethereum:this.get("evm_status_ethereum")},infra:this.infra.status()});keyboard=rankingKeyboard(view,modeView,rows);}
    }
    else if(cmd==="/networks"){reply="GemRadar AI | Networks\nSolana: existing launch and curve research. BNB Chain / Ethereum: sampled new DEX pools, security simulation where available. EVM alerts are disabled until complete chain-specific risk gates are verified.";keyboard={inline_keyboard:[[{text:"Solana",callback_data:"/scan"}],[{text:"BNB Chain",callback_data:"/bnb"},{text:"Ethereum",callback_data:"/eth"}],[{text:"🏠 Home",callback_data:"/start"}]]};}
    else if(cmd==="/bsc"||cmd==="/eth"){const chain=cmd==="/bsc"?"bsc":"ethereum",allRows=[...this.sql.exec("SELECT payload FROM evm_pools WHERE network=? ORDER BY observed DESC LIMIT 12",chain)].map(x=>evmDisplay(this.withPublicSocial(JSON.parse(x.payload)))),rows=allRows.filter(e=>hasResolvedIdentity(e)&&!isPoolMintMismatch(e)).slice(0,5),unresolvedCount=allRows.filter(e=>!hasResolvedIdentity(e)||isPoolMintMismatch(e)).length;const st=this.get("evm_status_"+chain);htmlReply=tokenListReport("New DEX pools",rows,{network:chain,lastScan:st?.at,empty:unresolvedCount?"All recent pools are in the identity diagnostic queue ("+unresolvedCount+" pending metadata).":"No named pools recorded yet.",note:"Pool age is not token age. Identity-resolved observations only"+(unresolvedCount?" · "+unresolvedCount+" unnamed/pool items in diagnostic queue":"")+". Feed: "+(st?.state??"pending")+(st?.reason?" ("+st.reason+")":"")});keyboard={inline_keyboard:[...rows.map(e=>[{text:"View "+String(e.name||e.symbol||e.mint.slice(0,10)).slice(0,35),callback_data:"/evm "+(chain==="bsc"?"b":"e")+" "+e.mint}]),[{text:"Networks",callback_data:"/networks"},{text:"🏠 Home",callback_data:"/start"}]]};}
    else if(cmd==="/evm"&&["b","e"].includes(args[0])&&/^0x[0-9a-fA-F]{40}$/.test(args[1]??"")){const chain=args[0]==="b"?"bsc":"ethereum",row=[...this.sql.exec("SELECT payload FROM evm_pools WHERE network=? AND mint=?",chain,args[1].toLowerCase())][0];if(row){const e=evmDisplay(this.withPublicSocial(JSON.parse(row.payload)));reply=evmBrief(e);keyboard=evmKeyboard(e);}else reply="No stored pool for this chain and contract.";}
    else if(cmd==="/testalert"){reply="🔔 GemRadar AI\n"+t("testOnly");localized=true;}
    else if(cmd==="/status"){const lat=this.telegramLatencyStats();reply="GemRadar AI | "+t("status")+"\n"+t("scanner")+": "+localState(language,status.state)+"\n"+t("lastScan")+": "+ist(status.finished??status.started)+"\n"+t("stored")+": "+count+"\n"+t("sampled")+"\n"+t("mode")+": "+localMode(language,this.settings().alertMode)+"\n"+t("latency")+": "+(lat.p50Ms!=null?Math.round(lat.p50Ms/100)/10+"s (p95 "+lat.p95Ms+"ms)":(this.get("telegram_status")?.lastReplyDelaySeconds??t("unknown"))+" s");localized=true;}
    else if(cmd==="/scan"||cmd==="/new"||cmd==="/gems"||cmd==="/trending"||cmd==="/migration"){
      if(cmd==="/new"){
        const solRows=[...this.sql.exec("SELECT payload FROM events ORDER BY observed DESC LIMIT 20")].map(r=>this.enrichDisplay(JSON.parse(r.payload)));
        const evmRows=[...this.sql.exec("SELECT payload FROM evm_pools ORDER BY observed DESC LIMIT 20")].map(r=>evmDisplay(this.withPublicSocial(JSON.parse(r.payload))));
        const combined=[...solRows,...evmRows].sort((a,b)=>Date.parse(b.observedAt??b.poolCreatedAt??"")-Date.parse(a.observedAt??a.poolCreatedAt??""));
        const resolvedOnly=combined.filter(e=>hasResolvedIdentity(e)&&!isPoolMintMismatch(e));
        const diagHidden=combined.length-resolvedOnly.length;
        const chosen=resolvedOnly.slice(0,6);
        htmlReply=tokenListReport(t("scan"),chosen,{network:"all",lastScan:status.finished??status.started,empty:diagHidden?(t("empty")+" ("+diagHidden+" unresolved tokens queued in diagnostics)"):t("empty"),note:t("sampled")+(diagHidden?" · "+diagHidden+" unresolved identities filtered":"")});
        keyboard={inline_keyboard:[...chosen.filter(e=>isContractAddr(e.mint)).slice(0,5).map(e=>[{text:"View "+String(e.name||e.symbol||e.mint.slice(0,10)).slice(0,35),callback_data:isEvmAddr(e.mint)?("/evm "+(e.network==="bsc"?"b":"e")+" "+e.mint):("/detail "+e.mint)}]),[{text:"📱 Mini App",web_app:{url:"https://gemradar-ai.vercel.app/?view=live"}},{text:"Website",url:"https://gemradar-ai.vercel.app"}],[{text:"🏠 Home",callback_data:"/start"}]]};
      }else{
        const rows=[...this.sql.exec("SELECT payload FROM events ORDER BY observed DESC LIMIT 30")].map(r=>JSON.parse(r.payload));
        const chosen=(cmd==="/migration"?rows.filter(e=>e.kind==="migration").slice(0,5):selectCommand(rows,cmd)).map(e=>this.enrichDisplay(e));keyboard=listKeyboard(chosen);
        htmlReply=tokenListReport(t(cmd==="/gems"?"gems":cmd==="/trending"?"highMomentum":cmd==="/migration"?"migration":"scan"),chosen,{lastScan:status.finished??status.started,empty:t(cmd==="/gems"?"noGems":"empty"),note:t("sampled")});
      }
    }else if(cmd==="/alerts"){
      const rows=[...this.sql.exec("SELECT mint,kind,state FROM alerts ORDER BY at DESC LIMIT 5")];
      reply=t("alerts")+":\n"+(rows.length?rows.map(e=>e.mint+" | "+e.kind+" | "+e.state).join("\n"):t("empty"));localized=true;
    }else if(cmd==="/utility"){
      const rows=[...this.sql.exec("SELECT payload FROM events ORDER BY observed DESC LIMIT 100")].map(r=>JSON.parse(r.payload)).filter(e=>e.socialEvidence?.x&&e.socialEvidence?.telegram&&e.socialEvidence?.website).slice(0,5);
      reply="Utility watch | Claimed social links only; no independently verified product/team.\n"+(rows.length?rows.map(e=>(e.name||e.mint)+" | "+e.mint+"\n"+e.socialEvidence.x+"\n"+e.socialEvidence.telegram+"\n"+e.socialEvidence.website).join("\n"):"No matching social claims in stored observations.");
    }else if(cmd==="/check"||cmd==="/whales"){
      const mint=args[0];
      if(!isContractAddr(mint)){this.put("bot_input",{cmd,at:Date.now()});reply="Paste a Solana or EVM (Ethereum/BSC) token contract address. I will show "+(cmd==="/whales"?"largest token accounts":"security evidence")+"."; }
      else if(isEvmAddr(mint)){
        const normMint=mint.trim().toLowerCase();
        const storedRow=[...this.sql.exec("SELECT network,payload FROM evm_pools WHERE mint=? ORDER BY observed DESC LIMIT 1",normMint)][0];
        const chain=storedRow?.network??(["bsc","ethereum"].includes(args[1])?args[1]:"ethereum");
        let e=storedRow?evmDisplay(this.withPublicSocial(JSON.parse(storedRow.payload))):{network:chain,mint:normMint,market:{},sellability:{state:"unknown"},links:evmLinks(chain,normMint)};
        if(cmd==="/check"&&!limited&&!this.env?.PREVIEW_MODE){
          try{
            const [gp,idRes]=await Promise.race([
              Promise.all([
                this.auditGoPlus(chain,normMint),
                !hasResolvedIdentity(e)?this.resolveIdentity(chain,normMint,e,{allowRemote:true}).catch(()=>null):Promise.resolve(null)
              ]),
              new Promise(res=>setTimeout(()=>res([null,null]),mode==="webhook"?1200:2400))
            ]);
            if(idRes){if(!e.name&&idRes.name)e.name=idRes.name;if(!e.symbol&&idRes.symbol)e.symbol=idRes.symbol;if(idRes.isPoolContract)e.isPoolContract=true;}
            if(gp){e={...e,sellability:retainAdverseSell(e.sellability,gp.sellability),evmContractAudit:gp.evmContractAudit??e.evmContractAudit,thirdPartyRisk:gp.thirdPartyRisk??e.thirdPartyRisk};}
          }catch{}
        }
        reply=evmBrief(e);keyboard=evmKeyboard(e);
      }else{
        const row=[...this.sql.exec("SELECT payload FROM events WHERE json_extract(payload,'$.mint')=? ORDER BY observed DESC LIMIT 1",mint)][0];
        const e=row?JSON.parse(row.payload):{mint,observedAt:"not in sampled feed"};
        const freshCheck=e.checkedAt&&Date.now()-Date.parse(e.checkedAt)<60000&&e.authorities;
        if(!limited&&(!freshCheck||cmd==="/whales")){
          try{
            const live=await Promise.race([Promise.all([this.read("getAccountInfo",[mint,{encoding:"jsonParsed",commitment:"confirmed"}]),this.read("getTokenLargestAccounts",[mint]),this.read("getTokenSupply",[mint])]),new Promise((_,rej)=>setTimeout(()=>rej(Error("Fast command budget exceeded")),mode==="webhook"?1300:2200))]);
            const [account,largest,supply]=live;
            e.authorities=mintEvidence(account);e.top10TokenAccountsPct=accountConcentration(largest,supply);e.largestAccounts=largest?.value?.slice(0,5);
          }catch{e.liveCheckError=true;}
        }
        reply=cmd==="/whales"?"Largest token accounts (not beneficial owners or smart-money profitability)\n"+(e.largestAccounts?.map(x=>x.address+" | raw units: "+x.amount).join("\n")||"Unknown")+"\nMint: "+mint:summary(e);
        if(e.liveCheckError)reply+="\nLive RPC check timed out or unavailable; showing cached research snapshot.";keyboard=tokenKeyboard(e);
      }
    }else if(cmd==="/research"){
      const r=this.get("lab_evaluation");htmlReply=researchReport(r);keyboard=sectionKeyboard("research");
    }else if(cmd==="/settings"){
      const settings=preferences(this.settings(),args);const action=args[0];keyboard=settingsKeyboard();
      if(action==="pause")settings.paused=true;
      else if(action==="resume")settings.paused=false;
      else if(action==="alerts_off")settings.alerts=false;
      else if(action==="alerts_on")settings.alerts=true;
      else if(action==="verified_only"){settings.alertMode="verified-only";settings.policyRevision=2;}
      else if(action==="preliminary_opt_in"){settings.alertMode="qualified-research";settings.policyRevision=2;}
      this.put("settings",settings);
      reply=t("scanner")+": "+t(settings.paused?"paused":"enabled")+"\n"+t("automatic")+": "+t(settings.alerts?"enabled":"disabled")+"\n"+t("mode")+": "+localMode(language,settings.alertMode)+"\n"+(settings.chains??["solana","bsc","ethereum"]).join(", ")+" · "+(settings.types??["all types"]).join(", ")+"\nUTC quiet "+(settings.quiet?.join("–")??"off")+" · digest "+(settings.digest?"on":"off")+"\n/settings chains solana bsc ethereum\n/settings types risk entry removal movement discovery\n/settings quiet 22 7 | quiet off\n/settings digest on | off";localized=true;
    }else{
      this.sql.exec("UPDATE telegram_updates SET status='ignored' WHERE update_id=?",u.update_id);
      return {ok:true,skipped:true,reason:"unknown-command"};
    }
    const payload={chat_id:targetChat,text:htmlReply?((!localized&&language!=="en"?plainReport(t("englishFallback"))+"\n\n":"")+htmlReply):plainReport((!localized&&language!=="en"?t("englishFallback")+"\n\n":"")+(reply??"No report available.")),parse_mode:"HTML",reply_markup:localKeyboard(keyboard,language),link_preview_options:{is_disabled:true}};
    let sentAt=null;
    if(m.callbackId&&m.messageId&&cmd!=="/testalert"){
      try{await this.telegramApi("editMessageText",{...payload,message_id:m.messageId},6000);sentAt=Date.now();}
      catch(e){
        if(/message is not modified/i.test(e?.description??""))sentAt=Date.now();
        else{await this.telegramApi("sendMessage",payload,6000);sentAt=Date.now();}
      }
    }else{
      await this.telegramApi("sendMessage",payload,6000);
      sentAt=Date.now();
    }
    this.sql.exec("UPDATE telegram_updates SET sent_at=?,status='sent' WHERE update_id=?",new Date(sentAt).toISOString(),u.update_id);
    this.recordTelegramLatency({receivedAt:recvMs,startedAt:Date.parse(startIso),ackedAt,sentAt,messageDateMs,mode});
    if(mode!=="webhook")this.put("telegram_offset",Math.max(this.get("telegram_offset")??0,u.update_id+1));
    return {ok:true,replied:true,delaySeconds:Math.max(0,Math.round((sentAt-recvMs)/1000)),preWebhookSeconds:Number.isFinite(messageDateMs)?Math.max(0,Math.round((recvMs-messageDateMs)/1000)):null,traceId};
  }
  async drainTelegramInbox(limit=6){
    if(this.env?.PREVIEW_MODE||this.inboxDraining||!this.telegramReady())return {processed:0,failed:0};
    this.inboxDraining=true;
    let processed=0,failed=0;
    try{
      const rows=[...this.ctx.storage.sql.exec("SELECT update_id,payload,received_at,tries,trace_id FROM tg_inbox WHERE status IN ('queued','retry') AND tries<3 ORDER BY received_at ASC LIMIT ?",Math.max(1,Math.min(20,Number(limit)||6)))];
      for(const row of rows){
        if(!this.infra.canCommand())break;
        const startIso=new Date().toISOString();
        this.infra.recordRawWrite(this.ctx.storage.sql.exec("UPDATE tg_inbox SET status='processing',started_at=?,tries=tries+1 WHERE update_id=?",startIso,row.update_id));
        try{
          const update=JSON.parse(row.payload);
          const recvMs=Date.parse(row.received_at)||Date.now();
          await this.infra.runCommandScope(128,async()=>{
            const res=await this.handleTelegramUpdate(update,{limited:!this.infra.canResearch(),mode:"webhook",receivedAt:recvMs});
            const doneIso=new Date().toISOString();
            this.infra.recordRawWrite(this.ctx.storage.sql.exec("UPDATE tg_inbox SET status='done',sent_at=?,error=NULL WHERE update_id=?",doneIso,row.update_id));
            const prevTgSt=this.get("telegram_status");
            if(res?.replied&&(!prevTgSt||prevTgSt.state!=="ok"||prevTgSt.mode!=="webhook"||Date.now()-Date.parse(prevTgSt.finished??"")>=300000)){
              this.put("telegram_status",{started:new Date(recvMs).toISOString(),finished:doneIso,state:"ok",mode:"webhook",replies:(prevTgSt?.replies??0)+1,lastReplyAt:doneIso,lastReplyDelaySeconds:res.delaySeconds??0,latency:this.telegramLatencyStats()});
            }
          });
          processed++;
        }catch(e){
          const nextStatus=(row.tries??0)+1>=3?"failed":"retry";
          this.infra.recordRawWrite(this.ctx.storage.sql.exec("UPDATE tg_inbox SET status=?,error=? WHERE update_id=?",nextStatus,errorCode(e).slice(0,120),row.update_id));
          failed++;
        }
      }
      return {processed,failed};
    }finally{this.inboxDraining=false;}
  }
  tgInboxStats(){
    const now=Date.now();
    if(this.inboxMetrics&&now-this.inboxMetrics.at<15000)return this.inboxMetrics.value;
    const counts={queued:0,processing:0,done:0,failed:0,shadow:0};
    try{
      for(const r of this.sql.exec("SELECT status,COUNT(*) AS n FROM tg_inbox GROUP BY status")){
        if(Object.hasOwn(counts,r.status))counts[r.status]=Number(r.n)||0;
      }
      const samples=[...this.sql.exec("SELECT received_at,acked_at FROM tg_inbox WHERE acked_at IS NOT NULL ORDER BY received_at DESC LIMIT 60")].map(r=>{const a=Date.parse(r.acked_at)-Date.parse(r.received_at);return Number.isFinite(a)&&a>=0?a:null;}).filter(x=>x!==null).sort((a,b)=>a-b);
      const pct=p=>samples.length?samples[Math.min(samples.length-1,Math.floor((samples.length-1)*p))]:null;
      const value={mode:String(this.env?.TG_ACK_FIRST??"off").toLowerCase(),counts,sampleCount:samples.length,p50AckMs:pct(0.5),p95AckMs:pct(0.95)};
      this.inboxMetrics={at:now,value};
      return value;
    }catch{return {mode:String(this.env?.TG_ACK_FIRST??"off").toLowerCase(),counts,sampleCount:0,p50AckMs:null,p95AckMs:null};}
  }
  async pollCommands(limited=false){
    if(this.env?.PREVIEW_MODE||this.polling||!this.telegramReady())return;
    const token=this.env.TELEGRAM_BOT_TOKEN,chat=this.env.TELEGRAM_CHAT_ID;
    if(!token||!/^\d+$/.test(chat??""))return;
    this.polling=true;
    const started=new Date().toISOString();
    let replies=0,maxReplyDelaySeconds=null;
    try{
      await this.ensureTelegramBotProfile();
      await this.flushAlertOutbox();
      await this.sendAnnouncementOutbox(40);
      const cachedWh=this.get("telegram_webhook_info");
      const whConfirmedRecent=cachedWh?.active===true&&!cachedWh?.lastError&&!(cachedWh?.pending>0)&&Date.now()-(cachedWh.checkedAt??0)<600000;
      if(whConfirmedRecent||await this.isWebhookActive()){
        if(!whConfirmedRecent)this.put("telegram_status",{started,finished:new Date().toISOString(),state:"ok",mode:"webhook",replies:0,maxReplyDelaySeconds:this.get("telegram_status")?.maxReplyDelaySeconds??null,lastReplyAt:this.get("telegram_status")?.lastReplyAt??null,lastReplyDelaySeconds:this.get("telegram_status")?.lastReplyDelaySeconds??null,latency:this.telegramLatencyStats()});
        return;
      }
      let offset=this.get("telegram_offset")??0;
      const updates=await this.telegramApi("getUpdates",{offset,limit:50,timeout:0,allowed_updates:["message","callback_query"]},7000);
      for(const u of updates){
        if(!Number.isSafeInteger(u.update_id)||u.update_id<offset)continue;
        offset=u.update_id+1;this.put("telegram_offset",offset);
        const res=await this.handleTelegramUpdate(u,{limited,mode:"polling"});
        if(res?.replied){
          replies++;
          if(Number.isFinite(res.delaySeconds))maxReplyDelaySeconds=Math.max(maxReplyDelaySeconds??0,res.delaySeconds);
        }
        if(replies>=6)break;
      }
      if(replies||this.get("telegram_status")?.state!=="ok"||Date.now()-Date.parse(this.get("telegram_status")?.finished??"")>=120000){
        this.put("telegram_status",{started,finished:new Date().toISOString(),state:"ok",mode:"polling",replies,maxReplyDelaySeconds,lastReplyAt:replies?new Date().toISOString():this.get("telegram_status")?.lastReplyAt??null,lastReplyDelaySeconds:maxReplyDelaySeconds??this.get("telegram_status")?.lastReplyDelaySeconds??null,latency:this.telegramLatencyStats()});
      }
    }catch{this.put("telegram_status",{started,finished:new Date().toISOString(),state:"error",reason:"Telegram polling or delivery failed; inspect configuration",latency:this.telegramLatencyStats()});}
    finally{this.polling=false;const t=this.get("telegram_status");console.log(JSON.stringify({event:"radar_telegram",release:BUILD_RELEASE,state:t?.state??"unknown",replies:t?.replies??0}));}
  }
  async lookupToken({q="",chain="",contract=""}={}){
    const now=Date.now();
    const normChain=String(chain??"").toLowerCase();
    const supported=["solana","bsc","ethereum","base"];
    const isEvmAddr=v=>/^0x[0-9a-fA-F]{40}$/.test(v);
    const isSolAddr=v=>/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(v);
    const norm=(c,m)=>c==="solana"?m:String(m).toLowerCase();
    const mk=(c,m)=>c+":"+norm(c,m);
    const text=String(q??"").trim();
    const rawContract=String(contract??"").trim()||(isEvmAddr(text)||isSolAddr(text)?text:"");
    const marks=this.get("coverage_v71")?.marks??{};
    const lookupCache={...(this.lookupCacheMem??{}),...(this.get("token_lookup_v1")??{})};
    const saveLookupCache=()=>{
      const keys=Object.keys(lookupCache).sort((a,b)=>(lookupCache[b]?.at??0)-(lookupCache[a]?.at??0)).slice(0,32);
      const pruned=Object.fromEntries(keys.map(k=>[k,lookupCache[k]]));
      this.lookupCacheMem=pruned;
      const startUnits=this.infra.status().spentUnits;
      const scope=!this.alarmRunning&&typeof this.infra.startCoverage==="function"?this.infra.startCoverage():false;
      if(scope){try{this.put("token_lookup_v1",pruned);}catch{}finally{try{this.infra.finishCoverage(startUnits,true);}catch{}try{this.infra.checkpoint?.();}catch{}}}
      return pruned;
    };
    const active=[...this.sql.exec("SELECT k,payload FROM competitive_candidates WHERE state!='ARCHIVED' ORDER BY due,k LIMIT 260")].map(r=>applyMark(JSON.parse(r.payload),marks[r.k],now));
    const explore=[];const tagMap={sol:"solana",bnb:"bsc",eth:"ethereum",base:"base"};
    for(const r of this.get("bitget_explore_v1")?.rows??[]){const net=tagMap[r.chain];if(!net)continue;const p=r.points?.at(-1);if(!p)continue;explore.push({network:net,mint:r.contract,name:r.name,symbol:r.symbol,kind:"explore",observedAt:new Date(p[0]).toISOString(),liveMarket:{priceUsd:p[1],checkedAt:new Date(p[0]).toISOString(),source:"Bitget Web3 FullInfo",liquidityUsd:r.liquidityUsd,marketCap:r.marketCap,fdv:r.fdv,volume24h:r.volume24h,volume5m:r.volume5m,buys24h:r.buys24h,sells24h:r.sells24h,change5m:r.change5m,change1h:r.change1h,change24h:r.change24h,holders:r.holders,socialClaims:r.links?{socials:Object.entries(r.links).map(([k,v])=>({type:k,url:v})),websites:r.links?.website?[{url:r.links.website}]:[]}:undefined},holders:r.top10HolderPct!=null?{top10OwnerPct:r.top10HolderPct,holderCount:r.holders}:undefined,creatorHoldingPct:r.devHolderPct,insiderPct:r.insiderPct,sniperPct:r.sniperPct,securityEvidence:r.security?.materialFlag?{materialFlag:true,checkedAt:r.auditAt?new Date(r.auditAt).toISOString():null,source:"Bitget FullInfo"}:undefined});}
    const cachedRows=Object.values(lookupCache).map(x=>x?.record).filter(Boolean);
    const universe=[...active,...explore,...cachedRows];
    const present=rs=>{
      const seen=new Set();const out=[];
      for(const e of rs){const k=mk(e.network??"solana",e.mint);if(seen.has(k))continue;seen.add(k);const mod=intelligenceModules(e,now);out.push({key:k,network:e.network??"solana",mint:e.mint,name:e.name??null,symbol:e.symbol??null,found:true,tracked:active.some(a=>mk(a.network??"solana",a.mint)===k),source:e.liveMarket?.source??e.source??null,observedAt:e.liveMarket?.checkedAt??null,liveMarket:e.liveMarket??null,holders:e.holders??null,authorities:e.authorities??null,sellability:e.sellability??null,thirdPartyRisk:e.thirdPartyRisk??null,evmContractAudit:e.evmContractAudit??null,intelligence:intelligenceModules(e,now),rejection:earlyRejection(e,now),securityReport:mod.modules.filter(m=>["developer","holders","sellability","liquidity"].includes(m.id))});}
      return out;
    };
    let source="local";const notes=[];
    if(rawContract){
      const chains=supported.includes(normChain)?[normChain]:(isSolAddr(rawContract)?["solana"]:["base","bsc","ethereum"]);
      const localHits=universe.filter(e=>chains.includes(e.network)&&norm(e.network,e.mint)===norm(e.network,rawContract));
      if(localHits.length)return {ok:true,state:"ok",query:text||rawContract,source,results:present(localHits.slice(0,5)),count:Math.min(5,localHits.length),notes:["Reused existing observed or cached record"]};
      const preview=Boolean(this.env?.PREVIEW_MODE),creds=Boolean(this.env?.BITGET_WEB3_API_KEY&&this.env?.BITGET_WEB3_API_SECRET);
      const cooldown=(this.get("provider_cooldown_bopenapi.bgwapi.io")?.retryAt??0)>now;
      const infra=this.infra.status();
      if(!preview&&creds&&!cooldown&&!infra.overrun&&typeof this.bitgetBatchShared==="function"){
        try{
          const bg=await this.bitgetBatchShared(chains.map(c=>({chain:c,mint:rawContract})),now,30000,6000,true);
          if(bg?.ok&&Array.isArray(bg.items)&&bg.items.length){
            source="bitget";
            const items=bg.items.map(it=>({...it,network:it.network??it.chain,kind:"lookup"}));
            const hits=chains.map(c=>items.find(it=>it.network===c&&norm(c,it.mint)===norm(c,rawContract))).filter(Boolean);
            if(hits.length){
              for(const it of hits){lookupCache[mk(it.network,it.mint)]={at:now,record:it};}
              saveLookupCache();
              return {ok:true,state:"ok",query:rawContract,source,results:present(hits),count:hits.length,notes:["Fetched from Bitget Web3 FullInfo; reused for 30 minutes"]};
            }
            notes.push("Bitget returned no priced market for this contract");
          }
        }catch{}
      }
      // Supplementary free DEX Screener search fallback (respects provider cooldown).
      if(!preview&&(this.get("provider_cooldown_api.dexscreener.com")?.retryAt??0)<=now&&typeof this.providerJSON==="function"){
        try{
          const d=await this.providerJSON("dex-lookup","https://api.dexscreener.com/latest/dex/search?q="+encodeURIComponent(rawContract),x=>Array.isArray(x?.pairs));
          if(d.ok&&Array.isArray(d.data?.pairs)){
            const t=Date.parse(d.at);
            const chainId={solana:"solana",bsc:"bsc",ethereum:"ethereum",base:"base"};
            const hits=[];
            for(const p of d.data.pairs){const net=chainId[p.chainId];const mint=p.baseToken?.address;if(!net||!mint||norm(net,mint)!==norm(net,rawContract))continue;if(!(Number(p.priceUsd)>0))continue;
              hits.push({network:net,mint,kind:"lookup",name:p.baseToken?.name??null,symbol:p.baseToken?.symbol??null,liveMarket:{priceUsd:Number(p.priceUsd),liquidityUsd:Number.isFinite(Number(p.liquidity?.usd))?Number(p.liquidity.usd):null,marketCap:Number.isFinite(Number(p.marketCap))?Number(p.marketCap):null,fdv:Number.isFinite(Number(p.fdv))?Number(p.fdv):null,volume24h:Number.isFinite(Number(p.volume?.h24))?Number(p.volume.h24):null,volume5m:Number.isFinite(Number(p.volume?.m5))?Number(p.volume.m5):null,buys24h:Number.isFinite(Number(p.txns?.h24?.buys))?Number(p.txns.h24.buys):null,sells24h:Number.isFinite(Number(p.txns?.h24?.sells))?Number(p.txns.h24.sells):null,change5m:Number.isFinite(Number(p.priceChange?.m5))?Number(p.priceChange.m5):null,change1h:Number.isFinite(Number(p.priceChange?.h1))?Number(p.priceChange.h1):null,change24h:Number.isFinite(Number(p.priceChange?.h24))?Number(p.priceChange.h24):null,pairAddress:p.pairAddress,checkedAt:new Date(t).toISOString(),source:"DEX Screener search"},poolCreatedAt:Number.isFinite(Number(p.pairCreatedAt))?new Date(Number(p.pairCreatedAt)).toISOString():null});}
            if(hits.length){source="dexscreener";for(const it of hits)lookupCache[mk(it.network,it.mint)]={at:now,record:it};saveLookupCache();return {ok:true,state:"ok",query:rawContract,source,results:present(hits.slice(0,5)),count:Math.min(5,hits.length),notes:["Fetched from DEX Screener search"]};}
          }
        }catch{}
      }
      return {ok:true,state:"not-found",query:rawContract,source:"none",results:[],count:0,notes:[...notes,"No local, Bitget or DEX Screener observation found for this contract"]};
    }
    if(text){
      const local=matchLocalToken(universe,text,10);
      if(local.length)return {ok:true,state:"ok",query:text,source,results:present(local),count:local.length,notes:["Matched existing observed or cached records"]};
      if(!this.env?.PREVIEW_MODE&&(this.get("provider_cooldown_api.dexscreener.com")?.retryAt??0)<=now&&typeof this.providerJSON==="function"){
        try{
          const d=await this.providerJSON("dex-lookup","https://api.dexscreener.com/latest/dex/search?q="+encodeURIComponent(text),x=>Array.isArray(x?.pairs));
          if(d.ok&&Array.isArray(d.data?.pairs)){
            const t=Date.parse(d.at);const chainId={solana:"solana",bsc:"bsc",ethereum:"ethereum",base:"base"};const hits=[];const seen=new Set();
            for(const p of d.data.pairs.slice(0,40)){const net=chainId[p.chainId];const mint=p.baseToken?.address;if(!net||!mint||!(Number(p.priceUsd)>0))continue;const k=mk(net,mint);if(seen.has(k))continue;seen.add(k);hits.push({network:net,mint,kind:"lookup",name:p.baseToken?.name??null,symbol:p.baseToken?.symbol??null,liveMarket:{priceUsd:Number(p.priceUsd),liquidityUsd:Number.isFinite(Number(p.liquidity?.usd))?Number(p.liquidity.usd):null,marketCap:Number.isFinite(Number(p.marketCap))?Number(p.marketCap):null,fdv:Number.isFinite(Number(p.fdv))?Number(p.fdv):null,volume24h:Number.isFinite(Number(p.volume?.h24))?Number(p.volume.h24):null,volume5m:Number.isFinite(Number(p.volume?.m5))?Number(p.volume.m5):null,buys24h:Number.isFinite(Number(p.txns?.h24?.buys))?Number(p.txns.h24.buys):null,sells24h:Number.isFinite(Number(p.txns?.h24?.sells))?Number(p.txns.h24.sells):null,change5m:Number.isFinite(Number(p.priceChange?.m5))?Number(p.priceChange.m5):null,change1h:Number.isFinite(Number(p.priceChange?.h1))?Number(p.priceChange.h1):null,change24h:Number.isFinite(Number(p.priceChange?.h24))?Number(p.priceChange.h24):null,pairAddress:p.pairAddress,checkedAt:new Date(t).toISOString(),source:"DEX Screener search"}});if(hits.length>=10)break;}
            if(hits.length){source="dexscreener";for(const it of hits)lookupCache[mk(it.network,it.mint)]={at:now,record:it};saveLookupCache();return {ok:true,state:"ok",query:text,source,results:present(hits),count:hits.length,notes:["Fetched from DEX Screener search"]};}
          }
        }catch{}
      }
      return {ok:true,state:"not-found",query:text,source:"none",results:[],count:0,notes:["No matching tracked token or search result"]};
    }
    return {ok:false,state:"invalid-input",reason:"Provide a contract address, name or ticker",results:[],count:0};
  }
  async fetch(request){
    const path=new URL(request.url).pathname,previewMode=Boolean(this.env?.PREVIEW_MODE);
    const previewStatus={state:"preview",mode:"Preview mode (scheduled jobs & Telegram disabled)",source:"None (preview mode)"};
    const previewTelegram={state:"disabled",reason:"Telegram delivery disabled in preview mode"};
    if(path==="/token"&&request.method==="GET"){
      const snap=await fetchGradarTokenSnapshot(this.env,{cache:this.gradarCache,onCacheUpdate:c=>{this.gradarCache=c;}});
      return json(snap);
    }
    if(path==="/news"&&request.method==="GET"){
      return json({
        announcements:listPublishedAnnouncements(this.ctx.storage.sql,20),
        officialX:"https://x.com/GemRadar_AI",
        telegramBot:"https://t.me/GemRadarPawanBot",
        note:"Official announcements published by the verified owner. Subscribe via /subscribe in @GemRadarPawanBot.",
      });
    }
    if(path==="/admin/session"&&request.method==="POST"){
      const clientKey=request.headers.get("CF-Connecting-IP")||request.headers.get("X-Forwarded-For")||"local";
      const lim=this.adminLoginLimiter(clientKey);
      if(!lim.allowed)return Response.json({ok:false,error:`Too many login attempts. Retry in ${lim.retryAfterSec}s.`},{status:429,headers:{"Retry-After":String(lim.retryAfterSec),"Cache-Control":"no-store"}});
      if(previewMode)return json({ok:false,previewMode:true,error:"Admin panel is disabled in preview mode."},403);
      if(!verifyCsrfHeader(request))return json({ok:false,error:"Missing CSRF verification header."},403);
      let body=null;try{body=await boundedJSON(request,4096);}catch{return json({ok:false,error:"Invalid JSON request."},400);}
      const res=await createAdminSession(this.ctx.storage.sql,body?.token??"",this.env);
      return json(res,res.ok?200:(res.status??401));
    }
    if(path==="/admin/logout"&&request.method==="POST"){
      await revokeAdminSession(this.ctx.storage.sql,request);
      return json({ok:true});
    }
    if(path.startsWith("/admin/announcements")){
      if(previewMode)return json({ok:false,previewMode:true,error:"Admin announcement panel is disabled in preview mode."},403);
      const clientKey=request.headers.get("CF-Connecting-IP")||request.headers.get("X-Forwarded-For")||"local";
      const lim=this.adminApiLimiter(clientKey);
      if(!lim.allowed)return Response.json({ok:false,error:`Rate limit exceeded. Retry in ${lim.retryAfterSec}s.`},{status:429,headers:{"Retry-After":String(lim.retryAfterSec),"Cache-Control":"no-store"}});
      const auth=await verifyAdminRequest(this.ctx.storage.sql,request,this.env);
      if(!auth.ok)return json({ok:false,error:auth.error},auth.status??401);
      if(request.method!=="GET"&&!verifyCsrfHeader(request))return json({ok:false,error:"Invalid CSRF header or origin."},403);
      if(path==="/admin/announcements"&&request.method==="GET"){
        return json({ok:true,...getAdminAnnouncementOverview(this.ctx.storage.sql),bitgetBudget:bitgetUsage(this)});
      }
      if(path==="/admin/announcements/draft"&&request.method==="POST"){
        let body=null;try{body=await boundedJSON(request,32768);}catch{return json({ok:false,error:"Invalid request payload."},400);}
        const res=createAnnouncementDraft(this.ctx.storage.sql,body??{},{actor:auth.actor,channel:"web"});
        if(!res.ok)return json(res,res.status??400);
        return json({...res,preview:formatTelegramAnnouncementMessage(res.announcement,{isTest:true}).html});
      }
      if(path==="/admin/announcements/test"&&request.method==="POST"){
        let body=null;try{body=await boundedJSON(request,8192);}catch{return json({ok:false,error:"Invalid request payload."},400);}
        const id=String(body?.id??"").trim();
        const row=[...this.ctx.storage.sql.exec("SELECT * FROM announcements WHERE id=?",id)][0];
        if(!row)return json({ok:false,error:"Announcement draft not found."},404);
        const ownerChat=String(this.env?.TELEGRAM_CHAT_ID??"").trim();
        if(!this.env?.TELEGRAM_BOT_TOKEN||!/^\d{5,20}$/.test(ownerChat))return json({ok:false,error:"Owner Telegram credentials are not configured."},503);
        const ann=mapAnnouncementRow(row),formatted=formatTelegramAnnouncementMessage(ann,{isTest:true});
        try{
          await this.telegramApi("sendMessage",{chat_id:ownerChat,text:formatted.html,parse_mode:"HTML",reply_markup:formatted.keyboard,link_preview_options:{is_disabled:true}},6000);
          this.ctx.storage.sql.exec("UPDATE announcements SET test_sent_at=?,updated_at=? WHERE id=?",new Date().toISOString(),new Date().toISOString(),id);
          recordAudit(this.ctx.storage.sql,{actor:auth.actor,channel:"web",action:"announcement_test_sent",targetId:id,detail:"Sent strictly to owner Telegram ID"});
          return json({ok:true,testSent:true,announcement:mapAnnouncementRow([...this.ctx.storage.sql.exec("SELECT * FROM announcements WHERE id=?",id)][0])});
        }catch(e){
          return json({ok:false,error:String(e?.description??e?.message??"Owner test send failed").slice(0,180)},502);
        }
      }
      if(path==="/admin/announcements/confirm"&&request.method==="POST"){
        let body=null;try{body=await boundedJSON(request,8192);}catch{return json({ok:false,error:"Invalid request payload."},400);}
        const id=String(body?.id??"").trim();
        const res=confirmAndQueueAnnouncement(this.ctx.storage.sql,id,{actor:auth.actor,channel:"web"});
        if(!res.ok)return json(res,res.status??400);
        const flushed=this.telegramReady()?await this.sendAnnouncementOutbox(15):null;
        this.readSnapshot=null;
        return json({...res,flushed,overview:getAdminAnnouncementOverview(this.ctx.storage.sql)});
      }
      if(path==="/admin/announcements/cancel"&&request.method==="POST"){
        let body=null;try{body=await boundedJSON(request,8192);}catch{return json({ok:false,error:"Invalid request payload."},400);}
        const id=String(body?.id??"").trim();
        const res=cancelAnnouncement(this.ctx.storage.sql,id,{actor:auth.actor,channel:"web"});
        if(!res.ok)return json(res,res.status??400);
        this.readSnapshot=null;
        return json({...res,overview:getAdminAnnouncementOverview(this.ctx.storage.sql)});
      }
      if(path==="/admin/announcements/migrate"&&request.method==="POST"){
        const mig=migrateHistoricalSubscribers(this.ctx.storage.sql,{ownerChatId:this.env?.TELEGRAM_CHAT_ID??null,actor:auth.actor,channel:"web"});
        return json(mig);
      }
      return json({ok:false,error:"Unknown admin announcement action."},404);
    }
    if(path==="/telegram/webhook"&&request.method==="POST"){
      if(previewMode)return json({ok:false,previewMode:true,reason:"Telegram webhook disabled in preview mode"});
      const diag=this.webhookDiag;
      const nowIso=()=>new Date().toISOString();
      const expected=await this.telegramWebhookSecret(),provided=request.headers.get("X-Telegram-Bot-Api-Secret-Token")??"";
      if(!expected||!provided||expected.length!==provided.length){
        diag.unauthorized++;diag.lastStatus=401;diag.lastReason=expected?"secret-length-mismatch":"secret-unconfigured";diag.lastAt=nowIso();
        return new Response("Unauthorized",{status:401,headers:{"Cache-Control":"no-store"}});
      }
      let diff=0;for(let i=0;i<expected.length;i++)diff|=expected.charCodeAt(i)^provided.charCodeAt(i);
      if(diff!==0){
        diag.unauthorized++;diag.lastStatus=401;diag.lastReason="secret-mismatch";diag.lastAt=nowIso();
        return new Response("Unauthorized",{status:401,headers:{"Cache-Control":"no-store"}});
      }
      let update=null;
      try{update=await boundedJSON(request,131072);}catch{
        diag.badRequest++;diag.lastStatus=400;diag.lastReason="invalid-json";diag.lastAt=nowIso();
        return new Response("Bad Request",{status:400});
      }
      const recv=Date.now(),urlHost=new URL(request.url).hostname;
      diag.received++;diag.lastAt=new Date(recv).toISOString();
      if(Number.isSafeInteger(update?.update_id))diag.lastUpdateId=update.update_id;
      // Never let webhook metadata caching fail or throw BudgetExhausted before the command is processed.
      const prevWh=this.get("telegram_webhook_info");
      if(this.infra.canCommand()&&(!prevWh?.active||prevWh.urlHost!==urlHost||prevWh.lastError||recv-(prevWh.checkedAt??0)>=300000)){
        try{
          await this.infra.runCommandScope(32,async()=>{
            this.put("telegram_webhook_info",{active:true,urlHost,pending:prevWh?.pending??0,lastErrorAt:null,lastError:null,checkedAt:recv});
          });
        }catch{}
      }
      const ackMode=String(this.env?.TG_ACK_FIRST??"off").toLowerCase();
      if(ackMode==="on"&&Number.isSafeInteger(update?.update_id)){
        const chatObj=update?.callback_query?.message?.chat??update?.message?.chat??update?.edited_message?.chat??null;
        const kind=update?.callback_query?"callback_query":update?.message?"message":"other";
        const traceId="tg_"+update.update_id+"_"+recv;
        const recvIso=new Date(recv).toISOString();
        const ins=this.infra.recordRawWrite(this.ctx.storage.sql.exec("INSERT OR IGNORE INTO tg_inbox(update_id,chat_id,kind,payload,status,received_at,acked_at,trace_id) VALUES(?,?,?,?,?,?,?,?)",update.update_id,chatObj?.id!=null?String(chatObj.id):null,kind,JSON.stringify(update),"queued",recvIso,recvIso,traceId));
        const duplicate=(ins?.rowsWritten??0)===0;
        if(!duplicate){
          const runAsync=async()=>{
            try{await this.drainTelegramInbox(1);}catch(e){diag.handlerErrors++;diag.lastReason=errorCode(e);}
          };
          if(typeof this.ctx?.waitUntil==="function")this.ctx.waitUntil(runAsync());
          else Promise.resolve().then(runAsync).catch(()=>{});
        }
        diag.lastStatus=200;diag.lastReason=duplicate?"duplicate":"queued";
        return json({ok:true,queued:!duplicate,duplicate,skipped:duplicate,reason:duplicate?"duplicate":null,mode:"ack-first",ackMs:Math.max(0,Date.now()-recv),traceId});
      }
      if(ackMode==="shadow"&&Number.isSafeInteger(update?.update_id)){
        const chatObj=update?.callback_query?.message?.chat??update?.message?.chat??update?.edited_message?.chat??null;
        const kind=update?.callback_query?"callback_query":update?.message?"message":"other";
        const recvIso=new Date(recv).toISOString();
        try{
          this.infra.recordRawWrite(this.ctx.storage.sql.exec("INSERT OR IGNORE INTO tg_inbox(update_id,chat_id,kind,payload,status,received_at,acked_at,trace_id) VALUES(?,?,?,?,?,?,?,?)",update.update_id,chatObj?.id!=null?String(chatObj.id):null,kind,JSON.stringify(update),"shadow",recvIso,recvIso,"tg_shadow_"+update.update_id+"_"+recv));
        }catch(e){diag.handlerErrors++;diag.lastReason="shadow-insert:"+errorCode(e);}
      }
      if(this.infra.canCommand()){
        try{
          const res=await this.infra.runCommandScope(128,async()=>{
            const r=await this.handleTelegramUpdate(update,{limited:!this.infra.canResearch(),mode:"webhook",receivedAt:recv});
            const prevTgSt=this.get("telegram_status");
            if(r?.replied&&(!prevTgSt||prevTgSt.state!=="ok"||prevTgSt.mode!=="webhook"||recv-Date.parse(prevTgSt.finished??"")>=300000)){
              const doneIso=new Date().toISOString();
              this.put("telegram_status",{started:new Date(recv).toISOString(),finished:doneIso,state:"ok",mode:"webhook",replies:(prevTgSt?.replies??0)+1,lastReplyAt:doneIso,lastReplyDelaySeconds:r.delaySeconds??0,latency:this.telegramLatencyStats()});
            }
            return r;
          });
          diag.lastStatus=200;diag.lastReason=res?.replied?"replied":(res?.reason??"ok");
          return json({ok:true,handled:Boolean(res?.replied),skipped:Boolean(res?.skipped),reason:res?.reason??null,traceId:res?.traceId??null});
        }catch(e){
          const code=errorCode(e);
          if(e instanceof BudgetExhausted)diag.budgetErrors++;
          else diag.handlerErrors++;
          diag.lastStatus=200;diag.lastReason=code;
          return json({ok:false,error:code});
        }
      }
      diag.budgetErrors++;diag.lastStatus=200;diag.lastReason="command-budget-exhausted";
      return json({ok:false,reason:"Command budget exhausted"});
    }
    if(path==="/miniapp/verify"&&request.method==="POST"){
      if(previewMode)return json({valid:false,verified:false,previewMode:true,reason:"Telegram verification disabled in preview mode",user:null,isOwner:false});
      let initData=request.headers.get("X-Telegram-Init-Data")??"";
      if(!initData){try{const body=await boundedJSON(request);if(typeof body?.initData==="string")initData=body.initData;}catch{}}
      const verified=await verifyTelegramInitData(initData,this.env?.TELEGRAM_BOT_TOKEN);
      const isOwner=Boolean(verified.valid&&verified.user?.id!=null&&String(verified.user.id)===String(this.env?.TELEGRAM_CHAT_ID??""));
      return json({valid:verified.valid,verified:verified.valid,previewMode:false,reason:verified.reason,user:verified.user,authDate:verified.authDate,startParam:verified.startParam,isOwner});
    }
    const verifyAdmin=async()=>{
      const provided=request.headers.get("X-GemRadar-Admin-Token")??"";
      if(!provided)return false;
      const resolved=await resolveAdminSecret(this.env);
      if(resolved.status==="ok"&&timingSafeEqualStr(provided,resolved.value))return true;
      const expected=await this.telegramWebhookSecret();
      return Boolean(expected&&timingSafeEqualStr(provided,expected));
    };
    if(path==="/admin/export"&&(request.method==="GET"||request.method==="POST")){
      if(previewMode)return json({ok:false,previewMode:true,reason:"Backup export disabled in preview mode"},403);
      if(!await verifyAdmin())return new Response("Unauthorized",{status:401,headers:{"Cache-Control":"no-store"}});
      return json(await exportBackup(this.ctx.storage.sql,BUILD_RELEASE));
    }
    if(path==="/admin/import"&&request.method==="POST"){
      if(previewMode)return json({ok:false,previewMode:true,reason:"Backup restore disabled in preview mode"},403);
      if(!await verifyAdmin())return new Response("Unauthorized",{status:401,headers:{"Cache-Control":"no-store"}});
      let bundle=null;try{bundle=await boundedJSON(request,4194304);}catch{return new Response("Bad Request",{status:400});}
      const mode=new URL(request.url).searchParams.get("mode")==="replace"?"replace":"merge";
      const result=await restoreBackup(this.ctx.storage.sql,bundle,{mode});
      if(!result.ok)return Response.json(result,{status:400,headers:{"Cache-Control":"no-store"}});
      this.stateCache.clear();this.publicRankCache=this.readSnapshot=this.lastComputedRank=this.trackedCache=null;
      return json(result);
    }
    if(path==="/ai/advisory"&&request.method==="POST"){
      if(previewMode)return json({ok:false,previewMode:true,advisoryOnly:true,reason:"AI Gateway disabled in preview mode"});
      if(!await verifyAdmin())return new Response("Unauthorized",{status:401,headers:{"Cache-Control":"no-store"}});
      let body=null;try{body=await boundedJSON(request,16384);}catch{return new Response("Bad Request",{status:400});}
      const res=await requestAdvisoryNote({env:this.env,usage:this.get("ai_gateway_usage"),prompt:body?.prompt??""});
      if(res.nextUsage&&this.infra.canResearch())this.put("ai_gateway_usage",res.nextUsage);
      return json({ok:res.ok,used:res.used,advisoryOnly:true,coreAffected:false,reason:res.reason??null,provider:res.provider??null,note:res.note??null,gateway:aiGatewayStatus(this.env,res.nextUsage)});
    }
    if(path==="/collector-delta"&&request.method==="POST"){
      if(previewMode)return json({ok:false,previewMode:true,reason:"Disabled in preview mode"},403);
      const bodyText=await request.text();
      const lastSeq=this.get("collector_last_seq")??0;
      const verified=await verifyInternalDelta(this.env?.INTERNAL_DELTA_SECRET,request.headers,bodyText,{now:Date.now(),lastSeq});
      if(!verified.ok)return new Response(JSON.stringify({ok:false,reason:verified.reason}),{status:verified.status,headers:{"Content-Type":"application/json","Cache-Control":"no-store"}});
      if(verified.duplicate)return json({ok:true,skipped:true,duplicate:true,seq:verified.seq,reason:verified.reason});
      const marks=Array.isArray(verified.payload?.marks)?verified.payload.marks.slice(0,100):[];
      if(verified.payload?.seq!==verified.seq)return json({ok:false,reason:"sequence-mismatch"},400);
      if(verified.payload.mode==="shadow"||this.env?.MARKET_SPLIT==="shadow"){
        if(this.env?.MARKET_SPLIT!=="shadow"||verified.payload.mode!=="shadow")return json({ok:false},403);
        if(verified.seq<=(this.shadowSeq??0))return json({duplicate:true,seq:verified.seq});
        const now=Date.now();
        const count=marks.filter(m=>validCandidate(m)&&m.liveMarket?.priceUsd>0&&
          Date.parse(m.liveMarket.checkedAt)<=now&&now-Date.parse(m.liveMarket.checkedAt)<EVIDENCE_TTLS.marketMs).length;
        this.shadowSeq=verified.seq;
        return json({shadow:true,seq:verified.seq,count,applied:0});
      }
      if(this.env?.MARKET_SPLIT!=="on")return json({ok:false},403);
      if(verified.seq<=(this.get("collector_last_seq")??0))return json({duplicate:true,seq:verified.seq});
      const prevCov=this.get("coverage_v71")??{marks:{}};
      const nextMarks={...(prevCov.marks??{})};
      let applied=0;
      for(const m of marks){
        if(!validCandidate(m)||!m.network||!(m.liveMarket?.priceUsd>0))continue;
        const age=Date.now()-Date.parse(m.liveMarket.checkedAt);
        if(!(age>=0&&age<EVIDENCE_TTLS.marketMs))continue;
        const k=m.network+":"+(m.network==="solana"?m.mint:String(m.mint).toLowerCase());
        const existing=nextMarks[k];
        if(!existing||Date.parse(m.liveMarket.checkedAt??"")>=Date.parse(existing?.liveMarket?.checkedAt??"")){
          nextMarks[k]={...existing,network:m.network,mint:m.mint,liveMarket:m.liveMarket};applied++;
        }
      }
      const startUnits=this.infra.status().spentUnits;
      if(!this.infra.startCoverage()){
        return json({ok:true,skipped:true,deferred:true,reason:"budget-reserve-protected",seq:verified.seq});
      }
      try{
        this.put("coverage_v71",{...prevCov,marks:nextMarks,lastMarketIngestionAt:applied>0?(verified.payload?.at??new Date().toISOString()):prevCov.lastMarketIngestionAt??null,lastCollectorSeq:verified.seq});
        this.put("collector_last_seq",verified.seq);
      }finally{
        this.infra.finishCoverage(startUnits,true);
      }
      this.publicRankCache=this.lastComputedRank=this.readSnapshot=null;
      return json({ok:true,skipped:false,seq:verified.seq,applied});
    }
    if(path==="/candles"&&request.method==="GET"){
      const u=new URL(request.url);
      const chain=(u.searchParams.get("chain")??"").toLowerCase();
      const rawContract=(u.searchParams.get("contract")??"").trim();
      const contract=chain==="solana"?rawContract:rawContract.toLowerCase();
      const rawPeriod=u.searchParams.get("period")??"15m";
      const period=["1m","5m","15m","30m","1h","4h","1d","7d"].includes(rawPeriod)?rawPeriod:"15m";
      if(!chain||!/^[-\w:.]{1,128}$/.test(contract)){
        return json({ok:false,state:"invalid-input",reason:"Invalid chain or contract",period,candles:[]},400);
      }
      const normChain={solana:"sol",ethereum:"eth",bsc:"bnb",base:"base"}[chain]??chain;
      const cacheKey=`${normChain}:${contract}:${period}`;
      const nowMs=Date.now();
      const ttl=period==="1m"||period==="5m"?300000:600000;
      this.klineCache??=new Map();
      // One shared, bounded history cache per Radar object survives evictions.
      const retained=previewMode?null:this.get?.("chart_window_v1")?.[cacheKey];
      const hit=this.klineCache.get(cacheKey)??retained;
      const fallback=(state,reason)=>hit&&nowMs-hit.at<86400000
        ?json({...hit.payload,cached:true,stale:true})
        :json({ok:false,period,state,reason,candles:[]});
      this.pendingBars??=new Map();
      if(this.pendingBars.has(cacheKey))return json(await this.pendingBars.get(cacheKey));
      if(hit&&nowMs-hit.at<ttl){
        return new Response(JSON.stringify({...hit.payload,cached:true}),{status:200,headers:{"Content-Type":"application/json","Cache-Control":"public, max-age=30, s-maxage=60"}});
      }
      if(previewMode){
        return json({ok:false,state:"preview-disabled",reason:"Preview mode disables live Bitget getKline requests. Genuine OHLCV candles are served in production once authenticated.",period,candles:[]});
      }
      if(!this.env?.BITGET_WEB3_API_KEY||!this.env?.BITGET_WEB3_API_SECRET){
        return json({ok:false,state:"unconfigured",reason:"Bitget Web3 credentials are not configured.",period,candles:[]});
      }
      const budget=bitgetUsage(this,nowMs);
      if(budget.charged>=budget.limit){
        return fallback("budget-capped","Market snapshots have priority");
      }
      // Chart admissions reserve a single persistent call, even after eviction.
      // Only cache misses for known assets are allowed to reach Bitget.
      const tracked=Object.values(this.get("coverage_v71")?.marks??{}).some(m=>m.mint===contract&&
        ({solana:"sol",ethereum:"eth",bsc:"bnb",base:"base"})[m.network]===normChain)||
        this.get("bitget_explore_v1")?.rows?.some(r=>r.chain===normChain&&r.contract===contract)||
        [...Object.values(this.lookupCacheMem??{}),...Object.values(this.get("token_lookup_v1")??{})].some(x=>{const m=x?.record?.mint;return m&&(String(m).toLowerCase()===contract.toLowerCase())&&({solana:"sol",ethereum:"eth",bsc:"bnb",base:"base"})[x.record.network]===normChain;});
      const infra=this.infra.status();
      this.chartNextByKey??={};
      for(const k of Object.keys(this.chartNextByKey))if(this.chartNextByKey[k]<nowMs-600000)delete this.chartNextByKey[k];
      if(!tracked||this.settings().paused||infra.overrun||infra.spentUnits+512>=infra.coverageLimit||
         (this.chartNextByKey[cacheKey]??0)>nowMs)
        return fallback("deferred",tracked?"Chart refresh limited; no cached bars for this interval":"No cached bars available for this interval");
      // Chart admission and cache writes must share one bounded coverage scope.
      // Without it a cold inspector request fails in recovery-only mode or reports
      // a misleading request-failed state when the write reserve is protected.
      const chartScope=!this.alarmRunning&&this.infra.startCoverage();
      if(!this.alarmRunning&&!chartScope)return fallback("budget-capped","Market snapshots have priority");
      if(chartScope)this.infra.coverageLeft=Math.min(this.infra.coverageLeft,16*(this.infra.policy?.rowCost??8));
      this.chartNextByKey[cacheKey]=nowMs+60000;
      try{
      const pending=(async()=>{
      const providerPeriod=period==="7d"?"1d":period,providerSize=period==="7d"?14:60;
      const res=await this.runAdapter("bitget-chart","bopenapi.bgwapi.io",({now,prior})=>
        bitgetGetKline(normChain,contract,providerPeriod,providerSize,this.env,{now,prior,timeout:6000}),{chartKey:cacheKey});
      const bars=res?.ok&&Array.isArray(res.candles)?(period==="7d"?aggregateOhlcv(res.candles,7*86400000).slice(-8):res.candles):[];
      return res?.ok&&bars.length>=2
        ?{ok:true,state:"ok",source:period==="7d"?"Bitget Web3 getKline · 7-day bars aggregated from daily OHLCV":"Bitget Web3 getKline",period,at:new Date(nowMs).toISOString(),candles:bars}
        :{ok:false,state:res?.state??"unavailable",reason:res?.reason??"Bitget getKline returned fewer than 2 OHLCV bars for this token/timeframe.",period,at:new Date(nowMs).toISOString(),candles:[]};
      })();
      this.pendingBars.set(cacheKey,pending);
      let payload;
      try{payload=await pending;}finally{this.pendingBars.delete(cacheKey);}
      if(!payload.ok)return fallback(payload.state,payload.reason);
      if(chartScope){
        try{
          const window=this.get("chart_window_v1")??{};
          const entries=Object.entries(window).filter(([k,v])=>k!==cacheKey&&nowMs-v.at<86400000).slice(-31);
          this.put("chart_window_v1",Object.fromEntries([...entries,[cacheKey,{at:nowMs,payload}]]));
        }catch(error){if(!(error instanceof BudgetExhausted))throw error;}
      }

      if(this.klineCache.size>=100){const oldest=this.klineCache.keys().next().value;if(oldest)this.klineCache.delete(oldest);}
      this.klineCache.set(cacheKey,{at:nowMs,payload});
      return new Response(JSON.stringify(payload),{status:200,headers:{"Content-Type":"application/json","Cache-Control":"public, max-age=30, s-maxage=60"}});
      }finally{
        if(chartScope){this.infra.coverageLeft=null;if(!this.infra.commandDepth)try{this.infra.checkpoint();}catch{}}
      }
    }
    if(path==="/lookup"&&request.method==="GET"){
      const u=new URL(request.url);
      try{return json(await this.lookupToken({q:u.searchParams.get("q")??"",chain:u.searchParams.get("chain")??"",contract:u.searchParams.get("contract")??""}));}
      catch(e){return json({ok:false,state:"degraded",reason:errorCode(e),results:[],count:0});}
    }
    if(path==="/radar"&&request.method==="GET"){
      const nowMs=Date.now(),rank=this.lastComputedRank??this.top10();
      const cov=this.get("coverage_v71")??{},marks=cov.marks??{};
      const rows=[...this.sql.exec("SELECT k,payload FROM competitive_candidates WHERE state!='ARCHIVED' ORDER BY due,k LIMIT 260")].map(r=>applyMark(JSON.parse(r.payload),marks[r.k],nowMs));
      const rankingKeys=new Set([...(rank.publicTop10??[]),...(rank.live??[]),...(rank.overall??[]),...(rank.allCandidates??[]).filter(e=>e.autonomousQualified||e.liveLead)].map(e=>(e.network??"solana")+":"+(e.network&&e.network!=="solana"?String(e.mint).toLowerCase():e.mint)));
      const freshness=freshnessSegments(rows,nowMs,{rankingKeys});
      const mods=rows.map(e=>intelligenceModules(e,nowMs).modules).flat();
      const paper=this.get("adaptive_paper_summary")??this.alphaOutcomeSummary().paper;
      return json({ok:true,state:"ok",at:new Date(nowMs).toISOString(),release:BUILD_RELEASE,modules:INTELLIGENCE_MODULES,radar:radarSummary(mods),freshness,virtualPortfolio:virtualPortfolio(paper),observationList:rows.map(e=>{const r=earlyRejection(e,nowMs);return r.lowFrequency?{key:(e.network??"solana")+":"+(e.network&&e.network!=="solana"?String(e.mint).toLowerCase():e.mint),network:e.network??"solana",mint:e.mint,name:e.name??null,symbol:e.symbol??null,tier:r.tier,reasons:r.reasons}:null;}).filter(Boolean).slice(0,80),prioritySelection:cov.prioritySelection??null});
    }
    if((path==="/snapshot"||path==="/markets")&&request.method==="GET"){
      const exploreQuery=path==="/markets"?new URL(request.url).search:"";
      if(path==="/markets"&&this.exploreCache?.key===exploreQuery&&this.exploreCache.expires>Date.now()){
        const h=this.exploreCache.headers;
        if(request.headers.get("If-None-Match")===h.ETag)return new Response(null,{status:304,headers:h});
        return new Response(this.exploreCache.body,{headers:h});
      }
      const cached=this.readSnapshot && Date.now()-this.readSnapshot.at<15000 ? this.readSnapshot.payload : null;
      const nowMs=Date.now();
      const prior=[cached?.top10,this.lastComputedRank,this.publicRankCache].filter(Boolean).sort((a,b)=>Date.parse(b.at)-Date.parse(a.at))[0];
      const age=nowMs-Date.parse(prior?.at);
      const top=age>=0&&age<15000&&nowMs<(prior.registry?.nextMarketExpiry??Infinity)?prior:this.top10();
      this.publicRankCache=top;
      if(path==="/markets"){
        const coverage=this.get("coverage_v71");
        const feed=marketFeed(top,this.get("bitget_explore_v1")??{},coverage?.marks,nowMs,coverage?.slots);
        const budget=bitgetUsage(this,nowMs);
        if(budget.charged>=budget.limit)feed.slower=true;
        feed.announcements=listPublishedAnnouncements(this.ctx.storage.sql,5).map(({title,body,publishedAt})=>({title,body,publishedAt}));
        const u=new URL(request.url);
        const chainFilter=u.searchParams.get("chain"),statusFilter=u.searchParams.get("status");
        let rows=feed.rows;
        if(chainFilter&&chainFilter!=="all")rows=rows.filter(r=>r.chain===chainFilter);
        if(statusFilter==="pass")rows=rows.filter(r=>r.status==="pass");
        else if(["risk","rejected","fail"].includes(statusFilter))rows=rows.filter(r=>r.status==="fail");
        else if(statusFilter==="warn")rows=rows.filter(r=>r.status==="warn");
        else if(statusFilter==="missing")rows=rows.filter(r=>r.status==="missing");
        const total=rows.length;
        const rawCursor=u.searchParams.get("cursor")??u.searchParams.get("offset")??"";
        const offset=/^\d+$/.test(rawCursor)?Math.min(total,Number(rawCursor)):0;
        const rawLimit=Number(u.searchParams.get("limit")??"0");
        const limit=Number.isFinite(rawLimit)&&rawLimit>0?Math.min(200,Math.floor(rawLimit)):null;
        if(limit){rows=rows.slice(offset,offset+limit);feed.page={total,limit,offset,hasMore:offset+rows.length<total,nextCursor:offset+rows.length<total?String(offset+rows.length):null};}
        else{feed.page={total,limit:null,offset,hasMore:false,nextCursor:null};}
        feed.rows=rows;
        const body=JSON.stringify(feed);
        const hash=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(body));
        const etag='W/"'+[...new Uint8Array(hash)].slice(0,12).map(b=>b.toString(16).padStart(2,"0")).join("")+'"';
        const headers={"Content-Type":"application/json;charset=utf-8","ETag":etag,"Cache-Control":"public, max-age=15, s-maxage=30","Vary":"Accept-Encoding"};
        this.exploreCache={key:exploreQuery,body,headers,expires:nowMs+15000};
        if(request.headers.get("If-None-Match")===etag)return new Response(null,{status:304,headers});
        return new Response(body,{headers});
      }
      const infraState=cached?.infrastructure??this.infra.status();
      const nextAlarmVal=previewMode?null:(await this.ctx.storage.getAlarm?.()??null);
      const covMaint=this.get("coverage_v71");
      const schedulerMeta={actualStartAt:this.schedulerState?.actualStartAt??null,actualEndAt:this.schedulerState?.actualEndAt??null,schedulerLagMs:this.schedulerState?.schedulerLagMs??null,lastMarketIngestionAt:covMaint?.lastMarketIngestionAt??null,skippedSlotsCount:this.skippedSlots?.length??0,clocks:this.schedulerState?.clocks??null};
      const refreshSchedule=buildRefreshSchedule({previewMode,now:nowMs,nextAlarm:nextAlarmVal,status:this.get("status")??(previewMode?previewStatus:{state:"not yet scanned"}),top10:top,networkStatus:{solana:this.get("status"),bsc:this.get("evm_status_bsc"),ethereum:this.get("evm_status_ethereum")},infrastructure:infraState,activeFreshness:top?.registry?.activeFreshness??null,scheduler:schedulerMeta});
      // Strictly allowlisted public snapshot: NO subscriber IDs, wallets, admin fields, secrets, or Telegram init data.
      const allowItem=x=>({key:x.key,network:x.network,mint:x.mint,name:x.name,symbol:x.symbol??null,tier:x.tier??null,reasonCodes:Array.isArray(x.reasonCodes)?x.reasonCodes.slice(0,12):[],nextAction:x.nextAction??null,fieldAges:x.fieldAges??null,score:x.score,rank:x.rank??null,previousRank:x.previousRank??null,priceUsd:x.priceUsd??x.livePriceUsd??null,priceAt:x.priceAt??x.livePriceAt??null,liquidityUsd:x.liquidityUsd??x.liveLiquidityUsd??null,marketCap:x.marketCap??x.liveMarketCap??null,riskState:x.riskState??null,qualified:Boolean(x.qualified),publicExpiresAt:x.publicExpiresAt??null,autonomousQualified:Boolean(x.autonomousQualified),liveLead:Boolean(x.liveLead),socials:{website:x.socials?.website??null,x:x.socials?.x??null,telegram:x.socials?.telegram??null}});
      const publicBody={
        version:"v10-snapshot",
        release:BUILD_RELEASE,
        previewMode,
        snapshotAt:top.at,
        nextAlarm:nextAlarmVal,
        refreshSchedule,
        scheduler:schedulerMeta,
        evidencePolicy:{mode:"option-b-v4",ttls:EVIDENCE_TTLS},
        coverage:top?.intelligence?.coverage??null,
        freshness:top?.registry?.freshnessSegments??null,
        counts:{evaluated:top?.evaluated??0,autonomousCount:top?.autonomousCount??0,liveCount:top?.liveCount??0,qualified:top?.qualified??0},
        publicTop10:(top?.publicTop10??[]).slice(0,10).map(allowItem),
        publicTop10ByChain:Object.fromEntries(["solana","bsc","ethereum"].map(c=>[c,(top?.publicTop10ByChain?.[c]??[]).slice(0,10).map(allowItem)])),
        live:(top?.live??[]).slice(0,10).map(allowItem),
        overall:(top?.overall??[]).slice(0,10).map(allowItem),
        announcementsPublic:listPublishedAnnouncements(this.ctx.storage.sql,3).map(a=>({id:a.id,title:a.title,body:a.body,xPostUrl:a.xPostUrl??null,imageUrl:a.imageUrl??null,publishedAt:a.publishedAt??null})),
      };
      const serialized=JSON.stringify(publicBody);
      const stableAt=top.at;
      const etagSource=JSON.stringify({release:publicBody.release,snapshotAt:stableAt,nextAlarm:publicBody.nextAlarm,scheduler:publicBody.scheduler,coverage:publicBody.coverage,freshness:publicBody.freshness,counts:publicBody.counts,publicTop10:publicBody.publicTop10,publicTop10ByChain:publicBody.publicTop10ByChain,live:publicBody.live,overall:publicBody.overall,announcementsPublic:publicBody.announcementsPublic,nextCheckState:publicBody.refreshSchedule?.nextCheckState??null});
      const digest=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(etagSource));
      const etag='W/"'+[...new Uint8Array(digest)].slice(0,12).map(b=>b.toString(16).padStart(2,"0")).join("")+'"';
      const cacheHeaders={"Content-Type":"application/json;charset=utf-8","ETag":etag,"Cache-Control":"public, max-age=15, s-maxage=30, stale-while-revalidate=60","Vary":"Accept-Encoding","X-Content-Type-Options":"nosniff"};
      if(request.headers.get("If-None-Match")===etag)return new Response(null,{status:304,headers:cacheHeaders});
      return new Response(serialized,{status:200,headers:cacheHeaders});
    }
    if(path==="/tick"&&request.method==="POST"){
      if(previewMode)return json({objectRelease:BUILD_RELEASE,previewMode:true,status:this.get("status")??previewStatus,telegram:previewTelegram,infrastructure:this.infra.status(),stored:null,ranking:null});
      try{await this.tick();
        try{await scanMarkets(this);}catch(error){console.warn("Explore refresh deferred",error.name);}
        const cached=this.readSnapshot?.payload,rank=this.lastComputedRank??cached?.top10;if(!this.watchdogStored||Date.now()-this.watchdogStored.at>=300000)this.watchdogStored={at:Date.now(),count:[...this.sql.exec("SELECT COUNT(*) AS n FROM events")][0].n};return json({objectRelease:BUILD_RELEASE,status:this.get("status"),telegram:this.get("telegram_status"),infrastructure:{...this.infra.status(),bitget:bitgetUsage(this)},stored:this.watchdogStored?.count??null,ranking:rank?{policy:rank.policy,evaluated:rank.evaluated,live:rank.liveCount,strict:rank.qualified,registry:rank.registry,countsByChain:rank.countsByChain,diagnostics:rank.diagnostics,profileDiscovery:this.get("profile_discovery_status"),providers:this.providerHealth(),evm:{bsc:this.get("evm_status_bsc"),ethereum:this.get("evm_status_ethereum")}}:null});}
      catch(e){return json({objectRelease:BUILD_RELEASE,status:this.get("status")??{state:"error",reason:"Watchdog failed"},telegram:this.get("telegram_status"),runtimeError:{type:e?.name??"Error"}});}
    }
    const minute=Math.floor(Date.now()/60000);
    if(this.publicMinute!==minute){this.publicMinute=minute;this.publicRequests=0;}
    if(++this.publicRequests>120)return new Response("Retry shortly",{status:429,headers:{"Retry-After":"60","Cache-Control":"no-store"}});
    const tgInit=request.headers.get("X-Telegram-Init-Data")??"";
    const tgVerified=tgInit&&!previewMode?await verifyTelegramInitData(tgInit,this.env?.TELEGRAM_BOT_TOKEN):null;
    const miniApp=previewMode?{verified:false,previewMode:true,reason:"Disabled in preview mode"}:tgVerified?{verified:Boolean(tgVerified.valid),previewMode:false,reason:tgVerified.reason,user:tgVerified.user??null}:{verified:false,previewMode:false,reason:"Standalone browser session"};
    if(!tgInit&&this.readSnapshot&&Date.now()-this.readSnapshot.at<15000&&Date.now()<(this.readSnapshot.payload.top10.registry.nextMarketExpiry??Infinity))return json(this.readSnapshot.payload);
    const status=this.get("status")??(previewMode?previewStatus:{state:"not yet scanned"});
    const prefetchedSnapshots=new Map();
    for(const r of this.sql.exec("SELECT mint,at,price,cap,liquidity FROM snapshots ORDER BY at DESC LIMIT 450")){
      if(!prefetchedSnapshots.has(r.mint))prefetchedSnapshots.set(r.mint,[]);
      prefetchedSnapshots.get(r.mint).push(r);
    }
    const events=[...this.sql.exec("SELECT payload FROM events ORDER BY observed DESC LIMIT 50")].map(r=>this.enrichDisplay(JSON.parse(r.payload),prefetchedSnapshots));
    const alerts=[...this.sql.exec("SELECT mint,kind,at,state FROM alerts ORDER BY at DESC LIMIT 20")];
    // Grouped mints are cached by the guard. Reuse their descriptive results
    // too, or every dashboard miss still fans out to twenty history reads.
    const trackedAt=Date.now();
    const reuseTracked=this.readGuard?.installed&&this.trackedCache&&trackedAt-this.trackedCache.at<60000;
    const tracked=reuseTracked?this.trackedCache.rows:[...this.sql.exec("SELECT mint,COUNT(*) AS n FROM snapshots GROUP BY mint HAVING COUNT(*)>=2 ORDER BY MAX(at) DESC LIMIT 20")].map(x=>({mint:x.mint,...outcome([...this.sql.exec("SELECT price,at FROM snapshots WHERE mint=? ORDER BY at",x.mint)])}));
    if(!reuseTracked&&this.readGuard?.installed)this.trackedCache={at:trackedAt,rows:tracked};
    const evmEvents=Object.keys(CHAINS).flatMap(chain=>[...this.sql.exec("SELECT payload FROM evm_pools WHERE network=? ORDER BY observed DESC LIMIT 30",chain)].map(r=>evmDisplay(this.withPublicSocial(JSON.parse(r.payload)))));
    const networkStatus={solana:status,bsc:this.get("evm_status_bsc"),ethereum:this.get("evm_status_ethereum")};
    const stats={solana:discoveryStats(events.filter(e=>e.kind==="create"),"token"),bsc:discoveryStats(evmEvents.filter(e=>e.network==="bsc"),"pool"),ethereum:discoveryStats(evmEvents.filter(e=>e.network==="ethereum"),"pool")};
    const discoveryIntelligence=chainCoverage(networkStatus,stats);
    const delivery=[...this.sql.exec("SELECT at,state FROM alerts WHERE mint IN (?,?,?) AND kind=?","v9-private-delivery","v8-private-delivery","v71-private-delivery","release-check")][0]??null;
    const providerHealth=this.providerHealth();
    const webhookInfoState=this.get("telegram_webhook_info")??null;
    const providersMatrix=buildProviderMatrix(this.env,providerHealth,{heliusRetryAt:this.get("helius_retry_at"),alchemyRetryAt:this.get("alchemy_solana_retry_at"),telegram:{...(this.get("telegram_status")??{}),webhookActive:Boolean(webhookInfoState?.active)},telegramRetryAt:this.get("telegram_retry_at")});
    const outboxStats=[...this.sql.exec("SELECT status,COUNT(*) AS n FROM alert_outbox GROUP BY status")];
    const telegramState=previewMode?previewTelegram:{...(this.get("telegram_status")??{state:"pending"}),webhookInfo:webhookInfoState,webhookDiagnostics:this.webhookDiag,latency:this.telegramLatencyStats(),inbox:this.tgInboxStats(),outbox:Object.fromEntries(outboxStats.map(r=>[r.status,r.n]))};
    const top10Result=this.top10();
    const alphaSummary=this.alphaOutcomeSummary(discoveryIntelligence);
    const outcomeRows=[...this.sql.exec("SELECT k,minutes,at,payload FROM alpha_outcomes ORDER BY at DESC LIMIT 300")].map(r=>{const o=JSON.parse(r.payload);const ret=Number(o.returnPct);const outcome=o.status==="removed"||o.status==="quarantined"?o.status:o.status==="observed"?(Number.isFinite(ret)?(ret>=20?"win":ret<=-25?"loss":"flat"):"flat"):null;return outcome?{key:r.k,minutes:r.minutes,checkedAt:r.at,score:o.score??50,outcome}:null;}).filter(Boolean);
    const priorHybrid=this.get("hybrid_intelligence_state");
    const infraState={...this.infra.status(),bitget:bitgetUsage(this),coverageLeft:this.infra.coverageLeft??null,commandDepth:this.infra.commandDepth??0};
    const hybridIntelligence=buildHybridIntelligenceSummary({candidates:top10Result.allCandidates??[],outcomes:outcomeRows,telemetry:{providerMatrix:providersMatrix,infrastructure:infraState,stageTelemetry:top10Result.registry?.stageTelemetry,telegram:telegramState},priorState:priorHybrid});
    if(this.infra.canResearch()&&(!priorHybrid||hybridIntelligence.validation.promoted||hybridIntelligence.validation.rollbackTriggered||Date.now()-(Date.parse(priorHybrid.updatedAt??"")||0)>=1800000)){
      this.put("hybrid_intelligence_state",{welford:hybridIntelligence.anomalies.welford,validation:hybridIntelligence.validation,updatedAt:hybridIntelligence.updatedAt});
    }
    const aiGateway=aiGatewayStatus(this.env,this.get("ai_gateway_usage"));
    const nextAlarmVal=previewMode?null:await this.ctx.storage.getAlarm?.()??null;
    const covMaint=this.get("coverage_v71");
    const schedulerMeta={actualStartAt:this.schedulerState?.actualStartAt??null,actualEndAt:this.schedulerState?.actualEndAt??null,schedulerLagMs:this.schedulerState?.schedulerLagMs??null,lastMarketIngestionAt:covMaint?.lastMarketIngestionAt??null,skippedSlotsCount:this.skippedSlots?.length??0,clocks:this.schedulerState?.clocks??null};
    const refreshSchedule=buildRefreshSchedule({previewMode,now:Date.now(),nextAlarm:nextAlarmVal,status,top10:top10Result,networkStatus,infrastructure:infraState,activeFreshness:top10Result.registry?.activeFreshness??null,scheduler:schedulerMeta});
    const announcementsPublic=listPublishedAnnouncements(this.ctx.storage.sql,3);
    const payload={version:"v9",release:BUILD_RELEASE,previewMode,miniApp,delivery,nextAlarm:nextAlarmVal,refreshSchedule,scheduler:schedulerMeta,announcementsPublic,status,events,evmEvents,infrastructure:infraState,activeFreshness:top10Result.registry?.activeFreshness??null,identityResolution:top10Result.registry?.identityResolution??null,recovery:this.recoveryState(),discoveryIntelligence,eventDiscovery:{bsc:this.get("evm_event_status_bsc"),ethereum:this.get("evm_event_status_ethereum")},top10:top10Result,alphaOutcomes:alphaSummary,hybridIntelligence,aiGateway,top10History:(this.get("top10_history")??[]).slice(0,10),top10LiveHistory:(this.get("top10_live_history")??[]).slice(0,10),networkStatus,publicSocialStatus:this.get("public_social_status"),profileDiscoveryStatus:this.get("profile_discovery_status"),providerHealth,providersMatrix,alerts,tracked,queueDepth:[...this.sql.exec("SELECT COUNT(*) AS n FROM research_queue")][0].n,solQuote:this.get("sol_quote"),research:this.get("lab_evaluation"),alertMode:this.settings().alertMode,estimatedCreditBudget:this.get("credit_budget"),telegram:telegramState,coverage:previewMode?"Preview mode: scheduled background jobs and Telegram delivery are disabled. Unavailable live data is shown without fabrication.":"GemRadar V9 independent hybrid intelligence + PumpPortal, Helius/Alchemy RPC, Bitget Web3 & GoPlus multi-chain research; external AI disabled by default."};
    if(!tgInit)this.readSnapshot={at:Date.now(),payload};
    return json(payload);
  }
}

export default {
  async fetch(req,env){const p=new URL(req.url).pathname;
    if(p==="/api/telegram/webhook"&&req.method==="POST"){const raw=await req.text();return env.RADAR.get(env.RADAR.idFromName("solana")).fetch("https://internal/telegram/webhook",{method:"POST",headers:req.headers,body:raw});}
    if(p==="/api/miniapp/verify"&&req.method==="POST"){const raw=await req.text();return env.RADAR.get(env.RADAR.idFromName("solana")).fetch("https://internal/miniapp/verify",{method:"POST",headers:req.headers,body:raw});}
    if(p==="/api/admin/export"&&(req.method==="GET"||req.method==="POST")){return env.RADAR.get(env.RADAR.idFromName("solana")).fetch("https://internal/admin/export",{method:req.method,headers:req.headers});}
    if(p==="/api/admin/import"&&req.method==="POST"){const raw=await req.text();const q=new URL(req.url).search;return env.RADAR.get(env.RADAR.idFromName("solana")).fetch("https://internal/admin/import"+q,{method:"POST",headers:req.headers,body:raw});}
    if(p==="/api/admin/session"&&req.method==="POST"){const raw=await req.text();return env.RADAR.get(env.RADAR.idFromName("solana")).fetch("https://internal/admin/session",{method:"POST",headers:req.headers,body:raw});}
    if(p==="/api/admin/logout"&&req.method==="POST"){return env.RADAR.get(env.RADAR.idFromName("solana")).fetch("https://internal/admin/logout",{method:"POST",headers:req.headers});}
    if(p.startsWith("/api/admin/announcements")&&(req.method==="GET"||req.method==="POST")){const raw=req.method==="POST"?await req.text():undefined;const innerPath=p.slice("/api".length);return env.RADAR.get(env.RADAR.idFromName("solana")).fetch("https://internal"+innerPath,{method:req.method,headers:req.headers,...(raw!==undefined?{body:raw}:{})});}
    if(p==="/api/ai/advisory"&&req.method==="POST"){const raw=await req.text();return env.RADAR.get(env.RADAR.idFromName("solana")).fetch("https://internal/ai/advisory",{method:"POST",headers:req.headers,body:raw});}
    if(req.method!=="GET")return new Response("Method not allowed",{status:405});if(p==="/")return new Response(page,{headers:{"Content-Type":"text/html;charset=utf-8","Cache-Control":"no-store"}});if(["/api/markets","/api/feed","/api/v1/feed","/api/v1/markets"].includes(p)){const q=new URL(req.url).search;const fwd=new Headers();const inm=req.headers.get("If-None-Match");if(inm)fwd.set("If-None-Match",inm);return env.RADAR.get(env.RADAR.idFromName("solana")).fetch("https://internal/markets"+q,{headers:fwd});}if(["/api/candles","/api/v1/candles"].includes(p)){const q=new URL(req.url).search;return env.RADAR.get(env.RADAR.idFromName("solana")).fetch("https://internal/candles"+q);}if(["/api/lookup","/api/search","/api/v1/lookup","/api/v1/search"].includes(p)){const q=new URL(req.url).search;return env.RADAR.get(env.RADAR.idFromName("solana")).fetch("https://internal/lookup"+q);}if(["/api/radar","/api/v1/radar"].includes(p)){return env.RADAR.get(env.RADAR.idFromName("solana")).fetch("https://internal/radar");}if(["/api/token","/api/v1/token"].includes(p)){return env.RADAR.get(env.RADAR.idFromName("solana")).fetch("https://internal/token");}if(p==="/api/news"){return env.RADAR.get(env.RADAR.idFromName("solana")).fetch("https://internal/news");}if(p==="/api/snapshot"||p==="/api/v1/snapshot"){const fwd=new Headers();const inm=req.headers.get("If-None-Match");if(inm)fwd.set("If-None-Match",inm);return env.RADAR.get(env.RADAR.idFromName("solana")).fetch("https://internal/snapshot",{headers:fwd});}if(p==="/api/events"||p==="/health"){const fwdHeaders=new Headers();const tg=req.headers.get("X-Telegram-Init-Data");if(tg)fwdHeaders.set("X-Telegram-Init-Data",tg);return env.RADAR.get(env.RADAR.idFromName("solana")).fetch("https://internal/state",{headers:fwdHeaders});}return new Response("Not found",{status:404});},
  async scheduled(event,env,ctx){if(env?.PREVIEW_MODE)return;const result=await env.RADAR.get(env.RADAR.idFromName("solana")).fetch("https://internal/tick",{method:"POST"});if(!result.ok)throw Error("Scheduled tick failed");const tick=await result.json();console.log(JSON.stringify({...runtimeEvidence(tick,BUILD_RELEASE),infrastructure:tick.infrastructure??null}));}
};

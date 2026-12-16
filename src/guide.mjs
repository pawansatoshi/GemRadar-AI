export const TOPICS={
  "start": {
    "title": "Start here / कैसे इस्तेमाल करें",
    "body": "1. Open New Tokens to see raw discoveries. These are NOT recommendations.\n2. Open Momentum for candidates that passed the preliminary research filter. Find Gems is the stricter independently corroborated utility list.\n3. Tap View, then Refresh research if data is old. Check the exact mint, price timestamp, liquidity, holder concentration and risk flags.\n4. Add to Watchlist and compare repeated observations. No result is a valid outcome; do not force a trade.\n5. Open Settings > Test notification to test delivery. Automatic alerts are enabled only when allowed by your settings and a candidate qualifies."
  },
  "best": {
    "title": "How candidates qualify / पहचान कैसे होती है",
    "body": "Pre-DEX: confirmed event within 60 minutes; mint and freeze authorities revoked; reconciled top 10 owner addresses <=20% of supply; creator <=5%; estimated value $3k-$20k; curve 10-85%; real reserves >=$500; observed curve momentum >=10%; no recorded material risk flag. Fresh evidence required.\nDEX: observed cap $5k-$150k; liquidity >=$5k; 5m volume >=$2k; >=20 buys; buys at least 1.5x sells (minimum denominator 1); price change >=5%, plus the common chain/holder gates.\nRanking is a rule-based screening heuristic, NOT a probability of profit. Insider, sniper, bundler and identity evidence can remain unknown. Strict utility alerts require independent verification, which is not yet supplied automatically."
  },
  "risk": {
    "title": "Security / जोखिम कैसे जांचें",
    "body": "Verify the exact mint using Solscan and the official project sources, not its name. Check mint/freeze authorities, owner holdings, creator holdings, liquidity and risk flags. A green check covers only that specific check. Unknown or stale means not verified. Evidence coverage measures information completeness, not safety. Even a qualified candidate can lose its entire value. Beware fake social accounts, price manipulation and thin liquidity. Never share a seed phrase or private key."
  },
  "trade": {
    "title": "Trade workflow / ट्रेड कैसे समझें",
    "body": "GemRadar does NOT place trades. For educational paper-trade practice, record a hypothetical entry, target exit, adverse exit and maximum acceptable loss. Use the calculator to compare scenarios. For any independent manual transaction, inspect the exact mint in your own wallet, review a fresh executable quote including fees, slippage and price impact, and verify the receiving asset before signing. Bitget, Pump.fun and DEX links open external services; links are not endorsements. A quoted target or historical high may never be reached. Stop orders may fail in illiquid markets."
  },
  "profit": {
    "title": "Profit & loss / मुनाफा कैसे निकालें",
    "body": "Gross change = (exit price / entry price - 1) × 100. Net P/L = estimated sale proceeds minus initial budget, after estimated buy/sell costs. Use the calculator with your own hypothetical prices and costs. Example: $20 budget, entry $0.000010, exit $0.000012, no costs = $4 gross gain. With $0.20 buy cost and $0.20 sell cost, estimated net gain is $3.56. Actual realized results require executed fills, network fees, taxes and price impact; a loss is also possible."
  },
  "history": {
    "title": "Price history / Low, High और Growth",
    "body": "Observed low/high come only from stored comparable venue samples. Two or more samples are required; they are not lifetime ATL/ATH. Growth from low = (last / low - 1) × 100. Below high = (1 - last / high) × 100. Neither measures your personal P/L. Cached price is historical, not an executable quote. A previous high does not predict a recovery."
  },
  "alerts": {
    "title": "Alerts & troubleshooting / अलर्ट",
    "body": "Settings: Alerts on/off, pause/resume, Verified only or Qualified research. Qualified research includes high-risk preliminary momentum; strict utility needs independent evidence. Test notification verifies a test message only, not live candidate delivery. When no candidate qualifies, silence is intentional. Alerts are capped at 3 per hour with duplicate protection. Check Status for last scan, queue and provider health. Refresh queues research for known active mints; it is not an instant live quote. Coverage is sampled."
  }
};
export function calculatePlan(budget,entry,exit,buyCost=0,sellCost=0){
 const a=[budget,entry,exit,buyCost,sellCost];if(a.some(x=>typeof x!=="number"||!Number.isFinite(x))||budget<=0||entry<=0||exit<0||buyCost<0||sellCost<0||buyCost>=budget)return null;
 const units=(budget-buyCost)/entry,proceeds=units*exit-sellCost,net=proceeds-budget,breakEven=(budget+sellCost)/units;
 if([units,proceeds,net,breakEven].some(x=>!Number.isFinite(x)))return null;
 return {units,proceeds,net,returnPct:100*net/budget,breakEven,grossPct:100*(exit/entry-1)};
}
export function helpKeyboard(){return {inline_keyboard:[...Object.entries(TOPICS).map(([k,v])=>[{text:v.title.split(" / ")[0],callback_data:"/help "+k}]),[{text:"P/L Calculator",callback_data:"/calc"},{text:"Website guide",url:"https://gemradar-ai.vercel.app/?view=help"}],[{text:"Home",callback_data:"/start"}]]};}
export function calcText(r){return ["Hypothetical P/L (USD)","Estimated units: "+r.units.toLocaleString("en-US",{maximumSignificantDigits:8}),"Net proceeds: $"+r.proceeds.toFixed(2),"Net P/L: $"+r.net.toFixed(2),"Return: "+r.returnPct.toFixed(2)+"%","Break-even price: $"+r.breakEven.toLocaleString("en-US",{maximumSignificantDigits:8,useGrouping:false}),"Estimates only; no execution, taxes or variable slippage modeled."].join("\n");}

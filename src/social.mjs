// Project-provided claims, never identity verification. No server fetches to project URLs.
export function safeClaim(raw){
 if(typeof raw!=="string"||raw.length>500)return null;
 try{const u=new URL(raw);const host=u.hostname.toLowerCase();if(u.protocol!=="https:"||u.username||u.password||u.port||!host.includes(".")||/^\d|^\[|\.local$|\.internal$|\.localhost$/.test(host))return null;return u.href;}catch{return null;}
}
function classify(raw){
 const url=safeClaim(raw);if(!url)return null;const u=new URL(url),h=u.hostname.toLowerCase().replace(/^www\./,"");
 if(["x.com","twitter.com"].includes(h)){if(!/^\/[A-Za-z0-9_]{1,15}\/?$/.test(u.pathname)||["home","search","intent","share","explore","i"].includes(u.pathname.split("/")[1].toLowerCase()))return null;return ["x",url];}
 if(["t.me","telegram.me"].includes(h)){if(!/^\/(?:[A-Za-z0-9_]{4,32}|\+[A-Za-z0-9_-]{8,})\/?$/.test(u.pathname)||["share","proxy","socks","login"].includes(u.pathname.split("/")[1].toLowerCase()))return null;return ["telegram",url];}
 if(["discord.gg","discord.com","discordapp.com"].includes(h))return u.pathname.length>1?["discord",url]:null;
 if(["youtube.com","youtu.be","instagram.com","reddit.com","github.com","medium.com","tiktok.com","facebook.com","linkedin.com"].includes(h))return u.pathname.length>1?["other",url]:null;
 return ["website",url];
}
function socialURL(row){
 if(typeof row==="string")return row;
 if(typeof row?.url==="string"&&row.url)return row.url;
 const p=String(row?.platform??row?.type??"").toLowerCase(),handle=String(row?.handle??"").replace(/^@/,"");
 if(!/^[A-Za-z0-9_]{1,32}$/.test(handle))return null;
 return ["x","twitter"].includes(p)?"https://x.com/"+handle:["telegram","tg"].includes(p)?"https://t.me/"+handle:null;
}
export function socialProfile(e){
 const result={website:null,x:null,telegram:null,discord:null,other:null,verified:false,sources:{},sourceMatches:{},conflicts:[],checkedAt:e.checkedAt??null};
 function collect(values,source){for(const v of values){const c=classify(socialURL(v));if(c){const [k,url]=c;if(!result[k]){result[k]=url;result.sources[k]=source;}if(result[k]===url){result.sourceMatches[k]=[...new Set([...(result.sourceMatches[k]??[]),source])];}else if(!result.conflicts.includes(k))result.conflicts.push(k);}}}
 const j=e.socialEvidence??{},m=e.market?.socialClaims??{},md=e.metadataClaims??{};
 collect([...(m.websites??[]),...(m.socials??[])],"DEX Screener exact mint");
 collect(md.links??[],"Mint metadata");
 collect(e.metadataJsonClaims?.links??[],"Mint-bound public IPFS metadata");
 collect(e.publicSocial?.links??[],"DEX Screener public token profile");
 collect(e.providerSocial?.links??[],"Jupiter token metadata");
 collect([...(e.liveMarket?.socialClaims?.websites??[]),...(e.liveMarket?.socialClaims?.socials??[])],"DEX Screener pair metadata");
 collect([j.website,j.x,j.telegram,j.discord,j.other].filter(Boolean),"Stored project claim");
 result.availableCount=["website","x","telegram","discord","other"].filter(k=>result[k]).length;
 return result;
}
export function socialRows(e){
 const p=socialProfile(e),labels={website:"Website (claim)",x:"X (claim)",telegram:"Telegram (claim)",discord:"Discord (claim)",other:"Other social (claim)"};
 return Object.entries(labels).filter(([k])=>p[k]).map(([k,text])=>({text,url:p[k]}));
}

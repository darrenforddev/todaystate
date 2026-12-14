"use client";
import { useState, useEffect } from "react";
import { land } from "./land21";

export const hubs=[
 {name:"London",zone:"Europe/London",lon:-.13,lat:51.51,dx:-46,dy:-25},
 {name:"New York",zone:"America/New_York",lon:-74,lat:40.71,dx:-2,dy:32},
 {name:"Hong Kong",zone:"Asia/Hong_Kong",lon:114.17,lat:22.32,dx:32,dy:32},
 {name:"Tokyo",zone:"Asia/Tokyo",lon:139.69,lat:35.69,dx:24,dy:-16},
 {name:"Mumbai",zone:"Asia/Kolkata",lon:72.88,lat:19.08,dx:-20,dy:28},
 {name:"Sydney",zone:"Australia/Sydney",lon:151.21,lat:-33.87,dx:-5,dy:27},
 {name:"São Paulo",zone:"America/Sao_Paulo",lon:-46.63,lat:-23.55,dx:-13,dy:27},
 {name:"Johannesburg",zone:"Africa/Johannesburg",lon:28.05,lat:-26.2,dx:0,dy:28},
 {name:"Singapore",zone:"Asia/Singapore",lon:103.85,lat:1.29,dx:4,dy:31},
 {name:"Frankfurt",zone:"Europe/Berlin",lon:8.68,lat:50.11,dx:47,dy:-10},
 {name:"Paris",zone:"Europe/Paris",lon:2.35,lat:48.85,dx:-21,dy:22},
 {name:"Dubai",zone:"Asia/Dubai",lon:55.27,lat:25.2,dx:-30,dy:4},
 {name:"Toronto",zone:"America/Toronto",lon:-79.38,lat:43.65,dx:-40,dy:-18}
];
const names=["S&P 500","FTSE 100","Nikkei 225","Euro Stoxx 50","Nifty 50","SSE Composite"];
const links=[
 [1,0,86,228,850],[0,3,54,147,386],[0,4,32,112,273],[2,1,29,235,954],
 [3,2,48,150,320],[2,5,30,68,311],[4,2,16,35,146],[1,6,28,69,206],
 [7,0,21,54,182],[5,3,19,84,174],[6,7,14,46,135],[0,2,39,81,280],
 [1,12,46,132,470],[12,9,34,177,370],[9,11,59,161,505],[11,4,50,141,394],
 [4,8,27,80,318],[8,5,42,74,268],[8,3,31,96,272],[2,8,51,128,404],
 [10,1,44,159,671],[7,10,25,94,371],[9,10,20,63,175],[11,7,23,82,210],[12,6,11,65,220]
];
const xy=(i:number)=>[(180+hubs[i].lon)*2.5,(83-hubs[i].lat)*2.5];
export function balances(h:number,p:number){
 const routes=links.filter(r=>r[0]===h||r[1]===h).map(r=>({inbound:r[1]===h,other:r[0]===h?r[1]:r[0],amount:r[p+2]})).sort((a,b)=>b.amount-a.amount);
 const incoming=routes.reduce((s,r)=>s+(r.inbound?r.amount:0),0);
 const outgoing=routes.reduce((s,r)=>s+(!r.inbound?r.amount:0),0);
 return {routes,incoming,outgoing,net:incoming-outgoing};
}
type HubProps={hub:number;choose:(id:number)=>void};
const schedules=[[[480,990]],[[570,960]],[[570,720],[780,960]],[[540,690],[750,930]]];
export function session(i:number,time:number){
 const parts=new Intl.DateTimeFormat("en-GB",{weekday:"short",hour:"2-digit",minute:"2-digit",hourCycle:"h23",timeZone:hubs[i].zone}).formatToParts(time);
 const get=(key:string)=>parts.find(x=>x.type===key)?.value||"";
 const min=Number(get("hour"))*60+Number(get("minute")),day=get("weekday"),ranges=schedules[i];
 const hm=(n:number)=>String(Math.floor(n/60)).padStart(2,"0")+":"+String(n%60).padStart(2,"0");
 const active=ranges.find(([a,b])=>min>=a&&min<b);
 const next=ranges.find(([a])=>min<a);
 if(day==="Sat"||day==="Sun"||(!active&&!next))return {open:false,label:"Closed · "+(["Fri","Sat","Sun"].includes(day)?"Mon ":"tomorrow ")+hm(ranges[0][0])};
 if(active)return {open:true,label:"Open · until "+hm(active[1])};
 return {open:false,label:(min>=ranges[0][1]?"Break":"Closed")+" · "+hm(next![0])};
}
export function Clocks({hub,choose}:HubProps){
 const [time,setTime]=useState<number|null>(null);
 useEffect(()=>{const sync=()=>setTime(Date.now());sync();const id=window.setInterval(sync,5000);return ()=>window.clearInterval(id)},[]);
 return <><div className="yc-clocks" aria-label="Estimated weekday exchange sessions">{[0,1,3,2].map(i=>{
 const h=hubs[i],s=time===null?null:session(i,time);
 const fmt=(options:Intl.DateTimeFormatOptions)=>time===null?"—":new Intl.DateTimeFormat("en-GB",{...options,timeZone:h.zone}).format(time);
 return <button key={i} aria-pressed={i===hub} onClick={()=>choose(i)}><span>{h.name} <small>{fmt({weekday:"short",day:"numeric",month:"short"})}</small></span><b>{fmt({hour:"2-digit",minute:"2-digit",hourCycle:"h23"})}</b><small style={{color:s?.open?"#80e7ca":"#ecc699"}}>{s?.label??"Checking clock…"}</small></button>})}</div>
 <div className="z-hours">Estimated regular sessions · Local times · Holidays, auctions and early closures excluded</div></>
}
export function Ribbon({values,select}:{values:number[];select:(n:number)=>void}){
 return <div className="yc-tape" aria-label="Simulated index returns">{names.map((l,i)=>{
 const v=values[i],color=v>=0?"#81e6c6":"#ff9586";
 const pts=Array.from({length:20},(_,j)=>v*j/19+(j&&j!==19?.32*Math.sin(j*1.7+i)+.16*Math.cos(j*.7+i):0));
 const lo=Math.min(...pts),hi=Math.max(...pts);
 return <button key={l} onClick={()=>select(i)} title={'Explore '+l+' region in the heatmap'}><span>{l}</span><b style={{color}}>{v>0?"+":""}{v.toFixed(2)}%</b><svg viewBox="0 0 110 30" aria-hidden="true"><polyline fill="none" stroke={color} strokeWidth="2.1" points={pts.map((p,j)=>j*5.7+','+(27-24*(p-lo)/(hi-lo||1))).join(' ')}/></svg></button>
 })}</div>
}
const profiles:[string,string,string,number,number,number[]][]=[
 ["United Kingdom","FTSE 100","GBP",51.8,2.6,[.38,-.67,1.32]],
 ["United States","S&P 500","USD",52.3,3.1,[1.24,2.75,-2.32]],
 ["Hong Kong","Hang Seng","HKD",49.7,1.7,[.62,-1.4,1.3]],
 ["Japan","Nikkei 225","JPY",50.4,2.8,[-.63,1.24,-1.26]],
 ["India","Nifty 50","INR",56.8,4.1,[1.63,2.4,3.52]],
 ["Australia","ASX 200","AUD",50.2,2.9,[.28,-.3,1.21]],
 ["Brazil","Ibovespa","BRL",48.6,4.8,[-.42,1.36,-3.41]],
 ["South Africa","JSE All Share","ZAR",49.3,4.2,[.74,-.8,1.15]],
 ["Singapore","Straits Times","SGD",52.1,2.1,[.93,1.33,-.34]],
 ["Germany","DAX","EUR",48.9,2.4,[.81,1.84,-.67]],
 ["France","CAC 40","EUR",49.2,2.2,[.53,1.29,-.13]],
 ["United Arab Emirates","DFM General","AED",54.2,2.7,[.37,.85,2.13]],
 ["Canada","S&P/TSX","CAD",51.2,2.2,[.56,-.94,1.89]]
];
const marketLocs:[number,number,number,number][]=[
 [-98,38,-48,38],[-.13,51.51,-53,-27],[139.69,35.69,46,-23],[14.5,51,57,-22],[72.88,19.08,-35,35],[121.5,31.2,-43,-22],[-108,59,-44,-19],[-46.63,-23.55,-18,32],[151.21,-33.87,-40,32],[126.98,37.56,-23,-43],[121.56,25.03,39,31],[8.54,47.37,23,38]
];
const gbp=(n:number)=>n.toLocaleString("en-GB",{style:"currency",currency:"GBP",maximumFractionDigits:0});
const percent=(n:number)=>(n>0?"+":"")+n.toFixed(2)+"%";
const netText=(n:number)=>(n<0?"−":n>0?"+":"")+"£"+Math.abs(n)+"m";
type Settings=HubProps&{period:number;exposure:boolean;amounts:number[];markets:string[];values:number[];focus:number;select:(i:number)=>void};
export function Atlas({hub,choose,period,exposure,amounts,markets,values,focus,select,toggle,expand,full}:Settings&{toggle:()=>void;expand:()=>void;full:boolean}){
 const [filter,setFilter]=useState(false),[pause,setPause]=useState(false);
 const amountsTotal=amounts.reduce((a,b)=>a+b,0);
 const points=exposure?marketLocs.map(([lon,lat,dx,dy],i)=>({lon,lat,dx,dy,name:markets[i]})):hubs;
 const selected=exposure?focus:hub;
 const vols=points.map((_,i)=>{if(exposure)return amounts[i];const b=balances(i,period);return b.incoming+b.outgoing});
 const maxVol=Math.max(1,...vols);
 const total=exposure?amountsTotal:links.reduce((a,r)=>a+r[period+2],0);
 const pick=exposure?select:choose;
 const ranking=points.map((_,i)=>({i,v:exposure?values[i]*amounts[i]/100:balances(i,period).net})).sort((a,b)=>b.v-a.v);
 const label=(n:number)=>exposure?gbp(n):netText(n);
 const stats=exposure?[
  ["Total invested",gbp(total)],["Portfolio move",gbp(ranking.reduce((a,b)=>a+b.v,0))],["Largest weight",total?points[vols.indexOf(maxVol)].name+" · "+(100*maxVol/total).toFixed(1)+"%":"No holdings"]
 ]:[["Total transfers","£"+total.toLocaleString("en-GB")+"m"],["Largest net inflow",points[ranking[0].i].name+" "+label(ranking[0].v)],["Largest net outflow",points[ranking[ranking.length-1].i].name+" "+label(ranking[ranking.length-1].v)]];
 return <><div className="mc-sub"><h3>{exposure?"Portfolio exposure":"Global capital flows"}</h3>
 <div className="mc-actions"><button onClick={toggle} aria-pressed={exposure}>{exposure?"Capital flows":"Exposure"}</button>
 {!exposure&&<><button onClick={()=>setFilter(!filter)} aria-pressed={filter}>{filter?"All routes":"Isolate city"}</button><button onClick={()=>setPause(!pause)}>{pause?"Resume":"Pause"}</button></>}
 <button onClick={expand}>{full?"Exit map":"Expand ↗"}</button></div></div>
 <div className="z-meta">{exposure?amounts.filter(v=>v>0).length+" of 12 markets held · Representative locations":hubs.length+" centres · "+links.length+" routes · Network totals"}</div>
 <div className="z-summary">{stats.map(([name,value])=><div key={name}><small>{name}</small><b>{value}</b></div>)}</div>
 <div className="yc-scroll"><svg className={'yc-map'+(pause?' yc-stop':'')} viewBox="0 0 900 362" role="group" aria-label={exposure?"Geographic portfolio weights":"Global routes and financial centres"}>
 <defs><pattern id="ycGrid" width="37.5" height="37.5" patternUnits="userSpaceOnUse"><path d="M0 37.5V0H37.5" fill="none" stroke="#464259" strokeWidth=".65"/></pattern>
 <pattern id="ycLand" width="5" height="5" patternUnits="userSpaceOnUse"><rect width="5" height="5" fill="#302e45"/><circle cx="2" cy="2" r=".9" fill="#57536a"/></pattern>
 {["#7bf9d7","#ff9955","#c5bbff"].map((c,i)=><radialGradient key={i} id={"glowZ"+i}><stop stopColor={c} stopOpacity=".88"/><stop offset="1" stopColor={c} stopOpacity="0"/></radialGradient>)}</defs>
 <rect width="900" height="362" fill="url(#ycGrid)"/><path d={land} fill="url(#ycLand)" stroke="#6c6580" strokeWidth=".7" fillRule="evenodd"/>
 {!exposure&&links.map(([a,b,...amount],i)=>{
 const active=a===hub||b===hub;if(!active&&filter)return null;
 const [x,y]=xy(a),[u,v]=xy(b),cx=(x+u)/2,cy=Math.max(-36,Math.min(y,v)-Math.min(135,Math.abs(x-u)*.27+13));
 const d='M'+x+' '+y+' Q'+cx+' '+cy+' '+u+' '+v;
 const stroke=active?(b===hub?"#76f6d0":"#ff985f"):"#afa3ff",scale=amount[period]/[86,235,954][period],width=1+scale*2.4;
 const angle=Math.atan2(v-y,u-x)*180/Math.PI;
 return <g key={i} opacity={active?1:.31}><title>{hubs[a].name+" → "+hubs[b].name+" · £"+amount[period]+"m"}</title>
 <path d={d} fill="none" stroke={stroke} strokeWidth={width} opacity=".77"/>
 <path className="yc-stream" d={d} stroke={stroke} strokeWidth={width+1.2} fill="none" strokeDasharray='2 38' strokeLinecap="round" style={{animationDuration:(2.1-scale*1.3)+'s',strokeDashoffset:0}}/>
 <path d="M-6 -4L6 0L-6 4Z" fill={stroke} transform={'translate('+((x+2*cx+u)/4)+' '+((y+2*cy+v)/4)+') rotate('+angle+')'}/></g>})}
 {points.map((h,i)=>({h,i})).sort((a,b)=>Number(a.i===selected)-Number(b.i===selected)).map(({h,i})=>{
 const gx=(180+h.lon)*2.5,gy=(83-h.lat)*2.5,x=gx+(!exposure&&i===10?-8:0),y=gy+(!exposure&&i===10?10:0),weight=amountsTotal?100*amounts[i]/amountsTotal:0;
 const n=exposure?values[i]:balances(i,period).net,colour=n>0?0:n<0?1:2,fill=["#7bf9d7","#ff9955","#c5bbff"][colour];
 const r=exposure?Math.max(2,30*Math.sqrt(weight/100)):3+5*Math.sqrt(vols[i]/maxVol);
 const msg=exposure?weight.toFixed(1)+"%":netText(n);
 return <g key={h.name} tabIndex={0} role="button" aria-label={h.name+" "+msg} aria-pressed={selected===i} onClick={()=>pick(i)} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();pick(i)}}}>
 <title>{h.name+" · "+msg}</title>{!exposure&&i===10&&<path d={"M"+gx+" "+gy+"L"+x+" "+y} stroke="#fff5dd" strokeWidth="1.5"/>}<circle cx={x} cy={y} r={r+16} fill={'url(#glowZ'+colour+')'} opacity={selected===i?1:.54} pointerEvents="none"/>
 <circle className="z-target" pointerEvents="none" cx={x} cy={y} r={r+4} fill="transparent" stroke={selected===i?"#fff":"transparent"}/>
 <circle cx={x} cy={y} r={r} stroke={exposure?fill:"#10111a"} strokeWidth="1.5" fill={fill} fillOpacity={exposure?.53:1}/>
 <path d={'M'+x+' '+y+'l'+h.dx+' '+(h.dy-5)} stroke={fill} opacity=".64" pointerEvents="none"/>
 <text x={x+h.dx} y={y+h.dy} fill={selected===i?"#ffca91":"#fff8ed"} stroke="#10101b" paintOrder="stroke" strokeWidth="4" fontSize="13" fontWeight="bold" textAnchor="middle">{h.name}</text>
 {exposure&&<text x={x+h.dx} y={y+h.dy+13} textAnchor="middle" fontSize="12" fill={fill} stroke="#10101b" paintOrder="stroke" strokeWidth="3">{msg}</text>}</g>})}
 </svg></div><div className="yc-key"><span>{exposure?"Positive return":"↘ Inbound"}</span><span>{exposure?"Negative return":"↗ Outbound"}</span><span>{exposure?"Bubble size = allocation":"Node size = total flow"}</span><small>Simulated · Natural Earth</small></div>
 <div className="mc-actions yc-picks">{points.map((h,i)=><button key={i} aria-pressed={selected===i} onClick={()=>pick(i)}>{h.name}</button>)}</div></>
}
export function RouteDetail({hub,choose,period,exposure,amounts,markets,values,focus,select,edit}:Settings&{edit:()=>void}){
 const {routes,incoming,outgoing,net}=balances(hub,period);
 const [country,index,currency,pmi,cpi,moves]=profiles[hub],top=routes[0];
 const label=["1 day","1 week","1 month"][period];
 if(exposure){
 const total=amounts.reduce((a,b)=>a+b,0),impact=amounts.map((a,i)=>a*values[i]/100),change=impact.reduce((a,b)=>a+b,0);
 return <><span className="mc-tag">Portfolio · {label}</span><h3>{markets[focus]}</h3>
 <strong style={{color:impact[focus]<0?"#ff9955":"#7ee6c8"}}>{gbp(impact[focus])}</strong>
 <div className="mc-detail">Opening value <b>{gbp(amounts[focus])}</b></div><div className="mc-detail">Weight <b>{total?(amounts[focus]/total*100).toFixed(1)+"%":"—"}</b></div>
 <div className="mc-detail">Market change <b>{percent(values[focus])}</b></div>
 <div className="z-comment">Across all holdings, {gbp(total)} becomes {gbp(total+change)}. This example excludes fees and currency changes.</div>
 <button onClick={edit}>Edit holdings →</button><small>Largest effects · GBP</small>
 {impact.map((v,i)=>({v,i})).sort((a,b)=>Math.abs(b.v)-Math.abs(a.v)).slice(0,3).map(({v,i})=><button key={i} className="yc-route" onClick={()=>select(i)}>{markets[i]}<b>{gbp(v)}</b></button>)}</>
 }
 return <><span className="mc-tag">{country} · {currency} · {label}</span><h3>{hubs[hub].name}</h3>
 <strong style={{color:net<0?"#ff985f":"#81e6c6"}}>{netText(net)}</strong>
 <div className="yc-split"><div style={{width:100*incoming/(incoming+outgoing)+'%'}}/></div>
 <div className="mc-detail"><span>In £{incoming}m</span><span>Out £{outgoing}m</span></div>
 <div className="z-macro"><span>{index}<b>{percent(moves[period])}</b></span><span>PMI<b>{pmi.toFixed(1)}</b></span><span>CPI YoY<b>{cpi.toFixed(1)}%</b></span></div>
 <div className="z-comment"><small>MBIE · scenario</small><br/>{hubs[top.other].name} accounts for {Math.round(100*top.amount/(top.inbound?incoming:outgoing))}% of {top.inbound?"inflows":"outflows"}. {net*moves[period]<0?"The index and net flows point in opposite directions.":"The index and net flows move in the same direction."} PMI is {pmi>50?"above":"below"} 50.</div>
 <small>Largest routes first · select a destination</small>{routes.map(r=><button key={r.other} className="yc-route" onClick={()=>choose(r.other)}><span>{r.inbound?"From ":"To "}{hubs[r.other].name}</span><b style={{color:r.inbound?"#81e6c6":"#ff985f"}}>£{r.amount}m</b></button>)}</>
}
const stocks=["MSFT","NVDA","AAPL","GOOGL","AMZN","JPM","XOM","V","KO","HD","UNH","CAT"];
const sample=[[1.23,3.51,-.52,1.74,-1.41,.74,-2.23,.31,-.15,.87,-.92,1.5],[2.1,4.71,-1.09,3.22,.6,1.45,-3.04,.62,1.17,-1.3,-2.42,3.5],[-1.1,-5.4,2.61,-.52,-2.62,3.21,4.5,1.03,-1.71,-1.91,2.26,4.0]];
export function Equities({period}:{period:number}){
 const [stock,setStock]=useState(0),[sort,setSort]=useState(false);
 const sectors=["Software","Chips","Devices","Media","Retail","Banking","Energy","Payments","Beverages","Retail","Healthcare","Machinery"];
 const indices=stocks.map((_,i)=>i);
 const rank=indices.slice().sort((a,b)=>sample[period][b]-sample[period][a]);
 const avg=sample[period].reduce((a,b)=>a+b,0)/stocks.length;
 const gap=sample[period][stock]-avg;
 return <><div className="mc-sub"><h3>US equities · simulated returns</h3><button aria-pressed={sort} onClick={()=>setSort(!sort)}>Rank by return</button></div><div className="yc-stocks">{(sort?rank:indices).map(i=>{const s=stocks[i],n=sample[period][i];return <button key={s} aria-pressed={stock===i} onClick={()=>setStock(i)} style={{background:n>=0?'rgba(14,150,117,'+Math.min(.88,.25+n*.14)+')':'rgba(203,59,75,'+Math.min(.88,.25-n*.14)+')'}}><span>{s} <small>#{rank.indexOf(i)+1}</small></span><b>{n>0?"+":""}{n.toFixed(2)}%</b><small>{sectors[i]}</small></button>})}</div>
 <div className="mc-sub"><strong>{stocks[stock]}</strong>{sample.map((r,i)=><span key={i}>{["Day","Week","Month"][i]} {r[stock].toFixed(2)}%</span>)}</div><p>{stocks[stock]} ranks {rank.indexOf(stock)+1} of 12, {Math.abs(gap).toFixed(2)} percentage points {gap>=0?"above":"below"} the equal-weight average of {percent(avg)}. Example prices only.</p></>
}
export function Sentiment({values,flow}:{values:number[];flow:number[]}){
 const across=Math.round(values.filter(x=>x>0).length/values.length*100),mean=Math.round(Math.max(0,Math.min(100,50+15*values.reduce((a,b)=>a+b,0)/values.length))),risk=Math.round(50+50*flow.slice(0,3).reduce((a,b)=>a+b,0)/flow.reduce((a,b)=>a+Math.max(b,0),0));
 const score=Math.round((across+mean+risk)/3);
 return <><span className="mc-tag">Simulated sentiment</span><svg viewBox="0 0 240 138" role="img" aria-label={'Sentiment '+score+' out of 100'}><path d="M22 112A98 98 0 0 1 218 112" fill="none" stroke="#403955" strokeWidth="17"/><path d="M22 112A98 98 0 0 1 218 112" pathLength="100" strokeDasharray={score+" 100"} fill="none" stroke="#bcabff" strokeWidth="17"/><text x="120" y="99" fontSize="48" textAnchor="middle" fill="#fff6e9">{score}</text><text x="4" y="134" fill="#ffac96">Fear</text><text x="189" y="134" fill="#81e6c6">Greed</text></svg>
 <div className="mc-detail">Global breadth <b>{across}</b></div><div className="mc-detail">Momentum <b>{mean}</b></div><div className="mc-detail">Sector appetite <b>{risk}</b></div>
 <details><summary>How it works</summary>Equal average of the share of rising regions, mean regional return scaled by 15 around 50, and net flows to technology, industrials and finance as a share of inflows scaled by 50 around 50. Scores range from 0 to 100. Illustrative model.</details></>
}

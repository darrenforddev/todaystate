"use client";
import { useState, useEffect } from "react";
import { land } from "./land21";

export const hubs=[
 {name:"London",zone:"Europe/London",lon:-.13,lat:51.51,dx:0,dy:-20},
 {name:"New York",zone:"America/New_York",lon:-74,lat:40.71,dx:-7,dy:28},
 {name:"Hong Kong",zone:"Asia/Hong_Kong",lon:114.17,lat:22.32,dx:32,dy:32},
 {name:"Tokyo",zone:"Asia/Tokyo",lon:139.69,lat:35.69,dx:24,dy:-16},
 {name:"Mumbai",zone:"Asia/Kolkata",lon:72.88,lat:19.08,dx:-20,dy:28},
 {name:"Sydney",zone:"Australia/Sydney",lon:151.21,lat:-33.87,dx:-5,dy:27},
 {name:"São Paulo",zone:"America/Sao_Paulo",lon:-46.63,lat:-23.55,dx:-13,dy:27},
 {name:"Johannesburg",zone:"Africa/Johannesburg",lon:28.05,lat:-26.2,dx:0,dy:28}
];
const names=["S&P 500","FTSE 100","Nikkei 225","Euro Stoxx 50","Nifty 50","SSE Composite"];
const links=[
 [1,0,86,228,850],[0,3,54,147,386],[0,4,32,112,273],[2,1,29,235,954],
 [3,2,48,150,320],[2,5,30,68,311],[4,2,16,35,146],[1,6,28,69,206],
 [7,0,21,54,182],[5,3,19,84,174],[6,7,14,46,135],[0,2,39,81,280]
];
const xy=(i:number)=>[(180+hubs[i].lon)*2.5,(83-hubs[i].lat)*2.5];
export function balances(h:number,p:number){
 const routes=links.filter(r=>r[0]===h||r[1]===h).map(r=>({inbound:r[1]===h,other:r[0]===h?r[1]:r[0],amount:r[p+2]})).sort((a,b)=>b.amount-a.amount);
 const incoming=routes.reduce((s,r)=>s+(r.inbound?r.amount:0),0);
 const outgoing=routes.reduce((s,r)=>s+(!r.inbound?r.amount:0),0);
 return {routes,incoming,outgoing,net:incoming-outgoing};
}
type HubProps={hub:number;choose:(id:number)=>void};
export function Clocks({hub,choose}:HubProps){
 const [time,setTime]=useState<number|null>(null);
 useEffect(()=>{const sync=()=>setTime(Date.now());sync();const id=window.setInterval(sync,10000);return ()=>window.clearInterval(id)},[]);
 return <div className="yc-clocks" aria-label="Local city clocks, not exchange status">{[0,1,3,2].map(i=>{
 const h=hubs[i],fmt=(options:Intl.DateTimeFormatOptions)=>time===null?"—":new Intl.DateTimeFormat("en-GB",{...options,timeZone:h.zone}).format(time);
 return <button key={i} aria-pressed={i===hub} onClick={()=>choose(i)}><span>{h.name}</span><b>{fmt({hour:"2-digit",minute:"2-digit",hourCycle:"h23"})}</b><small>{fmt({weekday:"short",day:"numeric",month:"short"})}</small></button>})}</div>
}
export function Ribbon({values,select}:{values:number[];select:(n:number)=>void}){
 return <div className="yc-tape" aria-label="Simulated index returns">{names.map((l,i)=>{
 const v=values[i],color=v>=0?"#81e6c6":"#ff9586";
 const pts=Array.from({length:20},(_,j)=>v*j/19+(j&&j!==19?.32*Math.sin(j*1.7+i)+.16*Math.cos(j*.7+i):0));
 const lo=Math.min(...pts),hi=Math.max(...pts);
 return <button key={l} onClick={()=>select(i)} title={'Explore '+l+' region in the heatmap'}><span>{l}</span><b style={{color}}>{v>0?"+":""}{v.toFixed(2)}%</b><svg viewBox="0 0 110 30" aria-hidden="true"><polyline fill="none" stroke={color} strokeWidth="2.1" points={pts.map((p,j)=>j*5.7+','+(27-24*(p-lo)/(hi-lo||1))).join(' ')}/></svg></button>
 })}</div>
}
export function Atlas({hub,choose,period}:{period:number}&HubProps){
 const [filter,setFilter]=useState(false),[pause,setPause]=useState(false);
 return <><div className="mc-sub"><h3>Global capital flows</h3><div className="mc-actions"><button onClick={()=>setFilter(!filter)} aria-pressed={filter}>{filter?hubs[hub].name+" only":"Isolate city"}</button><button onClick={()=>setPause(!pause)}>{pause?"Resume":"Pause motion"}</button></div></div>
 <div className="yc-scroll"><svg className={'yc-map'+(pause?' yc-stop':'')} viewBox="0 0 900 362" role="group" aria-label="Select a financial centre. Mint flows arrive, orange flows depart.">
 <defs><pattern id="ycGrid" width="37.5" height="37.5" patternUnits="userSpaceOnUse"><path d="M0 37.5V0H37.5" fill="none" stroke="#464259" strokeWidth=".65"/></pattern>
 <pattern id="ycLand" width="5" height="5" patternUnits="userSpaceOnUse"><rect width="5" height="5" fill="#302e45"/><circle cx="2" cy="2" r=".9" fill="#57536a"/></pattern></defs>
 <rect width="900" height="362" fill="url(#ycGrid)"/><path d={land} fill="url(#ycLand)" stroke="#6c6580" strokeWidth=".7" fillRule="evenodd"/>
 {links.map(([a,b,...amounts],i)=>{
 const active=a===hub||b===hub;if(!active&&filter)return null;
 const [x,y]=xy(a),[u,v]=xy(b),cx=(x+u)/2,cy=Math.max(-35,Math.min(y,v)-Math.min(134,Math.abs(x-u)*.27+18));
 const d='M'+x+' '+y+' Q'+cx+' '+cy+' '+u+' '+v;
 const stroke=active?(b===hub?"#76f6d0":"#ff985f"):"#afa3ff",width=1+amounts[period]/[38,105,430][period];
 const angle=Math.atan2(v-y,u-x)*180/Math.PI;
 return <g key={i} opacity={active?1:.48}><title>{hubs[a].name+" → "+hubs[b].name+" · £"+amounts[period]+"m"}</title>
 <path d={d} fill="none" stroke={stroke} strokeWidth={width} opacity=".69"/>
 <path className="yc-stream" d={d} stroke={stroke} strokeWidth={width+1} fill="none" strokeDasharray="4 36" strokeLinecap="round"/>
 <path d="M-6 -4L6 0L-6 4Z" fill={stroke} transform={'translate('+((x+2*cx+u)/4)+' '+((y+2*cy+v)/4)+') rotate('+angle+')'}/></g>})}
 {hubs.map((h,i)=>{const [x,y]=xy(i);return <g key={h.name} transform={'translate('+x+' '+y+')'} tabIndex={0} role="button" aria-label={h.name} aria-pressed={hub===i} onClick={()=>choose(i)} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();choose(i)}}}>
 <circle r="14" fill="transparent" stroke={i===hub?"#ffe9b8":"transparent"}/><circle r={i===hub?7:4.5} stroke="#100e1e" strokeWidth="2" fill={i===hub?"#ff985f":"#f5eddb"}/>
 <text x={h.dx} y={h.dy} fill={i===hub?"#ffae79":"#fff8ed"} stroke="#10101b" paintOrder="stroke" strokeWidth="4" fontSize="15" fontWeight="bold" textAnchor="middle">{h.name}</text></g>})}
 </svg></div><div className="yc-key"><span>↘ Inbound</span><span>↗ Outbound</span><span>Other routes</span><small>Simulated GBP · Natural Earth</small></div>
 <div className="mc-actions yc-picks">{hubs.map((h,i)=><button key={i} aria-pressed={hub===i} onClick={()=>choose(i)}>{h.name}</button>)}</div></>
}
export function RouteDetail({hub,choose,period}:{period:number}&HubProps){
 const {routes,incoming,outgoing,net}=balances(hub,period);
 return <><span className="mc-tag">Net flow · {["1 day","1 week","1 month"][period]}</span><h3>{hubs[hub].name}</h3>
 <strong style={{color:net<0?"#ff985f":"#81e6c6"}}>{net<0?"−":net>0?"+":""}£{Math.abs(net)}m</strong>
 <div className="yc-split"><div style={{width:100*incoming/(incoming+outgoing)+'%'}}/></div>
 <div className="mc-detail"><span>In £{incoming}m</span><span>Out £{outgoing}m</span></div>
 <small>Choose a route to visit the other centre</small>{routes.map(r=><button key={r.other} className="yc-route" onClick={()=>choose(r.other)}><span>{r.inbound?"From ":"To "}{hubs[r.other].name}</span><b style={{color:r.inbound?"#81e6c6":"#ff985f"}}>£{r.amount}m</b></button>)}</>
}
const stocks=["MSFT","NVDA","AAPL","GOOGL","AMZN","JPM","XOM","V","KO","HD","UNH","CAT"];
const sample=[[1.23,3.51,-.52,1.74,-1.41,.74,-2.23,.31,-.15,.87,-.92,1.5],[2.1,4.71,-1.09,3.22,.6,1.45,-3.04,.62,1.17,-1.3,-2.42,3.5],[-1.1,-5.4,2.61,-.52,-2.62,3.21,4.5,1.03,-1.71,-1.91,2.26,4.0]];
export function Equities({period}:{period:number}){
 const [stock,setStock]=useState(0);
 return <><h3>US equities · simulated returns</h3><div className="yc-stocks">{stocks.map((s,i)=>{const n=sample[period][i];return <button key={s} aria-pressed={stock===i} onClick={()=>setStock(i)} style={{background:n>=0?'rgba(14,150,117,'+Math.min(.88,.25+n*.14)+')':'rgba(203,59,75,'+Math.min(.88,.25-n*.14)+')'}}>{s}<b>{n>0?"+":""}{n.toFixed(2)}%</b></button>})}</div>
 <div className="mc-sub"><strong>{stocks[stock]}</strong>{sample.map((r,i)=><span key={i}>{["Day","Week","Month"][i]} {r[stock].toFixed(2)}%</span>)}</div><p>Equal tiles · Example price changes only</p></>
}
export function Sentiment({values,flow}:{values:number[];flow:number[]}){
 const across=Math.round(values.filter(x=>x>0).length/values.length*100),mean=Math.round(Math.max(0,Math.min(100,50+15*values.reduce((a,b)=>a+b,0)/values.length))),risk=Math.round(50+50*flow.slice(0,3).reduce((a,b)=>a+b,0)/flow.reduce((a,b)=>a+Math.max(b,0),0));
 const score=Math.round((across+mean+risk)/3);
 return <><span className="mc-tag">Simulated sentiment</span><svg viewBox="0 0 240 138" role="img" aria-label={'Sentiment '+score+' out of 100'}><path d="M22 112A98 98 0 0 1 218 112" fill="none" stroke="#403955" strokeWidth="17"/><path d="M22 112A98 98 0 0 1 218 112" pathLength="100" strokeDasharray={score+" 100"} fill="none" stroke="#bcabff" strokeWidth="17"/><text x="120" y="99" fontSize="48" textAnchor="middle" fill="#fff6e9">{score}</text><text x="4" y="134" fill="#ffac96">Fear</text><text x="189" y="134" fill="#81e6c6">Greed</text></svg>
 <div className="mc-detail">Global breadth <b>{across}</b></div><div className="mc-detail">Momentum <b>{mean}</b></div><div className="mc-detail">Sector appetite <b>{risk}</b></div>
 <details><summary>How it works</summary>Equal average of the share of rising regions, mean regional return scaled by 15 around 50, and net flows to technology, industrials and finance as a share of inflows scaled by 50 around 50. Scores range from 0 to 100. Illustrative model.</details></>
}

"use client";

import { Atlas, RouteDetail, Clocks, Ribbon, Equities, Sentiment } from "./WorldDesk";
import { useState, useEffect } from "react";
import "./market-command.css";

type Reading = { name: string; current?: number; change?: number; signal: string; explanation?: string; source?: string; observedAt?: string };
type Props = { evidence: Reading[]; headline: string; summary: string; preview?: boolean };
const markets = ["United States","United Kingdom","Japan","Euro area","India","China","Canada","Brazil","Australia","South Korea","Taiwan","Switzerland"];
const codes = ["US","UK","JP","EU","IN","CN","CA","BR","AU","KR","TW","CH"];
const moves = [[1.24,.38,-.63,.91,1.63,-1.48,.56,-.42,.28,2.05,1.86,-.14],[2.75,-.67,1.24,1.8,2.4,-2.27,-.94,1.36,-.3,3.21,4.01,.72],[-2.32,1.32,-1.26,-.35,3.52,2.24,1.89,-3.41,1.21,-1.31,-1.02,.42]];
const sectors = ["Technology","Industrials","Financials","Energy","Healthcare","Utilities"];
const flows = [[42,19,9,-34,-14,-22],[26,33,-9,16,-37,-29],[-43,-26,11,21,25,12]];
const spreads=markets.map((_,i)=>Math.max(...moves.map(row=>row[i]))-Math.min(...moves.map(row=>row[i])));
const ranking=markets.map((_,i)=>i).sort((a,b)=>spreads[a]-spreads[b]);
const starting = [40,14,10,9,6,4,5,0,4,3,3,2];
const events = [
 ["Mon","Manufacturing PMI","Compare new orders with output. A rising headline can mask slower demand."],
 ["Wed","Inflation","Check the monthly core reading alongside the annual rate to spot base effects."],
 ["Thu","Rate decision","Compare the policy statement with the previous one, especially guidance on the next meeting."],
 ["Fri","Payrolls","Read revisions and wage growth alongside the headline jobs figure."]
];
const signed=(v:number)=>(v>0?"+":"")+v.toFixed(2)+"%";
const money=(v:number)=>v.toLocaleString("en-GB",{style:"currency",currency:"GBP",maximumFractionDigits:0});
const tabs=["World heatmap","Sector flows","Opportunity radar","Portfolio","Capital map","Stocks"];
const sequence=[4,0,5,1,2,3];
const tone=(v:number)=>v>0?"#7ee6c8":v<0?"#ff907b":"#dbdcf0";

export default function MarketCommand({evidence,headline,summary,preview=false}:Props){
 const [tab,setTab]=useState(4),[period,setPeriod]=useState(0),[focus,setFocus]=useState(0),[sec,setSec]=useState(0),[event,setEvent]=useState(0);
 const [pick,setPick]=useState(0),[amounts,setAmounts]=useState(starting.map(n=>n*1000)),[watch,setWatch]=useState<number[]>([]),[only,setOnly]=useState(false);
 const [wide,setWide]=useState(false);
 const [hub,setHub]=useState(0),[rotate,setRotate]=useState(false),[storage,setStorage]=useState("Loading watchlist");
 useEffect(()=>{
  let ids:number[]=[];
  let notice="Saved on this device";
  try {
   const data:unknown=JSON.parse(window.localStorage.getItem("todaystate.watch.regions.v1")||"[]");
   if(Array.isArray(data))ids=codes.map((_,i)=>i).filter(i=>data.includes(codes[i]));
  }catch{notice="Session only"}
  const id=window.setTimeout(()=>{setWatch(ids);setStorage(notice)},0);
  return ()=>window.clearTimeout(id)
 },[]);
 function updateWatch(next:number[]){
  setWatch(next);
  try{window.localStorage.setItem("todaystate.watch.regions.v1",JSON.stringify(next.map(i=>codes[i])));setStorage("Saved on this device")}catch{setStorage("Session only")}
 }
 useEffect(()=>{
  if(!wide)return;
  const exit=(e:KeyboardEvent)=>{if(e.key==="Escape"){setWide(false);setRotate(false)}};
  window.addEventListener("keydown",exit);
  const timer=rotate?window.setInterval(()=>setTab(t=>sequence[(sequence.indexOf(t)+1)%sequence.length]),15000):undefined;
  return ()=>{window.removeEventListener("keydown",exit);window.clearInterval(timer)}
 },[wide,rotate]);
 function chooseHub(i:number){setExposure(false);setHub(i);setTab(4);setRotate(false)}
 const [exposure,setExposure]=useState(false),[full,setFull]=useState(false);
 useEffect(()=>{
  if(!full)return;
  const close=(e:KeyboardEvent)=>{if(e.key==="Escape")setFull(false)};
  const sync=()=>{if(!document.fullscreenElement)setFull(false)};
  document.addEventListener("fullscreenchange",sync);
  const old=document.body.style.overflow;
  document.body.style.overflow="hidden";
  window.addEventListener("keydown",close);
  return ()=>{document.removeEventListener("fullscreenchange",sync);document.body.style.overflow=old;window.removeEventListener("keydown",close)}
 },[full]);
 function expand(){
  setRotate(false);setFull(!full);
  if(full){if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});}
  else if(!document.fullscreenElement)document.getElementById("market-command")?.requestFullscreen?.().catch(()=>{});
 }
 const shared={hub,choose:chooseHub,period,exposure,amounts,markets,values:moves[period],focus,select:setFocus};
 const current=evidence[pick]??evidence[0];
 const pmi=evidence.find(r=>/manufacturing/i.test(r.name));
 const known=typeof pmi?.current==="number"&&typeof pmi.change==="number"&&Number.isFinite(pmi.current)&&Number.isFinite(pmi.change);
 const level=pmi?.current??50,delta=pmi?.change??0;
 const phase=!known?"No reading":level===50?"At 50":delta===0?(level>50?"Stable above 50":"Stable below 50"):level>50?(delta>0?"Expanding":"Cooling"):(delta>0?"Recovering":"Contracting");
 const angle=!known?0:level===50?0:level>50?(delta>0?45:delta<0?135:90):(delta>0?-45:delta<0?-135:-90);
 const values=moves[period],flow=flows[period],total=amounts.reduce((a,b)=>a+b,0);
 const impact=amounts.reduce((a,b,i)=>a+b*values[i]/100,0);
 const indices=markets.map((_,i)=>i).filter(i=>tab!==0||!only||watch.includes(i));
 const selected=indices.includes(focus)?focus:indices[0];
 const rises=indices.filter(i=>values[i]>0).length,ratio=indices.length?rises/indices.length:0;
 const peak=Math.max(...amounts);
 const basket=amounts.filter(x=>x>0).length;
 const watchKey=selected??0;
 const names=["1 day","1 week","1 month"];
 return <section id="market-command" className={"mc21"+(wide?" mc-wide":"")+(full?" z-full":"")} aria-label="Market command centre" onKeyDown={e=>{if(e.key==="Escape")setWide(false)}}>
 <div className="mc-head"><span><b>21Z</b>　 /　 GLOBAL MARKET INTELLIGENCE</span><div><span>{preview?"Offline preview":"Site indicators"} · Prototype</span> {wide&&<button aria-pressed={rotate} onClick={()=>setRotate(!rotate)}>{rotate?"Pause rotation":"Rotate · 15s"}</button>}<button onClick={()=>{setWide(!wide);setRotate(!wide&&!window.matchMedia("(prefers-reduced-motion: reduce)").matches)}}>{wide?"Exit TV view":"TV view ↗"}</button></div></div>
 <Clocks hub={hub} choose={chooseHub}/>
 <div className="mc-hero">
 <div><span className="mc-tag">MBIE　/　Economic evidence</span>
 <h2>{evidence.length?headline:"Waiting for economic evidence"}</h2>
 <p>{evidence.length?summary:"No indicators were supplied. The scenario tools below still work."}</p>
 <div className="mc-signals" id="mc-evidence">{evidence.map((r,i)=><button key={r.name} aria-pressed={i===pick} onClick={()=>setPick(i)}>
 <span>{r.name.replace(/^(ISM |US )/,"")}</span><strong style={{color:tone(r.signal==="supportive"?1:r.signal==="contradictory"?-1:0)}}>{r.signal==="supportive"?"↗":r.signal==="contradictory"?"↘":"→"} {r.signal}</strong></button>)}</div>
 {current&&<div className="mc-note" aria-live="polite"><b>{current.name}</b>　{current.explanation||"No commentary supplied."} {current.source&&<small> · {current.source}{current.observedAt?" · "+current.observedAt.slice(0,10):""}</small>}</div>}</div>
 <div className="mc-cycle"><span className="mc-tag">Manufacturing cycle</span>
 <svg viewBox="0 0 300 220" role="img" aria-label={phase+" based on manufacturing PMI and change"}>
 {[0,1,2,3].map(i=><path key={i} d="M154 26 A84 84 0 0 1 234 106" fill="none" stroke={["#7ee6c8","#ffb071","#ff827b","#bcacff"][i]} strokeWidth="11" transform={'rotate('+i*90+' 150 110)'}/>)}
 {Array.from({length:48},(_,i)=><path key={i} d={i%4===0?"M150 12v6":"M150 13v3"} stroke="#807f90" transform={'rotate('+i*7.5+' 150 110)'}/>)}
 <path d="M150 38V182 M78 110H222" stroke="#4d495d" strokeDasharray="3 5"/>
 {known&&<path d="M146 110L150 42L154 110Z" fill="#fff5dc" transform={'rotate('+angle+' 150 110)'}/>}
 <circle cx="150" cy="110" r="7" fill="#ff874a"/>
 <g fill="#dcd8ea" fontSize="11"><text x="3" y="68">Rising</text><text x="3" y="162">Falling</text><text x="240" y="114">Above 50</text><text x="0" y="114">Below 50</text></g></svg>
 <strong>{phase}</strong><span>{known?level.toFixed(1)+" PMI · "+(delta>0?"+":"")+delta.toFixed(1)+" pts":"PMI or change unavailable"}</span>{pmi?.observedAt&&<small>Observed {pmi.observedAt.slice(0,10)}</small>}</div></div>
 <div className="mc-toolbar" id="mc-markets"><div className="mc-actions">{sequence.map(i=><button key={i} aria-pressed={tab===i} onClick={()=>{setRotate(false);setTab(i);if(i===2)setOnly(false)}}>{tabs[i]}</button>)}</div>
 <div className="mc-actions">{names.map((l,i)=><button key={l} aria-pressed={period===i} onClick={()=>{setPeriod(i);setRotate(false)}}>{l}</button>)}</div></div>
 <div className="mc-caption"><b>SIMULATED MARKETS</b>　Example prices, paths, flows and events · Illustrative macro figures · No live feed</div>
 <Ribbon values={values} select={i=>{setTab(0);setFocus(i);setOnly(false);setRotate(false)}}/>
 {full&&<div className="z-fullbar"><b>TodayState　/　Simulated markets</b><div className="mc-actions">{names.map((l,i)=><button key={l} aria-pressed={period===i} onClick={()=>setPeriod(i)}>{l}</button>)}</div></div>}
 <div className="mc-board" onClick={()=>setRotate(false)}><div className="mc-pane" key={tab}>
 {tab===4&&<Atlas {...shared} full={full} expand={expand} toggle={()=>setExposure(!exposure)}/>}
 {tab===5&&<Equities period={period}/>}
 {tab===0&&<><div className="mc-sub"><h3>Global equity returns</h3><button aria-pressed={only} onClick={()=>setOnly(!only)}>{only?"Show all":"★ Watchlist · "+watch.length}</button></div>
 {!indices.length?<p>Choose Show all, select a market and add it to your watchlist.</p>:<div className={"mc-map"+(only?" mc-only":"")}>{indices.map(i=><button key={i} aria-pressed={selected===i} onClick={()=>setFocus(i)} style={{backgroundColor:values[i]>0?"rgba(21,167,130,"+(.2+Math.min(.62,Math.abs(values[i])*.16))+")":"rgba(208,64,70,"+(.23+Math.min(.59,Math.abs(values[i])*.16))+")"}}><span>{watch.includes(i)?"★ ":""}{markets[i]}</span><strong>{signed(values[i])}</strong></button>)}</div>}
 <p>Colour shows direction and magnitude. Tile area is illustrative. · Watchlist: {storage}.</p></>}
 {tab===1&&<><h3>Sector rotation · net flows</h3><div className="yc-quad"><span>Gaining · outflow</span><span>Gaining · inflow</span><span>Fading · outflow</span><span>Fading · inflow</span>{flow.map((n,i)=>{
 const change=n-flows[(period+1)%3][i]/[5,4,.05][period];
 return <button key={i} aria-label={sectors[i]+" flow position"} title={sectors[i]} onClick={()=>setSec(i)} aria-pressed={sec===i} style={{left:(50+n*.94)+"%",top:(50-Math.tanh(change/(period===2?650:50))*34)+"%"}}>{i+1}</button>
 })}</div><p>Right = net inflow. Up = above the reference pace. {period===0?"Daily vs week ÷ 5.":period===1?"Weekly vs month ÷ 4.":"Monthly vs example daily pace × 20."}</p><div className="mc-axis"><span>← Outflows</span><span>Inflows →</span></div>{sectors.map((l,i)=><button className="mc-flow" key={l} aria-pressed={i===sec} onClick={()=>setSec(i)}><span>{i+1} · {l}</span><span><i style={{background:tone(flow[i]),width:Math.abs(flow[i])+"%",left:Math.min(50,50+flow[i])+"%"}}/></span><b>{flow[i]>0?"+":""}{flow[i]}m</b></button>)}<p>Illustrative £ millions reallocated within a fixed basket. Net flows sum to zero.</p></>}
 {tab===2&&<><h3>Momentum versus variability</h3><div className="mc-radar">
 <svg viewBox="0 0 600 300" preserveAspectRatio="none" aria-hidden="true">{[40,85,130].map(r=><circle key={r} cx="300" cy="150" r={r} stroke="#534b70" fill="none" strokeDasharray="3 5"/>)}<path d="M0 150H600M300 0V300" stroke="#807999"/><path className="mc-sweep" d="M300 150L437 71A158 158 0 0 1 458 150Z" fill="#9c87ff22"/></svg>
 {indices.map(i=>{const x=ranking.indexOf(i);return <button key={i} title={markets[i]+" "+signed(values[i])} aria-label={markets[i]} aria-pressed={selected===i} onClick={()=>setFocus(i)} style={{left:(5+x*90/11)+"%",top:(50-values[i]*10)+"%",color:tone(values[i])}}>{codes[i]}</button>})}</div>
 <p>Higher = stronger return. Further right = higher rank by spread between the three example returns. This is a comparison, not a volatility forecast.</p><div className="mc-actions">{indices.map(i=><button key={i} onClick={()=>setFocus(i)} aria-pressed={selected===i}>{codes[i]}</button>)}</div></>}
 {tab===3&&<><div className="mc-sub"><h3>Portfolio exposure</h3><button onClick={()=>setAmounts(starting.map(n=>n*1000))}>Reset amounts</button></div>
 <div className="mc-stack">{amounts.map((v,i)=>v>0&&<span key={i} style={{width:100*v/total+"%",background:'hsl('+(164+i*29)+' 55% 65%)'}} title={markets[i]+" "+money(v)}/>)}</div>
 <div className="mc-amounts">{markets.map((l,i)=><label key={l}>{l}<input type="number" min="0" max="100000000" aria-label={l+" amount in pounds"} value={amounts[i]||""} placeholder="0" onChange={e=>{setRotate(false);const v=Math.min(1e8,Math.max(0,Number(e.target.value)||0));setAmounts(amounts.map((n,j)=>j===i?v:n))}}/></label>)}</div><p>Enter opening values in GBP. No currency conversion, fees or taxes. Edits last until you leave the page.</p></>}
 </div>
 <aside className="mc-side">
 {tab===4?<RouteDetail {...shared} edit={()=>{if(full)expand();setTab(3)}}/>:tab===5?<Sentiment values={values} flow={flow}/>:tab===1?<><span className="mc-tag">Selected sector</span><h3>{sectors[sec]}</h3><strong style={{color:tone(flow[sec])}}>{flow[sec]>0?"+":"−"}£{Math.abs(flow[sec])}m</strong><p>{(100*Math.abs(flow[sec])/flow.reduce((a,v)=>a+Math.max(0,v),0)).toFixed(1)}% of total {flow[sec]>0?"inflows":"outflows"}.</p><p>Largest inflow · {sectors[flow.indexOf(Math.max(...flow))]}<br/>Largest outflow · {sectors[flow.indexOf(Math.min(...flow))]}</p></>:tab===3?<><span className="mc-tag">Portfolio change</span><strong style={{color:tone(impact)}}>{impact>0?"+":""}{money(impact)}</strong><p>{money(total)} opening · {total?signed(impact/total*100):"No allocation"}</p><h3>{basket} markets held</h3><p>{total?markets[amounts.indexOf(peak)]+" is the largest weight at "+(100*peak/total).toFixed(1)+"%.":"Enter a value to see concentration."}</p></>:<>
 <div className="mc-breadth"><div style={{background:'conic-gradient(#7ee6c8 '+ratio*100+'%, '+(indices.length?'#ff8975':'#474653')+' 0)'}}><b>{indices.length?Math.round(100*ratio)+"%":"—"}</b></div><span>Market breadth<br/><small>{rises} of {indices.length} advancing</small></span></div>
 {selected!==undefined&&<><h3>{markets[selected]}</h3><strong style={{color:tone(values[selected])}}>{signed(values[selected])}</strong>
 {moves.map((r,i)=><div className="mc-detail" key={i}><span>{names[i]}</span><b style={{color:tone(r[selected])}}>{signed(r[selected])}</b></div>)}
 <button onClick={()=>updateWatch(watch.includes(watchKey)?watch.filter(i=>i!==watchKey):[...watch,watchKey])}>{watch.includes(watchKey)?"★ Remove from watchlist":"☆ Add to watchlist"}</button></>}</>}
 {!full&&<a href={preview?"TodayState_21W.html":"/wealth"}>Wealth &amp; retirement ↗</a>}</aside></div>
 <div className="mc-events" id="market-calendar"><div className="mc-sub"><h3>What to watch</h3><small>Illustrative week · no release dates</small></div>
 <div>{events.map(([day,l],i)=><button key={l} aria-pressed={i===event} onClick={()=>setEvent(i)}><span>{day}</span> {l}</button>)}</div><p aria-live="polite">{events[event][2]}</p></div>
 </section>
}

"use strict";
/* StonkLens — non-trading research agent for tokenized stocks on Base.
   Sample token data (labelled in UI). Only live data: read-only Base RPC check. */

const TOKENS = [
  { sym:"AAPLc",  name:"Apple (sample)",        price:232.40, mult:1.0042, navAgeH:2,  color:"#4d84ff" },
  { sym:"NVDAc",  name:"NVIDIA (sample)",       price:138.90, mult:0.5120, navAgeH:2,  color:"#2fd08c" },
  { sym:"GOOGLc", name:"Alphabet (sample)",     price:171.25, mult:1.0210, navAgeH:3,  color:"#ffb224" },
  { sym:"SNDKc",  name:"SanDisk (sample)",      price:58.60,  mult:1.0000, navAgeH:26, color:"#ff7ad9" },
  { sym:"MSFTc",  name:"Microsoft (sample)",    price:428.15, mult:1.0085, navAgeH:2,  color:"#39c2d7" },
  { sym:"TSLAc",  name:"Tesla (sample)",        price:342.70, mult:0.2000, navAgeH:51, color:"#ff5d5d" },
];
const state = {
  selected: TOKENS[0],
  action: "none",
  alloc: { AAPLc:3000, NVDAc:2500, GOOGLc:2000, SNDKc:500, MSFTc:2000, TSLAc:0 },
  scenario: "open",
  lastScenario: null,
  lastGuardrails: null,
  base: { status:"checking", chainId:null, block:null },
};
const $ = id => document.getElementById(id);
const money = n => (n<0?"−$":"$") + Math.abs(n).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2});
const pct = n => (n>=0?"+":"") + n.toFixed(2) + "%";
const tokenValue = t => t.price * t.mult;

/* ---------- 1. Multiplier explainer ---------- */
function renderTokens(){
  $("tokenGrid").innerHTML = TOKENS.map(t=>`
    <button class="token ${t===state.selected?"selected":""}" data-sym="${t.sym}" role="option" aria-selected="${t===state.selected}">
      <div class="sym">${t.sym}</div><div class="name">${t.name}</div>
      <div class="price">${money(t.price)}</div>
      <div class="mult">uiMultiplier ${t.mult.toFixed(4)}×</div>
    </button>`).join("");
  document.querySelectorAll(".token").forEach(el=>el.onclick=()=>{
    state.selected = TOKENS.find(t=>t.sym===el.dataset.sym);
    renderTokens(); renderExplainer();
  });
}
function trace(elId, title, steps){
  $(elId).innerHTML = `<div class="trace-title">🔎 Agent trace — ${title}</div><ol>` +
    steps.map((s,i)=>`<li style="animation-delay:${i*0.35}s">${s}</li>`).join("") + "</ol>";
}
function renderExplainer(){
  const t = state.selected, n = parseFloat($("paperTokens").value)||0;
  $("selTitle").textContent = `${t.sym} — ${t.name}`;
  $("selPrice").textContent = money(t.price) + " / share";
  $("selMult").textContent = t.mult.toFixed(4) + "×";
  $("selMeaning").textContent = `1 token = ${t.mult.toFixed(4)} underlying shares`;
  $("selTokenValue").textContent = money(tokenValue(t)) + " / token";
  $("selNav").innerHTML = t.navAgeH<=8 ? `${t.navAgeH}h old <span class="pos">(fresh)</span>`
    : `${t.navAgeH}h old <span class="warn">(stale — market closed since)</span>`;
  $("paperValue").textContent = money(n*tokenValue(t));
  renderAction(n);
}
function renderAction(n){
  const t = state.selected, box = $("actionResult");
  $("divField").hidden = state.action!=="dividend";
  if(state.action==="none"){
    box.innerHTML = `<div class="result-box"><div class="row"><span>Pick a corporate action</span><strong>see what changes — and what doesn't</strong></div></div>`;
    $("explainerTrace").innerHTML=""; return;
  }
  let newMult, newPrice, label, steps;
  if(state.action==="dividend"){
    const d = parseFloat($("divPerShare").value)||0;
    newPrice = Math.max(t.price - d, 0.01);              // ex-div price drop (model)
    newMult = t.mult * (t.price / newPrice);             // dividend reinvested into multiplier
    label = `Cash dividend ${money(d)}/share, reinvested via multiplier (B20 model)`;
    steps = [
      `Read sample inputs: ${t.sym} price ${money(t.price)}, uiMultiplier ${t.mult.toFixed(4)}×.`,
      `On the ex-dividend date the share price typically drops by about the dividend: ${money(t.price)} → ${money(newPrice)}.`,
      `Instead of mailing cash, the B20 model folds the dividend into the multiplier: ${t.mult.toFixed(4)}× → ${newMult.toFixed(4)}×.`,
      `Your token count never changes (${n} tokens) — the shares-per-token does.`,
      `Net effect before taxes/fees: position value is preserved; you now represent more shares of a slightly cheaper stock.`,
    ];
  } else if(state.action==="split"){
    newPrice = t.price/2; newMult = t.mult*2;
    label = "2-for-1 stock split";
    steps = [
      `A 2-for-1 split halves the share price: ${money(t.price)} → ${money(newPrice)}.`,
      `The multiplier doubles to compensate: ${t.mult.toFixed(4)}× → ${newMult.toFixed(4)}×.`,
      `Token balance unchanged (${n} tokens); underlying shares represented double.`,
      `A split alone creates no value — it only re-slices the pie. Watch for UIs that forget the multiplier and show a fake −50%.`,
    ];
  } else {
    newPrice = t.price*5; newMult = t.mult/5;
    label = "1-for-5 reverse split";
    steps = [
      `A 1-for-5 reverse split multiplies the share price by 5: ${money(t.price)} → ${money(newPrice)}.`,
      `The multiplier divides by 5: ${t.mult.toFixed(4)}× → ${newMult.toFixed(4)}×.`,
      `Token balance unchanged (${n} tokens); you represent fewer, pricier shares.`,
      `Value is preserved by construction — the risk is confusion, not the split itself.`,
    ];
  }
  const before = n*tokenValue(t), after = n*newPrice*newMult;
  box.innerHTML = `<div class="result-box">
    <div class="row"><span>Event</span><strong>${label}</strong></div>
    <div class="row"><span>Share price</span><strong>${money(t.price)} → ${money(newPrice)}</strong></div>
    <div class="row"><span>uiMultiplier</span><strong>${t.mult.toFixed(4)}× → ${newMult.toFixed(4)}×</strong></div>
    <div class="row"><span>Your tokens</span><strong>${n} → ${n} (unchanged)</strong></div>
    <div class="row"><span>Paper value</span><strong>${money(before)} → ${money(after)} <span class="${Math.abs(after-before)<0.01?"pos":"warn"}">(${pct(before? (after-before)/before*100:0)})</span></strong></div>
  </div>`;
  trace("explainerTrace","how I computed this",steps);
}
$("actionBtns").addEventListener("click",e=>{
  const b=e.target.closest("button"); if(!b) return;
  state.action=b.dataset.action;
  document.querySelectorAll("#actionBtns button").forEach(x=>x.classList.toggle("active",x===b));
  renderExplainer();
});
$("paperTokens").addEventListener("input",renderExplainer);
$("divPerShare").addEventListener("input",renderExplainer);

/* ---------- 2. Paper portfolio ---------- */
function renderAlloc(){
  $("allocRows").innerHTML = TOKENS.map(t=>`
    <div class="alloc-row">
      <span class="sym" style="color:${t.color}">${t.sym}</span>
      <input type="number" min="0" step="100" value="${state.alloc[t.sym]}" data-sym="${t.sym}" aria-label="Paper dollars in ${t.sym}">
      <span class="pct" id="pct-${t.sym}"></span>
    </div>`).join("");
  document.querySelectorAll(".alloc-row input").forEach(inp=>inp.oninput=()=>{
    state.alloc[inp.dataset.sym]=Math.max(parseFloat(inp.value)||0,0); renderTotals();
  });
  renderTotals();
}
function allocTotal(){ return Object.values(state.alloc).reduce((a,b)=>a+b,0); }
function renderTotals(){
  const total=allocTotal();
  $("allocTotal").textContent=money(total);
  TOKENS.forEach(t=>{ const el=$("pct-"+t.sym); if(el) el.textContent= total? (state.alloc[t.sym]/total*100).toFixed(1)+"%":"—"; });
  drawDonut(total);
}
function drawDonut(total){
  const c=$("donut"), ctx=c.getContext("2d"), cx=130, cy=130, r=104, w=34;
  ctx.clearRect(0,0,260,260);
  if(!total){ ctx.fillStyle="#93a4c4"; ctx.font="15px sans-serif"; ctx.textAlign="center";
    ctx.fillText("No paper capital yet",cx,cy); $("donutLegend").innerHTML=""; return; }
  let a=-Math.PI/2;
  TOKENS.forEach(t=>{
    const frac=state.alloc[t.sym]/total; if(!frac) return;
    ctx.beginPath(); ctx.strokeStyle=t.color; ctx.lineWidth=w;
    ctx.arc(cx,cy,r,a,a+frac*Math.PI*2-0.015); ctx.stroke(); a+=frac*Math.PI*2;
  });
  ctx.fillStyle="#e8eefc"; ctx.font="bold 21px sans-serif"; ctx.textAlign="center";
  ctx.fillText(money(total),cx,cy+2);
  ctx.fillStyle="#93a4c4"; ctx.font="12.5px sans-serif"; ctx.fillText("paper capital",cx,cy+22);
  $("donutLegend").innerHTML=TOKENS.filter(t=>state.alloc[t.sym]>0)
    .map(t=>`<span><i style="background:${t.color}"></i>${t.sym} ${(state.alloc[t.sym]/total*100).toFixed(1)}%</span>`).join("");
}
$("presetBalanced").onclick=()=>{state.alloc={AAPLc:2500,NVDAc:2000,GOOGLc:2000,SNDKc:1000,MSFTc:2000,TSLAc:500};renderAlloc();};
$("presetConcentrated").onclick=()=>{state.alloc={AAPLc:500,NVDAc:8000,GOOGLc:0,SNDKc:0,MSFTc:500,TSLAc:1000};renderAlloc();};
$("presetClear").onclick=()=>{TOKENS.forEach(t=>state.alloc[t.sym]=0);renderAlloc();};

const SCENARIOS={
  open:{label:"Market open day",
    desc:"US markets are open, NAV is fresh. Sample intraday moves are applied per name. This is the only scenario where displayed values track the underlying shares closely.",
    moves:{AAPLc:0.8,NVDAc:2.1,GOOGLc:-0.4,SNDKc:1.2,MSFTc:0.5,TSLAc:-1.8}, navAgeH:1},
  weekend:{label:"Weekend · stale NAV",
    desc:"Base runs 24/7, but US exchanges are closed. Token reference values still show Friday's NAV — the gap between that stale number and Monday's open is invisible until it happens.",
    moves:{AAPLc:0,NVDAc:0,GOOGLc:0,SNDKc:0,MSFTc:0,TSLAc:0}, navAgeH:51},
  shock:{label:"Shock: −12% tech",
    desc:"A sector-wide shock hits growth/tech names hardest. Watch how concentration turns a market event into a portfolio event.",
    moves:{AAPLc:-9,NVDAc:-16,GOOGLc:-8,SNDKc:-14,MSFTc:-7,TSLAc:-18}, navAgeH:1},
  dividendDay:{label:"Dividend day",
    desc:"AAPLc and MSFTc go ex-dividend (sample $0.25 / $0.75 per share). Prices dip by the dividend; multipliers absorb it. Net paper value should be roughly unchanged — verify it.",
    moves:{AAPLc:-0.25/232.40*100,NVDAc:0,GOOGLc:0,SNDKc:0,MSFTc:-0.75/428.15*100,TSLAc:0}, navAgeH:1, dividend:true},
};
$("scenarioBtns").addEventListener("click",e=>{
  const b=e.target.closest("button"); if(!b) return;
  state.scenario=b.dataset.scenario;
  document.querySelectorAll("#scenarioBtns button").forEach(x=>x.classList.toggle("active",x===b));
  $("scenarioDesc").textContent=SCENARIOS[state.scenario].desc;
});
function concentration(){
  const total=allocTotal(); if(!total) return {max:0,maxSym:"—",hhi:0};
  let max=0,maxSym="—",hhi=0;
  TOKENS.forEach(t=>{const f=state.alloc[t.sym]/total; hhi+=f*f; if(f>max){max=f;maxSym=t.sym;}});
  return {max,maxSym,hhi};
}
$("runAnalysis").onclick=()=>{
  const total=allocTotal(), sc=SCENARIOS[state.scenario];
  if(!total){ $("scenarioResult").innerHTML=`<div class="result-box"><span class="warn">Add paper capital first — the agent has nothing to analyse.</span></div>`; return; }
  const rows=TOKENS.filter(t=>state.alloc[t.sym]>0).map(t=>{
    const start=state.alloc[t.sym], mv=sc.moves[t.sym];
    const end= sc.dividend && (t.sym==="AAPLc"||t.sym==="MSFTc") ? start : start*(1+mv/100);
    return {t,start,end,mv};
  });
  const endTotal=rows.reduce((a,r)=>a+r.end,0), change=endTotal-total, changePct=change/total*100;
  const conc=concentration();
  state.lastScenario={scenario:sc.label,total,endTotal,changePct,conc,navAgeH:sc.navAgeH};
  $("scenarioResult").innerHTML=`
    <table><tr><th>Name</th><th>Paper $</th><th>Move</th><th>After</th></tr>
    ${rows.map(r=>`<tr><td style="color:${r.t.color}"><strong>${r.t.sym}</strong></td><td>${money(r.start)}</td>
      <td class="${r.mv>0?"pos":r.mv<0?"neg":""}">${sc.dividend&&(r.t.sym==="AAPLc"||r.t.sym==="MSFTc")?"ex-div, multiplier absorbs":pct(r.mv)}</td>
      <td>${money(r.end)}</td></tr>`).join("")}
    <tr><td><strong>Portfolio</strong></td><td><strong>${money(total)}</strong></td>
      <td class="${change>0?"pos":change<0?"neg":""}"><strong>${pct(changePct)}</strong></td>
      <td><strong>${money(endTotal)}</strong></td></tr></table>
    <div class="result-box" style="margin-top:12px">
      <div class="row"><span>Largest single name</span><strong>${conc.maxSym} · ${(conc.max*100).toFixed(1)}%</strong></div>
      <div class="row"><span>Concentration (HHI, 0–1)</span><strong>${conc.hhi.toFixed(3)} ${conc.hhi>0.35?'<span class="neg">(high)</span>':conc.hhi>0.2?'<span class="warn">(moderate)</span>':'<span class="pos">(diversified)</span>'}</strong></div>
      <div class="row"><span>NAV age in this scenario</span><strong>${sc.navAgeH}h ${sc.navAgeH>24?'<span class="warn">(stale)</span>':''}</strong></div>
    </div>`;
  trace("portfolioTrace","scenario reasoning",[
    `Read paper allocations totalling ${money(total)} across ${rows.length} names (sample data, no real funds).`,
    `Applied scenario “${sc.label}” moves name-by-name; no orders were placed — this is arithmetic, not trading.`,
    `Portfolio result ${money(total)} → ${money(endTotal)} (${pct(changePct)}).`,
    `Concentration check: largest name ${conc.maxSym} at ${(conc.max*100).toFixed(1)}%, HHI ${conc.hhi.toFixed(3)}.`,
    sc.navAgeH>24 ? `NAV is ${sc.navAgeH}h old: on-chain values can look calm precisely because the underlying market is closed. Treat weekend numbers as Friday's photograph, not a live price.`
                   : `NAV is fresh (${sc.navAgeH}h), so values track underlying shares as closely as this model gets.`,
    `No recommendation issued. The agent reports; the human decides.`,
  ]);
};

/* ---------- 3. Guardrails ---------- */
$("gConc").oninput=e=>$("gConcVal").textContent=e.target.value+"%";
$("gStale").oninput=e=>$("gStaleVal").textContent=e.target.value+"h";
$("gDd").oninput=e=>$("gDdVal").textContent=e.target.value+"%";
$("runGuardrails").onclick=()=>{
  const total=allocTotal(), findings=[];
  if(!total){ $("guardrailResults").innerHTML=`<div class="finding warn-f"><strong>Nothing to check</strong><p>Build a paper portfolio in step 2 first.</p></div>`; return; }
  const conc=concentration(), maxConc=parseFloat($("gConc").value)/100;
  findings.push(conc.max>maxConc
    ? {cls:"flag",title:`⚠ Concentration breach — ${conc.maxSym} is ${(conc.max*100).toFixed(1)}% (your limit ${$("gConc").value}%)`,
       body:`One company's bad day becomes your portfolio's bad day. In the shock scenario this single name drives most of the drawdown. Diversification is the only free risk reduction — the agent flags it, you decide.`}
    : {cls:"",title:`✓ Concentration within your limit (largest: ${conc.maxSym} ${(conc.max*100).toFixed(1)}% ≤ ${$("gConc").value}%)`,
       body:`No single name can dominate the outcome at this size.`});
  if($("gMult").checked){
    TOKENS.filter(t=>state.alloc[t.sym]>0&&(t.mult<0.2||t.mult>5)).forEach(t=>findings.push({
      cls:"warn-f",title:`⚠ Extreme multiplier — ${t.sym} at ${t.mult.toFixed(4)}×`,
      body:`A multiplier far from 1× means a long corporate-action history (splits/dividends). That is not bad by itself, but any UI or spreadsheet that ignores the multiplier will misstate your position by ${(Math.abs(1-t.mult)*100).toFixed(0)}%. Verify every tool you use reads uiMultiplier.`}));
    if(!findings.some(f=>f.title.includes("multiplier")))
      findings.push({cls:"",title:"✓ No extreme multipliers in this portfolio",body:"All held names sit inside the 0.2×–5× band, so multiplier-blind tools would only be slightly wrong — still, check them."});
  }
  const maxStale=parseFloat($("gStale").value);
  TOKENS.filter(t=>state.alloc[t.sym]>0&&t.navAgeH>maxStale).forEach(t=>findings.push({
    cls:"warn-f",title:`⚠ Stale NAV — ${t.sym} reference value is ${t.navAgeH}h old (your limit ${maxStale}h)`,
    body:`The token can move on Base 24/7 while its NAV still reflects the last US close. Decisions made on stale NAV are decisions made on old information.`}));
  if(!findings.some(f=>f.title.includes("Stale")))
    findings.push({cls:"",title:"✓ NAV freshness within your limit",body:`Every held name's sample NAV is ≤ ${maxStale}h old.`});
  // drawdown under shock scenario
  const shock=SCENARIOS.shock.moves;
  const shockEnd=TOKENS.reduce((a,t)=>a+state.alloc[t.sym]*(1+shock[t.sym]/100),0);
  const dd=(total-shockEnd)/total*100, maxDd=parseFloat($("gDd").value);
  findings.push(dd>maxDd
    ? {cls:"flag",title:`⚠ Shock drawdown −${dd.toFixed(1)}% exceeds your ${maxDd}% tolerance`,
       body:`Under the −12% tech shock this mix loses ${money(total-shockEnd)} of paper value. If that number would change your behaviour in real life, the mix — not the market — is the problem.`}
    : {cls:"",title:`✓ Shock drawdown −${dd.toFixed(1)}% within your ${maxDd}% tolerance`,
       body:`The modelled tech shock costs ${money(total-shockEnd)} of paper value, inside the limit you set.`});
  state.lastGuardrails=findings;
  $("guardrailResults").innerHTML=findings.map(f=>
    `<div class="finding ${f.cls}"><strong>${f.title}</strong><p>${f.body}</p></div>`).join("");
};

/* ---------- 4. Memo ---------- */
$("genMemo").onclick=()=>{
  const t=state.selected, total=allocTotal(), conc=concentration();
  const lines=[
    "STONKLENS RESEARCH MEMO — non-trading, education only",
    `Generated: ${new Date().toISOString()}`,
    "",
    "WHAT WAS CHECKED",
    `- Multiplier mechanics for ${t.sym} (${t.name}): sample price ${money(t.price)}, uiMultiplier ${t.mult.toFixed(4)}x `+
      `(1 token = ${t.mult.toFixed(4)} shares, implied ${money(tokenValue(t))}/token).`,
    `- Paper portfolio: ${money(total)} across ${TOKENS.filter(x=>state.alloc[x.sym]>0).length} names; `+
      `largest ${conc.maxSym} ${(conc.max*100).toFixed(1)}%, HHI ${conc.hhi.toFixed(3)}.`,
  ];
  if(state.lastScenario){
    const s=state.lastScenario;
    lines.push(`- Scenario “${s.scenario}”: ${money(s.total)} -> ${money(s.endTotal)} (${pct(s.changePct)}), NAV age ${s.navAgeH}h.`);
  } else lines.push("- Scenario: not run yet.");
  lines.push("","GUARDRAIL FINDINGS");
  if(state.lastGuardrails) state.lastGuardrails.forEach(f=>lines.push(`- ${f.title}`));
  else lines.push("- Guardrails not run yet.");
  lines.push("","DATA & LIMITS",
    "- Token prices/multipliers: SAMPLE data for learning B20 mechanics — not live quotes.",
    `- Base network: ${state.base.status==="live"
        ? `live read-only check OK (chainId ${state.base.chainId}, block ${state.base.block}) via ${state.base.endpoint}.`
        : "live read-only check unavailable from this browser session; no live values are claimed."}`,
    "- Model simplifications: dividends reinvested via multiplier; ex-div price drop = dividend; no taxes, fees, spreads, or slippage.",
    "- No orders placed, no buy/sell recommendation, no return promised. Not financial advice.");
  $("memoText").value=lines.join("\n");
  $("copyStatus").textContent="Memo generated.";
};
$("copyMemo").onclick=async()=>{
  if(!$("memoText").value) $("genMemo").click();
  try{ await navigator.clipboard.writeText($("memoText").value); $("copyStatus").textContent="Copied ✓"; }
  catch{ $("memoText").select(); document.execCommand("copy"); $("copyStatus").textContent="Copied ✓"; }
};

/* ---------- 5. Base live read-only check ---------- */
const RPC_ENDPOINTS=["https://mainnet.base.org","https://base.drpc.org"];
async function rpc(endpoint,method){
  const r=await fetch(endpoint,{method:"POST",
    headers:{"Content-Type":"application/json"},
    body:JSON.stringify({jsonrpc:"2.0",id:1,method,params:[]})});
  const j=await r.json();
  if(!j.result) throw new Error("no result");
  return j.result;
}
async function checkBase(){
  $("baseStatus").textContent="checking…";
  for(const endpoint of RPC_ENDPOINTS){
    try{
      const [chainHex,blockHex]=await Promise.all([rpc(endpoint,"eth_chainId"),rpc(endpoint,"eth_blockNumber")]);
      const chainId=parseInt(chainHex,16), block=parseInt(blockHex,16);
      state.base={status:"live",chainId,block,endpoint};
      $("baseEndpoint").textContent=endpoint;
      $("baseChainId").textContent=chainId+(chainId===8453?" (Base mainnet ✓)":"");
      $("baseBlock").textContent="#"+block.toLocaleString("en-US");
      $("baseStatus").innerHTML='<span class="pos">Live — read-only RPC reachable</span>';
      $("baseStatusPill").textContent=`Base mainnet · block #${block.toLocaleString("en-US")}`;
      return;
    }catch(e){ /* try next endpoint */ }
  }
  state.base={status:"unavailable",chainId:null,block:null};
  $("baseChainId").textContent="—"; $("baseBlock").textContent="—";
  $("baseStatus").innerHTML='<span class="warn">Unreachable from this browser — no live values claimed; sample-data model only</span>';
  $("baseStatusPill").textContent="Base network: unreachable here (sample mode)";
}
$("refreshBase").onclick=checkBase;

/* ---------- init ---------- */
renderTokens(); renderExplainer(); renderAlloc();
$("scenarioDesc").textContent=SCENARIOS.open.desc;
checkBase();

const data = window.STORY_DATA;
const groups = [
  {name:'處理組 (0~1km)', color:'#d94735', label:'0–1 公里'},
  {name:'處理組 (1~2km)', color:'#e59832', label:'1–2 公里'},
  {name:'對照組 (3~5km)', color:'#287eaf', label:'3–5 公里'}
];
const enabled = new Set(groups.map(g=>g.name));
let period='all', map, points, rings;
let activeSite=-1;
/* Offline projected map */
function legend(){
  const box=document.getElementById('legend'); box.replaceChildren();
  for(const g of groups){
    const b=document.createElement('button'); b.className=enabled.has(g.name)?'':'off';
    b.setAttribute('aria-pressed',String(enabled.has(g.name)));
    const dot=document.createElement('span');dot.className='dot';dot.style.background=g.color;
    b.append(dot,g.label);b.onclick=()=>{enabled.has(g.name)?enabled.delete(g.name):enabled.add(g.name);legend();drawPoints()};box.append(b);
  }
}
 
// Map is initialized by offline-map.js.
legend();
document.querySelectorAll('#period button').forEach(b=>b.onclick=()=>{
  period=b.dataset.p;document.querySelectorAll('#period button').forEach(x=>x.classList.toggle('active',x===b));drawPoints();
});
function effect(label,value,lo,hi,detail){
  const el=document.createElement('div');el.className='effect';
  const head=document.createElement('div');head.className='effect-head';
  const title=document.createElement('strong');title.textContent=label;
  const number=document.createElement('b');number.textContent=(value>=0?'+':'')+value.toFixed(2)+'%';head.append(title,number);
  if(!window.matchMedia('(prefers-reduced-motion: reduce)').matches){
    const start=performance.now();
    function animate(now){const t=Math.min(1,(now-start)/650),v=value*(1-(1-t)**3);number.textContent=(v>=0?'+':'')+v.toFixed(2)+'%';if(t<1)requestAnimationFrame(animate)}
    requestAnimationFrame(animate);
  }
  const track=document.createElement('div');track.className='track';
  const pos=v=>Math.max(0,Math.min(100,50+v*2)); // 每側 25 個百分點
  const zero=document.createElement('span');zero.className='zero';
  const line=document.createElement('span');line.className='interval';line.style.left=pos(lo)+'%';line.style.width=(pos(hi)-pos(lo))+'%';
  const dot=document.createElement('span');dot.className='point';dot.style.left=pos(value)+'%';track.append(zero,line,dot);
  const sub=document.createElement('div');sub.className='sub';sub.textContent=`95% CI ${lo.toFixed(2)}% ～ ${hi.toFixed(2)}% · ${detail}`;
  el.append(head,track,sub);return el;
}
function selectOptions(id,values,render,initial){
  const el=document.getElementById(id);
  for(const v of values){const o=document.createElement('option');o.value=v;o.textContent=v;el.append(o)}
  el.value=initial;el.onchange=()=>render(el.value);render(el.value);
}
function renderModel(name){
  const el=document.getElementById('effects');el.replaceChildren();
  const pct=x=>Math.expm1(Number(x))*100;
  for(const r of data.models.filter(r=>r['模型']===name)){
    const p=Number(r['p 值'])===0?'p < 0.0001（原表四捨五入）':'p = '+Number(r['p 值']).toFixed(4);
    el.append(effect(r['處理項'],Number(r['百分比變化(%)']),pct(r['95% CI 下界']),pct(r['95% CI 上界']),`N = ${r.N} · ${p}`));
  }
  const rows=data.models.filter(r=>r['模型']===name);
  if(rows.length===2){
    const a=Number(rows[0]['百分比變化(%)']),b=Number(rows[1]['百分比變化(%)']);
    const note=document.createElement('p');note.className='model-reading';
    note.textContent='本模型的 0–1 公里估計為 '+a.toFixed(2)+'%，1–2 公里為 '+b.toFixed(2)+'%。請同時查看信賴區間與平行趨勢假設。';
    el.append(note);
  }
}
function modelTable(){
  const details=document.createElement('details');
  const summary=document.createElement('summary');summary.textContent='展開 M1–M4 完整迴歸表';details.append(summary);
  const wrap=document.createElement('div');wrap.style.overflowX='auto';details.append(wrap);
  const table=document.createElement('table');table.style.cssText='border-collapse:collapse;width:100%;font-size:0.9rem;margin:1rem 0';wrap.append(table);
  const columns=['模型','處理項','係數(β)','百分比變化(%)','95% CI 下界','95% CI 上界','p 值','R²','N'];
  const head=table.createTHead().insertRow();
  for(const name of columns){const th=document.createElement('th');th.textContent=name;th.style.cssText='text-align:left;padding:8px;border-bottom:2px solid #abc';head.append(th)}
  const body=table.createTBody();
  for(const row of data.models){
    const tr=body.insertRow();
    for(const key of columns){const td=tr.insertCell();td.textContent=key==='p 值'?Number(row[key]).toFixed(4):key==='N'?Number(row[key]).toLocaleString('zh-TW'):String(row[key]);td.style.cssText='padding:8px;border-bottom:1px solid #ccd6df;white-space:nowrap'}
  }
  const note=document.createElement('p');note.className='sub';note.textContent='表內信賴區間為對數係數尺度，與 Notebook 相同。圖中區間以 exp(β) − 1 轉為百分比。p 值依原表保留四位小數。';details.append(note);
  document.getElementById('effects').after(details);
}
function renderPlacebo(name){
  const el=document.getElementById('placebo');el.replaceChildren();
  for(const r of data.placebo.filter(r=>r['地點']===name)){
    el.append(effect(r['距離環帶'],Number(r['漲跌幅(%)']),Number(r['95%CI下界(%)']),Number(r['95%CI上界(%)']),r['判讀']));
  }
}
const models=[...new Set(data.models.map(r=>r['模型']))],sites=[...new Set(data.placebo.map(r=>r['地點']))];
selectOptions('model',models,renderModel,models[models.length-1]);selectOptions('site',sites,renderPlacebo,sites[0]);
modelTable();

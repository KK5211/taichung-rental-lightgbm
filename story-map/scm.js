(() => {
  const rows=window.SCM_DATA;
  const root=document.getElementById('scm-chart');
  if(!rows?.length||!root)return;
  const ns='http://www.w3.org/2000/svg';
  const svg=document.createElementNS(ns,'svg');
  svg.setAttribute('viewBox','0 0 900 330');svg.setAttribute('role','img');
  svg.setAttribute('aria-label','季度 SCM 走勢圖');root.append(svg);
  const slider=document.getElementById('scm-quarter');
  const readout=document.getElementById('scm-readout');
  let period='all',mode='price',index=12;
  function shape(tag,attrs,text){
    const e=document.createElementNS(ns,tag);
    Object.entries(attrs).forEach(([k,v])=>e.setAttribute(k,v));
    if(text!=null)e.textContent=text;svg.append(e);return e;
  }
  const sign=n=>(n>=0?'+':'')+n.toFixed(2)+'%';
  function draw(){
    svg.replaceChildren();
    const visible=rows.map((r,i)=>({...r,i})).filter(r=>period==='all'||(period==='pre'?r.i<12:r.i>=12));
    if(!visible.some(r=>r.i===index))index=visible[0].i;
    slider.min=visible[0].i;slider.max=visible[visible.length-1].i;slider.value=index;
    const values=visible.flatMap(r=>mode==='price'?[r.actual_ln_price,r.synth_ln_price]:[r.gap_pct]);
    let low=Math.min(...values),high=Math.max(...values);
    if(mode==='gap'){low=Math.min(0,low);high=Math.max(0,high)}
    const pad=(high-low)*.12||1;low-=pad;high+=pad;
    const left=68,right=875,top=22,bottom=274;
    const x=i=>left+(i-visible[0].i)/Math.max(1,visible.length-1)*(right-left);
    const y=v=>bottom-(v-low)/(high-low)*(bottom-top);
    for(let j=0;j<=5;j++){
      const v=low+(high-low)*j/5,yy=y(v);
      shape('line',{x1:left,x2:right,y1:yy,y2:yy,stroke:'#d8e3ec'});
      shape('text',{x:left-9,y:yy+4,'text-anchor':'end',fill:'#526779','font-size':12},mode==='price'?v.toFixed(3):v.toFixed(1)+'%');
    }
    if(period==='all'){
      const xx=(x(11)+x(12))/2;
      shape('line',{x1:xx,x2:xx,y1:top,y2:bottom,stroke:'#cc453b','stroke-dasharray':'5 4'});
      shape('text',{x:xx+5,y:top+10,fill:'#a73530','font-size':12},'2017Q1 開幕');
    }
    if(mode==='gap')shape('line',{x1:left,x2:right,y1:y(0),y2:y(0),stroke:'#526779','stroke-dasharray':'4 4'});
    const series=mode==='price'?[['actual_ln_price','#154f8d'],['synth_ln_price','#e48b27']]:[['gap_pct','#154f8d']];
    for(const [key,color] of series){
      shape('polyline',{points:visible.map(r=>x(r.i)+','+y(r[key])).join(' '),fill:'none',stroke:color,'stroke-width':2.8,'stroke-linejoin':'round'});
      for(const r of visible)shape('circle',{cx:x(r.i),cy:y(r[key]),r:r.i===index?5:2.5,fill:color});
    }
    visible.forEach((r,j)=>{
      if(j%3===0||j===visible.length-1)shape('text',{x:x(r.i),y:298,'text-anchor':'middle',fill:'#526779','font-size':11},r.quarter);
    });
    shape('line',{x1:x(index),x2:x(index),y1:top,y2:bottom,stroke:'#678399','stroke-dasharray':'3 4','pointer-events':'none'});
    const r=rows[index];
    readout.textContent=r.quarter+' · '+r.period+' ｜ 真實 ln '+r.actual_ln_price.toFixed(3)+' ｜ 合成 ln '+r.synth_ln_price.toFixed(3)+' ｜ 差距 '+sign(r.gap_pct);
    function selectAt(e){
      const p=svg.createSVGPoint();p.x=e.clientX;p.y=e.clientY;
      const m=svg.getScreenCTM();if(!m)return;
      const xx=p.matrixTransform(m.inverse()).x;
      const next=visible.reduce((a,b)=>Math.abs(x(a.i)-xx)<=Math.abs(x(b.i)-xx)?a:b).i;
      if(next!==index){index=next;draw()}
    }
    svg.onclick=selectAt;
    svg.onpointermove=e=>{if(e.pointerType==='mouse')selectAt(e)};
  }
  slider.oninput=()=>{index=Number(slider.value);draw()};
  document.querySelectorAll('[data-scm-period]').forEach(b=>b.onclick=()=>{
    period=b.dataset.scmPeriod;
    document.querySelectorAll('[data-scm-period]').forEach(x=>x.classList.toggle('active',x===b));draw();
  });
  document.querySelectorAll('[data-scm-mode]').forEach(b=>b.onclick=()=>{
    mode=b.dataset.scmMode;
    document.querySelectorAll('[data-scm-mode]').forEach(x=>x.classList.toggle('active',x===b));draw();
  });
  draw();
})();

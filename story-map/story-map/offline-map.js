// TWD97 TM2 projection of the study center (GRS80, central meridian 121°).
function projectCenter(lat,lon){
  const rad=Math.PI/180, p=lat*rad, d=(lon-121)*rad;
  const a=6378137, e=0.0066943800229, k=.9999;
  const n=a/Math.sqrt(1-e*Math.sin(p)**2), t=Math.tan(p)**2, c=e/(1-e)*Math.cos(p)**2, A=Math.cos(p)*d;
  const m=a*((1-e/4-3*e**2/64-5*e**3/256)*p-(3*e/8+3*e**2/32+45*e**3/1024)*Math.sin(2*p)+(15*e**2/256+45*e**3/1024)*Math.sin(4*p)-35*e**3/3072*Math.sin(6*p));
  return [250000+k*n*(A+(1-t+c)*A**3/6+(5-18*t+t*t+72*c-58*e/(1-e))*A**5/120),k*(m+n*Math.tan(p)*(A*A/2+(5-t+9*c+4*c*c)*A**4/24+(61-58*t+t*t+600*c-330*e/(1-e))*A**6/720))];
}
const centerXY=projectCenter(25.0273,121.4307);
const ns='http://www.w3.org/2000/svg', svg=document.createElementNS(ns,'svg');
svg.setAttribute('viewBox','0 0 1000 520');svg.setAttribute('role','img');svg.setAttribute('aria-label','新莊好市多周邊交易座標分布圖');
document.getElementById('map').append(svg);
function el(tag,attrs,parent){const n=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);parent.append(n);return n}
const scene=el('g',{},svg), unit=23, cx=500,cy=260;
const admin=el('g',{},scene), labels=el('g',{},scene);
for(const district of (window.DISTRICTS||[])){
  let path='', bounds=[];
  for(const poly of district.polys)for(const ring of poly){
    const xy=ring.map(([lon,lat])=>{const [x,y]=projectCenter(lat,lon);return [cx+(x-centerXY[0])/unit,cy-(y-centerXY[1])/unit]});
    if(!xy.length)continue;
    bounds.push(...xy);path+='M'+xy.map(p=>p.join(',')).join('L')+'Z';
  }
  const shape=el('path',{d:path,fill:'#dce9dd',stroke:'#8da99b','stroke-width':1.3,'fill-rule':'evenodd'},admin);
  const tip=el('title',{},shape);tip.textContent=district.name;
  if(bounds.length){
    const xs=bounds.map(p=>p[0]),ys=bounds.map(p=>p[1]);
    const x=(Math.min(...xs)+Math.max(...xs))/2,y=(Math.min(...ys)+Math.max(...ys))/2;
    if(Math.hypot(x-cx,y-cy)<300){const label=el('text',{x,y,fill:'#587269','font-size':15,'text-anchor':'middle','paint-order':'stroke',stroke:'#e7f1e8','stroke-width':3},labels);label.textContent=district.name}
  }
}
for(let x=-2000;x<=2000;x+=1000){
  const px=cx+x/unit;el('line',{x1:px,x2:px,y1:cy-6500/unit,y2:cy+6500/unit,stroke:'#c5d7d0','stroke-width':1},scene);
  const py=cy+x/unit;el('line',{x1:cx-6500/unit,x2:cx+6500/unit,y1:py,y2:py,stroke:'#c5d7d0','stroke-width':1},scene);
}
const ringLayer=el('g',{},scene);
for(const r of [1000,2000,3000,5000]){
  el('circle',{cx,cy,r:r/unit,fill:'none',stroke:r===1000?'#d94735':r===2000?'#d18b28':'#287eaf','stroke-width':2,'stroke-dasharray':r===3000?'6 5':'none'},ringLayer);
  const label=el('text',{x:cx+r/unit+5,y:cy-5,fill:'#254c54','font-size':12},ringLayer);label.textContent=r/1000+' km';
}
const dotLayer=el('g',{},scene);
function drawPoints(){
  dotLayer.replaceChildren();
  const source=activeSite<0?data.points:window.SITE_DATA[activeSite].points.map(([x,y,p,g])=>({x,y,p,g:groups[g].name}));
  for(const p of source){
    if((period!=='all'&&String(p.p)!==period)||!enabled.has(p.g))continue;
    const g=groups.find(v=>v.name===p.g);if(!g)continue;
    const dot=el('circle',{cx:cx+(p.x-centerXY[0])/unit,cy:cy-(p.y-centerXY[1])/unit,r:2.8,fill:g.color,opacity:.68},dotLayer);
    const title=el('title',{},dot);title.textContent=g.label+' · '+(p.p?'開幕後':'開幕前');
  }
}
el('circle',{cx,cy,r:6,fill:'#143f46',stroke:'white','stroke-width':2},ringLayer);
const siteLabel=el('text',{x:cx+9,y:cy-9,fill:'#143f46','font-size':15,'font-weight':700},ringLayer);siteLabel.textContent='新莊好市多';
let view=[0,0,1000,520], drag=null;
function update(){svg.setAttribute('viewBox',view.join(' '));if(typeof scheduleStreet==='function')scheduleStreet()}
function zoom(f){const w=view[2]*f,h=view[3]*f;if(w<250||w>2000)return;view=[view[0]+(view[2]-w)/2,view[1]+(view[3]-h)/2,w,h];update()}
document.getElementById('zoom-in').onclick=()=>zoom(.75);
document.getElementById('zoom-out').onclick=()=>zoom(1/.75);
document.getElementById('reset-map').onclick=()=>{view=[0,0,1000,520];update()};
svg.addEventListener('pointerdown',e=>{drag=[e.clientX,e.clientY,...view];svg.setPointerCapture(e.pointerId)});
svg.addEventListener('pointermove',e=>{if(!drag)return;const scale=Math.max(drag[4]/svg.clientWidth,drag[5]/svg.clientHeight);view=[drag[2]-(e.clientX-drag[0])*scale,drag[3]-(e.clientY-drag[1])*scale,drag[4],drag[5]];update()});
for(const event of ['pointerup','pointercancel','lostpointercapture'])svg.addEventListener(event,()=>drag=null);
drawPoints();

// Render the local OpenStreetMap road extract. No tile server is required.
const street=el('g',{'pointer-events':'none'},scene);
scene.insertBefore(street,ringLayer);
const landLayer=el('g',{'pointer-events':'none'},scene);
scene.insertBefore(landLayer,labels);
const detailLabels=el('g',{'pointer-events':'none'},scene);
scene.insertBefore(detailLabels,ringLayer);
const baseButton=document.getElementById('base-toggle');
let streetOn=true;
const layers=window.OSM_LAYERS||{land:[],water:[],rail:[],places:[]};
const landColors={
  forest:'#c5dfbf',wood:'#c5dfbf',park:'#cce5c4',grass:'#d8e8cc',
  meadow:'#d8e8cc',farmland:'#e4e9c9',orchard:'#dce6bc',
  residential:'#e9e5dc',industrial:'#e0dce2',commercial:'#efded6',
  retail:'#efded6',cemetery:'#d0e1ca',recreation_ground:'#c8e4bf',
  nature_reserve:'#c2dcb8',railway:'#ded9df',school:'#e9dfcb'
};
const pathOf=paths=>paths.map(pts=>'M'+pts.map(p=>p.join(',')).join('L')).join('');
for(const [cls,,paths] of layers.land){
  const color=landColors[cls];if(!color)continue;
  el('path',{d:pathOf(paths)+'Z',fill:color,'fill-rule':'evenodd',stroke:'none'},landLayer);
}
for(const [cls,,paths] of layers.water){
  el('path',{d:pathOf(paths),fill:'none',stroke:'#8bbbd5',
    'stroke-width':cls==='river'?5:2,'stroke-linecap':'round'},landLayer);
}
for(const [, ,paths] of layers.rail){
  el('path',{d:pathOf(paths),fill:'none',stroke:'#827b83','stroke-width':1.5,
    'stroke-dasharray':'4 3'},street);
}
const roadStyles=[
  {classes:['residential','unclassified','living_street'],width:1.15,color:'#ffffff',edge:'#c4cdd0'},
  {classes:['tertiary','tertiary_link'],width:1.7,color:'#fff9e5',edge:'#b5b9b9'},
  {classes:['secondary','secondary_link'],width:2.2,color:'#ffeab3',edge:'#b4a78d'},
  {classes:['primary','primary_link'],width:2.7,color:'#ffd68a',edge:'#b29469'},
  {classes:['trunk','trunk_link','motorway','motorway_link'],width:3.1,color:'#f5b988',edge:'#af805d'}
];
for(const style of roadStyles){
  const path=window.OSM_ROADS.filter(([cls])=>style.classes.includes(cls))
    .map(([,pts])=>'M'+pts.map(p=>p.join(',')).join('L')).join('');
  for(const [color,width] of [[style.edge,style.width+1],[style.color,style.width]]){
    el('path',{d:path,fill:'none',stroke:color,'stroke-width':width,
      'stroke-linecap':'round','stroke-linejoin':'round','vector-effect':'non-scaling-stroke'},street);
  }
}
const occupied=new Set(),named=new Set();
function placeLabel(text,point,kind){
  const [x,y]=point;if(x<5||x>995||y<8||y>512||!text)return;
  const cell=Math.floor(x/50)+','+Math.floor(y/23);
  if(occupied.has(cell))return;
  occupied.add(cell);
  el('text',{x,y,'font-size':kind==='place'?12:8.5,
    fill:kind==='place'?'#425b55':'#665c51','text-anchor':'middle',
    'paint-order':'stroke',stroke:'#fffdf5','stroke-width':2.6,
    'stroke-linejoin':'round'},detailLabels).textContent=text;
}
for(const [cls,name,point] of layers.places){
  if(['city','town','suburb','quarter','neighbourhood','village'].includes(cls))placeLabel(name,point,'place');
}
for(const [cls,name,paths] of layers.land){
  if(!name||!['park','school','recreation_ground','cemetery'].includes(cls))continue;
  const pts=paths[0];if(!pts?.length)continue;
  const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]);
  placeLabel(name,[(Math.min(...xs)+Math.max(...xs))/2,(Math.min(...ys)+Math.max(...ys))/2],'road');
}
for(const [cls,pts,name] of window.OSM_ROADS){
  if(!name||named.has(name)||!['primary','secondary','tertiary','trunk'].includes(cls))continue;
  const point=pts[Math.floor(pts.length/2)];
  if(point[0]<0||point[0]>1000||point[1]<0||point[1]>520)continue;
  named.add(name);placeLabel(name,point,'road');
}
function scheduleStreet(){} // Local vectors follow the SVG viewBox automatically.
function updateBase(){
  street.style.display=streetOn?'':'none';
  landLayer.style.display=streetOn?'':'none';
  detailLabels.style.display=streetOn?'':'none';
  baseButton.textContent=streetOn?'關閉街道底圖':'開啟街道底圖';
  baseButton.setAttribute('aria-pressed',String(streetOn));
}
baseButton.onclick=()=>{streetOn=!streetOn;updateBase()};
updateBase();

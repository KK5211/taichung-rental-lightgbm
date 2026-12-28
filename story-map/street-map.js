// Render the local OpenStreetMap road extract. No tile server is required.
const street=el('g',{'pointer-events':'none'},scene);
scene.insertBefore(street,ringLayer);
const landLayer=el('g',{'pointer-events':'none'},scene);
scene.insertBefore(landLayer,labels);
const detailLabels=el('g',{'pointer-events':'none'},scene);
scene.insertBefore(detailLabels,ringLayer);
const baseButton=document.getElementById('base-toggle');
const standardButton=document.getElementById('standard-toggle');
const standardLayer=el('g',{'pointer-events':'none'},scene);
scene.insertBefore(standardLayer,ringLayer);
const status=document.getElementById('base-status');
let streetOn=true,standardOn=false,requestId=0,abortTiles,tileTimer,tileKey='',tileUrls=[];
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
function clearTiles(){
  requestId++;if(abortTiles)abortTiles.abort();
  standardLayer.replaceChildren();tileUrls.forEach(u=>URL.revokeObjectURL(u));tileUrls=[];tileKey='';
}
function tileXY(lon,lat,z){
  const n=2**z;return [(lon+180)/360*n,(1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)/2*n];
}
function tileLonLat(x,y,z){
  const n=2**z;return [x/n*360-180,Math.atan(Math.sinh(Math.PI*(1-2*y/n)))*180/Math.PI];
}
function tileScreen(lon,lat){
  const [x,y]=projectCenter(lat,lon);return [cx+(x-centerXY[0])/unit,cy-(y-centerXY[1])/unit];
}
async function isBlockedTile(blob){
  const bitmap=await createImageBitmap(blob);
  const canvas=document.createElement('canvas');canvas.width=bitmap.width;canvas.height=bitmap.height;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(bitmap,0,0);bitmap.close();
  const pixels=ctx.getImageData(0,0,Math.min(24,canvas.width),canvas.height).data;
  let yellow=0,black=0;
  for(let i=0;i<pixels.length;i+=4){
    const r=pixels[i],g=pixels[i+1],b=pixels[i+2];
    if(r>235&&g>235&&b<35)yellow++;
    if(r<30&&g<30&&b<30)black++;
  }
  return yellow>300&&black>300;
}
async function drawStandard(){
  if(!standardOn)return;
  const z=Math.max(11,Math.min(16,Math.round(13+Math.log2(1000/view[2]))));
  const lonPer=1/(111320*Math.cos(25.0273*Math.PI/180)),latPer=1/110574;
  const [x0,y0]=tileXY(121.4307+(view[0]-cx)*unit*lonPer,25.0273-(view[1]-cy)*unit*latPer,z);
  const [x1,y1]=tileXY(121.4307+(view[0]+view[2]-cx)*unit*lonPer,25.0273-(view[1]+view[3]-cy)*unit*latPer,z);
  const box=[Math.floor(x0),Math.floor(y0),Math.floor(x1),Math.floor(y1)];
  const key=[z,...box].join('/');if(key===tileKey)return;
  clearTiles();tileKey=key;
  const id=requestId;abortTiles=new AbortController();
  const timeout=setTimeout(()=>abortTiles.abort(),10000);
  const tiles=[];
  for(let x=box[0];x<=box[2];x++)for(let y=box[1];y<=box[3];y++)tiles.push([x,y]);
  status.textContent='正在載入 OpenStreetMap 標準地圖…';
  try{
    if(tiles.length>64)throw Error('View too large');
    await Promise.all(tiles.map(async([x,y])=>{
      const response=await fetch('https://tile.openstreetmap.org/'+z+'/'+x+'/'+y+'.png',{signal:abortTiles.signal});
      if(!response.ok||!response.headers.get('content-type')?.startsWith('image/'))throw Error('Tile unavailable');
      const blob=await response.blob();if(await isBlockedTile(blob))throw Error('Blocked tile image');
      if(id!==requestId||!standardOn)return;
      const url=URL.createObjectURL(blob);tileUrls.push(url);
      const a=tileScreen(...tileLonLat(x,y,z)),b=tileScreen(...tileLonLat(x+1,y,z)),c=tileScreen(...tileLonLat(x,y+1,z));
      el('image',{width:256,height:256,preserveAspectRatio:'none',href:url,
        transform:'matrix('+[(b[0]-a[0])/256,(b[1]-a[1])/256,(c[0]-a[0])/256,(c[1]-a[1])/256,a[0],a[1]].join(' ')+')'},standardLayer);
    }));
    if(id===requestId)status.textContent='OpenStreetMap 標準地圖 · © OpenStreetMap contributors';
  }catch(error){
    if(id===requestId){
      standardOn=false;streetOn=true;clearTiles();updateBase();
      status.textContent='標準地圖暫時無法載入，已切回本機底圖。';
    }
  }finally{clearTimeout(timeout)}
}
function scheduleStreet(){clearTimeout(tileTimer);if(standardOn)tileTimer=setTimeout(drawStandard,350)}
function updateBase(){
  street.style.display=streetOn?'':'none';
  landLayer.style.display=streetOn?'':'none';
  detailLabels.style.display=streetOn?'':'none';
  baseButton.textContent=standardOn?'使用本機底圖':streetOn?'關閉街道底圖':'開啟街道底圖';
  baseButton.setAttribute('aria-pressed',String(streetOn));
  standardButton.textContent=standardOn?'關閉標準地圖':'標準地圖';
  standardButton.setAttribute('aria-pressed',String(standardOn));
}
baseButton.onclick=()=>{
  if(standardOn){standardOn=false;streetOn=true;clearTiles()}
  else streetOn=!streetOn;
  status.textContent=streetOn?'目前使用本機詳細底圖。':'目前使用行政區底圖。';updateBase();
};
standardButton.onclick=()=>{
  standardOn=!standardOn;streetOn=!standardOn;
  if(standardOn){updateBase();drawStandard()}
  else{clearTiles();status.textContent='目前使用本機詳細底圖。';updateBase()}
};
updateBase();

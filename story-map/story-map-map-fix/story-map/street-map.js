// The local administrative map remains available without a network connection.
const street=el('g',{},scene);
scene.insertBefore(street,labels.nextSibling);
let streetOn=false,streetTimer,tileKey='',generation=0,urls=[],controller;
const baseButton=document.getElementById('base-toggle');
const baseStatus=document.createElement('p');
baseStatus.className='sub';
baseStatus.setAttribute('role','status');
document.querySelector('.map-card').append(baseStatus);
function tileXY(lon,lat,z){
  const n=2**z;return [(lon+180)/360*n,(1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)/2*n];
}
function tilePosition(x,y,z){
  const n=2**z;return [x/n*360-180,Math.atan(Math.sinh(Math.PI*(1-2*y/n)))*180/Math.PI];
}
function screenPosition(lon,lat){
  const [x,y]=projectCenter(lat,lon);return [cx+(x-centerXY[0])/unit,cy-(y-centerXY[1])/unit];
}
function clearStreet(){
  generation++;if(controller)controller.abort();
  street.replaceChildren();urls.forEach(u=>URL.revokeObjectURL(u));urls=[];tileKey='';
}
function setBase(on,message){
  streetOn=on;baseButton.textContent=on?'關閉街道底圖':'開啟街道底圖';
  baseButton.setAttribute('aria-pressed',String(on));
  baseStatus.textContent=message;
  if(!on)clearStreet();
}
async function drawStreet(){
  if(!streetOn)return;
  const z=Math.max(11,Math.min(16,Math.round(13+Math.log2(1000/view[2]))));
  const lonPer=1/(111320*Math.cos(25.0273*Math.PI/180)),latPer=1/110574;
  const left=121.4307+(view[0]-cx)*unit*lonPer;
  const right=121.4307+(view[0]+view[2]-cx)*unit*lonPer;
  const top=25.0273-(view[1]-cy)*unit*latPer;
  const bottom=25.0273-(view[1]+view[3]-cy)*unit*latPer;
  const [x0,y0]=tileXY(left,top,z),[x1,y1]=tileXY(right,bottom,z);
  const box=[Math.floor(x0),Math.floor(y0),Math.floor(x1),Math.floor(y1)];
  const key=[z,...box].join('/');if(key===tileKey)return;
  clearStreet();tileKey=key;
  if((box[2]-box[0]+1)*(box[3]-box[1]+1)>64){
    setBase(false,'範圍過大，已切回行政區底圖。');return;
  }
  const current=generation;controller=new AbortController();
  baseStatus.textContent='正在載入街道底圖…';
  try{
    // Check the HTTP response before displaying it as a map tile.
    const tiles=[];
    for(let x=box[0];x<=box[2];x++)for(let y=box[1];y<=box[3];y++)tiles.push([x,y]);
    await Promise.all(tiles.map(async([x,y])=>{
      const response=await fetch('https://tile.openstreetmap.org/'+z+'/'+x+'/'+y+'.png',{signal:controller.signal});
      if(!response.ok||!response.headers.get('content-type')?.startsWith('image/'))throw new Error('Tile unavailable');
      const blob=await response.blob();if(current!==generation||!streetOn)return;
      const url=URL.createObjectURL(blob);urls.push(url);
      const a=screenPosition(...tilePosition(x,y,z)),b=screenPosition(...tilePosition(x+1,y,z)),c=screenPosition(...tilePosition(x,y+1,z));
      el('image',{width:256,height:256,preserveAspectRatio:'none',
        transform:'matrix('+[(b[0]-a[0])/256,(b[1]-a[1])/256,(c[0]-a[0])/256,(c[1]-a[1])/256,a[0],a[1]].join(' ')+')',href:url},street);
    }));
    if(current===generation)baseStatus.textContent='街道底圖 © OpenStreetMap contributors。';
  }catch(error){
    if(current===generation)setBase(false,'街道底圖無法載入，已切回行政區底圖。可稍後再試。');
  }
}
function scheduleStreet(){clearTimeout(streetTimer);streetTimer=setTimeout(drawStreet,350)}
baseButton.onclick=()=>{
  if(streetOn)setBase(false,'目前顯示本機行政區底圖。');
  else{setBase(true,'');drawStreet()}
};
setBase(false,'目前顯示本機行政區底圖。街道底圖需連線，服務無法使用時會自動切回。');

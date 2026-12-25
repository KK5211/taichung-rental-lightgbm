// Request only tiles intersecting the current view. Administrative boundaries remain below.
const street=el('g',{},scene);
scene.insertBefore(street,labels.nextSibling);
let streetOn=true, streetTimer, tileKey='';
function tileXY(lon,lat,z){
  const n=2**z;return [(lon+180)/360*n,(1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)/2*n];
}
function tilePosition(x,y,z){
  const n=2**z;return [x/n*360-180,Math.atan(Math.sinh(Math.PI*(1-2*y/n)))*180/Math.PI];
}
function screenPosition(lon,lat){
  const [x,y]=projectCenter(lat,lon);return [cx+(x-centerXY[0])/unit,cy-(y-centerXY[1])/unit];
}
function drawStreet(){
  if(!streetOn){street.replaceChildren();tileKey='';return}
  const z=Math.max(11,Math.min(16,Math.round(13+Math.log2(1000/view[2]))));
  const lonPer=1/(111320*Math.cos(25.0273*Math.PI/180)), latPer=1/110574;
  const left=121.4307+(view[0]-cx)*unit*lonPer;
  const right=121.4307+(view[0]+view[2]-cx)*unit*lonPer;
  const top=25.0273-(view[1]-cy)*unit*latPer;
  const bottom=25.0273-(view[1]+view[3]-cy)*unit*latPer;
  const [x0,y0]=tileXY(left,top,z),[x1,y1]=tileXY(right,bottom,z);
  const box=[Math.floor(x0),Math.floor(y0),Math.floor(x1),Math.floor(y1)];
  const key=[z,...box].join('/');if(key===tileKey)return;tileKey=key;street.replaceChildren();
  if((box[2]-box[0]+1)*(box[3]-box[1]+1)>100)return;
  for(let x=box[0];x<=box[2];x++)for(let y=box[1];y<=box[3];y++){
    const a=screenPosition(...tilePosition(x,y,z)), b=screenPosition(...tilePosition(x+1,y,z)), c=screenPosition(...tilePosition(x,y+1,z));
    const img=el('image',{width:256,height:256,preserveAspectRatio:'none',
      transform:'matrix('+[(b[0]-a[0])/256,(b[1]-a[1])/256,(c[0]-a[0])/256,(c[1]-a[1])/256,a[0],a[1]].join(' ')+')'},street);
    img.addEventListener('error',()=>img.remove());
    img.setAttribute('href','https://tile.openstreetmap.org/'+z+'/'+x+'/'+y+'.png');
  }
}
function scheduleStreet(){clearTimeout(streetTimer);streetTimer=setTimeout(drawStreet,350)}
document.getElementById('base-toggle').onclick=()=>{
  streetOn=!streetOn;document.getElementById('base-toggle').textContent=streetOn?'街道底圖':'行政區底圖';drawStreet();
};
drawStreet();

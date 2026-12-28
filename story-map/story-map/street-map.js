// Render the local OpenStreetMap road extract. No tile server is required.
const street=el('g',{'pointer-events':'none'},scene);
scene.insertBefore(street,ringLayer);
const baseButton=document.getElementById('base-toggle');
let streetOn=true;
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
function scheduleStreet(){} // Local vectors follow the SVG viewBox automatically.
function updateBase(){
  street.style.display=streetOn?'':'none';
  baseButton.textContent=streetOn?'關閉街道底圖':'開啟街道底圖';
  baseButton.setAttribute('aria-pressed',String(streetOn));
}
baseButton.onclick=()=>{streetOn=!streetOn;updateBase()};
updateBase();

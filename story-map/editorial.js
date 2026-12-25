const picker=document.createElement('div');picker.className='site-picker';
const pickerLabel=document.createElement('strong');pickerLabel.textContent='探索地點';picker.append(pickerLabel);
const siteButtons=document.createElement('div');siteButtons.className='site-buttons';picker.append(siteButtons);
const siteNames=['新莊好市多','新莊高中','丹鳳高中'];
const siteNote=document.createElement('p');siteNote.className='site-note';picker.append(siteNote);
document.querySelector('.map-card').before(picker);
function selectMapSite(i){
  activeSite=i-1;
  const site=activeSite<0?null:window.SITE_DATA[activeSite];
  const xy=site?site.xy:centerXY;
  const dx=(xy[0]-centerXY[0])/unit,dy=-(xy[1]-centerXY[1])/unit;
  ringLayer.setAttribute('transform','translate('+dx+' '+dy+')');
  siteLabel.textContent=siteNames[i]+(site?'（假地點）':'');
  view=[dx,dy,1000,520];update();drawPoints();
  for(const [j,b] of [...siteButtons.children].entries()){b.classList.toggle('active',j===i);b.setAttribute('aria-pressed',String(j===i))}
  siteNote.textContent=site?'空間安慰劑地點。以學校座標為中心，重新劃分距離圈。點位取自全市清理資料的固定抽樣。':'真實開幕地點。顯示主分析交易樣本的固定抽樣，2–3 公里緩衝區不納入。';
}
siteNames.forEach((name,i)=>{const b=document.createElement('button');b.textContent=name;b.onclick=()=>selectMapSite(i);siteButtons.append(b)});
selectMapSite(0);
const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const observer=new IntersectionObserver(entries=>{
  for(const entry of entries){if(!entry.isIntersecting)continue;
    const n=entry.target,target=Number(n.dataset.count);observer.unobserve(n);
    if(reduced){n.textContent=target.toLocaleString('zh-TW');continue}
    const start=performance.now();
    function frame(now){const t=Math.min(1,(now-start)/1100),v=Math.round(target*(1-(1-t)**3));n.textContent=v.toLocaleString('zh-TW');if(t<1)requestAnimationFrame(frame)}
    requestAnimationFrame(frame);
  }
},{threshold:.3});
document.querySelectorAll('[data-count]').forEach(n=>observer.observe(n));
if(!reduced){
  const reveal=new IntersectionObserver(entries=>{for(const e of entries){if(e.isIntersecting){e.target.classList.add('seen');reveal.unobserve(e.target)}}},{threshold:.08});
  document.querySelectorAll('.intro,.chapter,.limits').forEach(n=>{n.classList.add('reveal');reveal.observe(n)});
}

function showStats(period){
  const box=document.getElementById('stats');box.replaceChildren();
  for(const g of groups){
    const rows=window.STORY_SUMMARY.filter(r=>r.group===g.name&&(period==='all'||String(r.post)===period));
    const card=document.createElement('div');card.className='stat-card';
    const title=document.createElement('span');title.textContent=g.label+' · 交易筆數';
    const n=document.createElement('b');n.textContent=rows.reduce((a,r)=>a+r.n,0).toLocaleString('zh-TW');
    card.append(title,n);
    if(period!=='all'&&rows.length){const m=document.createElement('span');m.textContent='單價中位數 '+rows[0].median.toLocaleString('zh-TW')+' 元／㎡';card.append(m)}
    box.append(card);
  }
  if(period==='all'){const hint=document.createElement('p');hint.className='sub';hint.textContent='選擇開幕前或開幕後可查看各組單價中位數。';box.append(hint)}
}
document.querySelectorAll('#stats-period button').forEach(b=>b.onclick=()=>{
  document.querySelectorAll('#stats-period button').forEach(x=>x.classList.toggle('active',x===b));showStats(b.dataset.v);
});
showStats('all');

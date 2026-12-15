(function showViews(){
  const format = new Intl.NumberFormat('zh-CN',{notation:'compact',maximumFractionDigits:1});
  function countFor(post,id){
    const key = Object.keys(post).find(k=>k.startsWith('__reactFiber$'));
    for(let f=post[key];f;f=f.return){
      const t=f.memoizedProps?.tweet;
      if(t?.id_str!==id) continue;
      const n=t.views?.count;
      if(n!=null && /^\d+$/.test(n)) return Number(n);
    }
  }
  function drawViews(badge,number){
    const ns='http://www.w3.org/2000/svg';
    const svg=document.createElementNS(ns,'svg');
    svg.setAttribute('viewBox','0 0 24 24');
    svg.setAttribute('aria-hidden','true');
    svg.style.cssText='width:1.25em;height:1.25em;flex:none';
    const path=document.createElementNS(ns,'path');
    path.setAttribute('d','M4.5 11V22M9.5 2V22M14.5 14V22M19.5 8V22');
    path.setAttribute('stroke','currentColor');
    path.setAttribute('stroke-width','2');
    svg.append(path);
    const value=document.createElement('span');
    value.style.cssText='font-size:0.866667em;line-height:16px;margin-inline-start:4px';
    value.textContent=number;
    badge.setAttribute('aria-label',badge.title);
    badge.replaceChildren(svg,value);
  }
  function render(post){
    const link=post.querySelector('time')?.closest('a');
    const id=link?.pathname.match(/\/status\/(\d+)$/)?.[1];
    const like=post.querySelector('[data-testid="like"],[data-testid="unlike"]');
    const row=like?.closest('[role="group"]');
    let badge=post.querySelector('[data-x-view-count]');
    const n=id && row && !row.querySelector('a[href$="/analytics"]') ? countFor(post,id) : undefined;
    if(n===undefined || location.pathname.endsWith('/status/'+id)) return badge?.remove();
    let cell=like;
    while(cell.parentElement!==row) cell=cell.parentElement;
    if(!badge){
      badge=document.createElement('span');
      badge.dataset.xViewCount='';
      badge.style.cssText='display:flex;align-items:center;flex:1 1 0%;min-width:max-content;margin-right:8px;white-space:nowrap;font:inherit';
    }
    const label=n.toLocaleString('zh-CN')+' 次浏览';
    if(badge.title!==label || !badge.querySelector('svg')){
      badge.title=label;
      drawViews(badge,n<10000?String(n):format.format(n));
    }
    badge.style.color=getComputedStyle(link).color;
    if(cell.nextElementSibling!==badge) cell.after(badge);
  }
  let pending=false;
  function schedule(){
    if(pending) return;
    pending=true;
    requestAnimationFrame(()=>{
      pending=false;
      document.querySelectorAll('article[data-testid="tweet"]').forEach(render);
    });
  }
  new MutationObserver(schedule).observe(document,{subtree:true,childList:true,attributes:true,attributeFilter:['href','data-testid']});
  schedule();
})();

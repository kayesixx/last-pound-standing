window.Budget = (() => {
  const pad=n=>String(n).padStart(2,'0');
  const ymd=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
  const parse=s=>{const[y,m,d]=String(s).split('-').map(Number);return new Date(y,m-1,d)};
  const days=(a,b)=>Math.round((parse(b)-parse(a))/864e5);
  const formatDate=s=>parse(s).toLocaleDateString('en-GB',{day:'numeric',month:'short'});
  const money=(n,cur)=>{const v=Math.abs(n),c=Math.round(v*100)%100!==0;return(n<-.004?'−':'')+cur+v.toLocaleString('en-GB',{minimumFractionDigits:c?2:0,maximumFractionDigits:2})};

  function totals(log){
    let hits=0,heals=0;const by={},hitDays=new Set();
    for(const e of log){
      if(e.k==='heal')heals+=e.a;
      else{hits+=e.a;by[e.c]=(by[e.c]||0)+e.a;hitDays.add(e.d)}
    }
    return{hits,heals,by,hitDays};
  }

  function calc(round,date=ymd(new Date())){
    const r=round,t=date;
    const total=Math.max(1,days(r.start,r.end)+1),over=t>r.end;
    const day=Math.min(Math.max(days(r.start,t)+1,1),total),left=over?0:total-day+1;
    const{hits,heals,by,hitDays}=totals(r.log);
    const max=r.hp+heals,hp=max-hits;
    let hd=0;hitDays.forEach(d=>{if(d>=r.start&&d<=(over?r.end:t))hd++});
    return{total,over,day,left,hits,max,hp,by,burn:hits/day,safe:left?Math.max(hp,0)/left:0,dodged:Math.max(0,day-hd)};
  }

  function forecast(c,round,cur='£',now=new Date()){
    if(c.over)return c.hp>=0?`Final result: ${money(c.hp,cur)} left over.`:`Final result: ${money(-c.hp,cur)} over budget.`;
    if(c.hp<=0)return `You are ${money(-c.hp,cur)} past zero with ${c.left} ${c.left===1?'day':'days'} to go.`;
    if(!c.hits)return 'No damage yet. The forecast starts after your first hit.';
    const end=c.hp-c.burn*(c.left-1);
    if(end>=0)return `At this pace you finish the round with about ${money(Math.round(end),cur)} left.`;
    const d=new Date(now);d.setDate(d.getDate()+Math.floor(c.hp/c.burn));const k=ymd(d),early=days(k,round.end);
    return `At this pace you get knocked out on ${formatDate(k)}, ${early} ${early===1?'day':'days'} before the round ends.`;
  }

  function nightSpent(round,night){
    if(!night||!round)return 0;
    return round.log.filter(e=>e.n&&e.k==='hit'&&(e.ts||0)>=night.t0).reduce((s,e)=>s+e.a,0);
  }

  return{
    calc,
    forecast,
    nightSpent,
    categoryTotals:round=>totals(round.log).by
  };
})();

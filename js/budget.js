window.Budget = (() => {
  const pad=n=>String(n).padStart(2,'0');
  const ymd=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
  const parse=s=>{const[y,m,d]=String(s).split('-').map(Number);return new Date(y,m-1,d)};
  const days=(a,b)=>Math.round((parse(b)-parse(a))/864e5);
  const formatDate=s=>parse(s).toLocaleDateString('en-GB',{day:'numeric',month:'short'});
  const money=(n,cur)=>{const v=Math.abs(n),c=Math.round(v*100)%100!==0;return(n<-.004?'−':'')+cur+v.toLocaleString('en-GB',{minimumFractionDigits:c?2:0,maximumFractionDigits:2})};
  const validDate=s=>/^\d{4}-\d{2}-\d{2}$/.test(String(s))&&ymd(parse(s))===s;
  const addDays=(s,n)=>{const d=parse(s);d.setDate(d.getDate()+n);return ymd(d)};

  function expandScheduled(entries,start,end){
    if(!validDate(start)||!validDate(end)||start>end||!Array.isArray(entries))return[];
    const expanded=[];
    for(const entry of entries){
      if(!entry||!validDate(entry.startDate)||!['weekly','fortnightly','monthly'].includes(entry.cadence)||!Number.isFinite(entry.amount)||!entry.amount||entry.endDate&&(!validDate(entry.endDate)||entry.endDate<entry.startDate))continue;
      const last=entry.endDate&&entry.endDate<end?entry.endDate:end;
      if(last<start||last<entry.startDate)continue;
      let date=entry.startDate;
      if(entry.cadence==='monthly'){
        const anchor=parse(entry.startDate),range=parse(start);
        let month=(range.getFullYear()-anchor.getFullYear())*12+range.getMonth()-anchor.getMonth();
        const atMonth=i=>{
          const year=anchor.getFullYear()+Math.floor((anchor.getMonth()+i)/12),m=(anchor.getMonth()+i)%12;
          return ymd(new Date(year,m,Math.min(anchor.getDate(),new Date(year,m+1,0).getDate())));
        };
        month=Math.max(0,month);
        date=atMonth(month);
        if(date<start)date=atMonth(++month);
        while(date<=last){
          expanded.push(transaction(entry,date));
          date=atMonth(++month);
        }
      }else{
        const interval=entry.cadence==='weekly'?7:14;
        const offset=Math.max(0,Math.ceil(days(entry.startDate,start)/interval));
        date=addDays(entry.startDate,offset*interval);
        while(date<=last){
          expanded.push(transaction(entry,date));
          date=addDays(date,interval);
        }
      }
    }
    return expanded.sort((a,b)=>a.d.localeCompare(b.d));
  }

  function transaction(entry,date){
    return{k:entry.amount>0?'heal':'hit',a:Math.abs(entry.amount),l:String(entry.label||'Scheduled entry'),c:'bills',d:date,amount:entry.amount,scheduled:true,id:`scheduled-${entry.id||entry.label}-${date}`};
  }

  function totals(log){
    let hits=0,heals=0;const by={},hitDays=new Set();
    for(const e of log){
      if(e.k==='heal')heals+=e.a;
      else{hits+=e.a;by[e.c]=(by[e.c]||0)+e.a;hitDays.add(e.d)}
    }
    return{hits,heals,by,hitDays};
  }

  function calc(round,date=ymd(new Date()),entries=[]){
    const r=round,t=date;
    const total=Math.max(1,days(r.start,r.end)+1),over=t>r.end;
    const day=Math.min(Math.max(days(r.start,t)+1,1),total),left=over?0:total-day+1;
    const scheduled=expandScheduled(entries,r.start,r.end),due=scheduled.filter(e=>e.d<=t),scheduledFuture=scheduled.filter(e=>e.d>t);
    const manual=totals(r.log);
    const{hits,heals,by,hitDays}=totals(r.log.concat(due));
    const max=r.hp+heals,hp=max-hits;
    let hd=0;hitDays.forEach(d=>{if(d>=r.start&&d<=(over?r.end:t))hd++});
    return{total,over,day,left,hits,max,hp,by,burn:hits/day,forecastBurn:manual.hits/day,safe:left?Math.max(hp,0)/left:0,dodged:Math.max(0,day-hd),scheduled,due,scheduledFuture};
  }

  function forecast(c,round,cur='£',now=new Date()){
    if(c.over)return c.hp>=0?`Final result: ${money(c.hp,cur)} left over.`:`Final result: ${money(-c.hp,cur)} over budget.`;
    if(c.hp<=0&&!c.scheduledFuture.some(e=>e.amount>0))return `You are ${money(-c.hp,cur)} past zero with ${c.left} ${c.left===1?'day':'days'} to go.`;
    if(!c.hits&&!c.scheduledFuture.length)return 'No damage yet. The forecast starts after your first hit.';
    const scheduledNet=c.scheduledFuture.reduce((sum,e)=>sum+e.amount,0);
    const burn=c.forecastBurn===undefined?c.burn:c.forecastBurn;
    const end=c.hp-burn*(c.left-1)+scheduledNet;
    if(end>=0)return `At this pace you finish the round with about ${money(Math.round(end),cur)} left.`;
    if(c.scheduledFuture.length){
      const byDate={};
      c.scheduledFuture.forEach(e=>{byDate[e.d]=(byDate[e.d]||0)+e.amount});
      let balance=c.hp;
      for(let i=1;i<c.left;i++){
        const date=ymd(new Date(now.getFullYear(),now.getMonth(),now.getDate()+i));
        balance-=burn;
        balance+=byDate[date]||0;
        if(balance<0){
          const early=days(date,round.end);
          return `At this pace you get knocked out on ${formatDate(date)}, ${early} ${early===1?'day':'days'} before the round ends.`;
        }
      }
    }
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
    expandScheduled,
    nightSpent,
    categoryTotals:round=>totals(round.log).by
  };
})();

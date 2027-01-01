// Invented data and shared pieces for the three mockups. Not application code.
const TODAY = '2027-03-18';
const STAGES = [
  {k:'New', p:10, c:'#06D6A0', t:'#04775A', b:'#DDF8F0'},
  {k:'Qualified', p:25, c:'#FFC145', t:'#855300', b:'#FFF3DA'},
  {k:'Proposal', p:50, c:'#F78C6B', t:'#A63F1C', b:'#FEEDE7'},
  {k:'Negotiation', p:75, c:'#118AB2', t:'#0C6A8A', b:'#DFF0F6'},
  {k:'Won', p:100, c:'#073B4C', t:'#073B4C', b:'#DCE6E9'},
  {k:'Lost', p:0, c:'#6B8591', t:'#4A6672', b:'#E3EAEC'}];
const OPEN = STAGES.slice(0,4);
// name | organization | value | probability | close date
const raw = {
New:`Fleet tracking rollout|Halden Freight|42000|10|2027-04-30
Store signage refresh|Juniper Retail|12400|15|2027-03-12
Clinic booking system|Brightwater Health|28500|10|2027-05-14
Energy audit program|Solway Energy|36000|10|2027-06-04
Staff training portal|Kestrel Education|19800|10|`,
Qualified:`Warehouse scanners|Marlow Supply|64000|25|2027-04-22
Lab stock control|Orchard Biotech|47500|25|2027-03-09
Site safety package|Calder Construction|53000|30|2027-05-07
Guest wifi upgrade|Larkfield Hotels|24600|25|2027-04-15`,
Proposal:`Headquarters refit|Pinnacle Legal|118000|50|2027-04-28
Claims reporting|Beacon Insurance|86000|50|2027-03-16
Cold chain monitoring|Fenwick Foods|72500|50|2027-04-09
Payroll changeover|Tamar Accounting|31000|60|2027-03-31`,
Negotiation:`Production line sensors|Ashgrove Manufacturing|154000|80|2027-04-09
Annual support contract|Halden Freight|96000|75|2027-03-26
Branch network renewal|Beacon Insurance|68000|75|2027-03-15`,
Won:`Meeting room screens|Pinnacle Legal|38500||2027-03-11
Delivery route planner|Fenwick Foods|57000||2027-03-04
Patient check-in kiosks|Brightwater Health|84000||2027-02-24
Stock count service|Marlow Supply|29500||2027-02-17
Crew scheduling|Calder Construction|46000||2027-02-10
Front desk phones|Larkfield Hotels|18500||2027-02-03
Forklift maintenance|Ashgrove Manufacturing|61000||2027-01-27
Exam room booking|Kestrel Education|22500||2027-01-19
Policy archive|Beacon Insurance|48000||2027-01-08
Year-end close support|Tamar Accounting|34000||2026-12-15
Turbine inspections|Solway Energy|59000||2026-12-04
Holiday staffing tool|Juniper Retail|27000||2026-11-24
Freezer sensors|Fenwick Foods|43500||2026-11-12
Trailer telematics|Halden Freight|66000||2026-11-03
Sample tracking|Orchard Biotech|52000||2026-10-21
Visitor badges|Pinnacle Legal|16500||2026-10-07
Quality dashboards|Ashgrove Manufacturing|71000||2026-09-25
Key card system|Larkfield Hotels|33000||2026-09-16
Site cameras|Calder Construction|25500||2026-09-02
Fraud checks|Beacon Insurance|58000||2026-08-20
Learning library|Kestrel Education|19000||2026-08-06
Nurse call upgrade|Brightwater Health|47000||2026-07-28
Packing line audit|Fenwick Foods|21000||2026-07-15
Dock door sensors|Marlow Supply|35500||2026-07-02
Meter data service|Solway Energy|54000||2026-06-17
Till replacement|Juniper Retail|39000||2026-05-26
Invoice scanning|Tamar Accounting|23500||2026-05-12
Driver tablets|Halden Freight|31500||2026-04-23
Clean room controls|Orchard Biotech|28000||2026-04-09`,
Lost:`Loyalty app|Juniper Retail|44000|Proposal|2027-03-05
Solar monitoring|Solway Energy|75000|Negotiation|2027-02-19
Campus wifi|Kestrel Education|52000|Qualified|2027-01-22
Tax portal|Tamar Accounting|26000|Proposal|2026-12-10
Crane hire system|Calder Construction|63000|Proposal|2026-11-18
Spa booking|Larkfield Hotels|15500|New|2026-10-29
Supplier portal|Marlow Supply|49000|Qualified|2026-09-10
Robotics pilot|Ashgrove Manufacturing|92000|Negotiation|2026-08-13
Case search|Pinnacle Legal|37000|Qualified|2026-06-30
Trial reporting|Orchard Biotech|41000|New|2026-05-20`};
let id = 0;
const board = {};
for (const s of STAGES) board[s.k] = raw[s.k].split('\n').map(l => {
  const [name, org, value, x, close] = l.split('|');
  return {id:++id, name, org, value:+value, prob: s.k==='Won'?100 : s.k==='Lost'?0 : +x, close, from: s.k==='Lost'?x:null};
});
let follow = [
 ['Send revised quote for the sensors','Ashgrove Manufacturing','Production line sensors','2027-03-15'],
 ['Call back about renewal terms','Beacon Insurance','Branch network renewal','2027-03-16'],
 ['Share reference from a similar clinic','Brightwater Health','Priya Nandan','2027-03-17'],
 ['Confirm start date for support','Halden Freight','Annual support contract','2027-03-18'],
 ['Email floor plans to the fit-out team','Pinnacle Legal','Headquarters refit','2027-03-19'],
 ['Check the scanner trial is booked','Marlow Supply','Warehouse scanners','2027-03-22'],
 ['Ask who signs off the payroll budget','Tamar Accounting','Owen Talbot','2027-03-24'],
 ['Send hotel wifi survey dates','Larkfield Hotels','Guest wifi upgrade','2027-03-30']
].map(([what,a,b,due]) => ({what,who:`${b}, ${a}`,due}));
const recent = [
 ['call','Agreed the scope, waiting on final numbers','Production line sensors','9:40 AM'],
 ['stage','Moved from Proposal to Negotiation','Annual support contract','9:05 AM'],
 ['email','Sent the draft contract for review','Annual support contract','Mar 17'],
 ['note','Budget holder is back on Monday','Headquarters refit','Mar 17'],
 ['stage','Moved from Qualified to Proposal','Cold chain monitoring','Mar 16'],
 ['call','Talked through the survey results','Cold chain monitoring','Mar 16'],
 ['email','Asked for the current payroll calendar','Payroll changeover','Mar 15'],
 ['stage','Moved from New to Qualified','Guest wifi upgrade','Mar 12'],
 ['stage','Moved from Negotiation to Won','Meeting room screens','Mar 11'],
 ['note','Wants screens fitted before April','Meeting room screens','Mar 11']];

const money = n => '$' + Math.round(n).toLocaleString('en-US');
const short = n => n>=1e6 ? '$'+(n/1e6).toFixed(2).replace(/0$/,'')+'M' : '$'+Math.round(n/1e3)+'K';
const MON = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const date = d => { if(!d) return ''; const [y,m,x]=d.split('-'); return `${MON[m-1]} ${+x}, ${y}`; };
const days = d => Math.round((Date.parse(d)-Date.parse(TODAY))/864e5);
const dueText = d => { const n=days(d); return n<-1?`${-n} days overdue`:n===-1?'1 day overdue':n===0?'Today':n===1?'Tomorrow':date(d).split(',')[0]; };
const sum = (a,f) => a.reduce((t,x)=>t+f(x),0);
const isLate = (d,s) => OPEN.some(o=>o.k===s) && d.close && d.close<TODAY;
const tot = k => ({n:board[k].length, v:sum(board[k],d=>d.value), e:sum(board[k],d=>d.value*d.prob/100)});
const plural = (n,w) => `${n} ${w}${n===1?'':'s'}`;

function figures(){
  const months=[]; for(let i=0;i<12;i++){const m=(3+i)%12; months.push({key:`${i<9?2026:2027}-${String(m+1).padStart(2,'0')}`,label:MON[m],year:i<9?2026:2027});}
  for(const m of months){const w=board.Won.filter(d=>d.close.startsWith(m.key)); m.n=w.length; m.v=sum(w,d=>d.value);}
  const open=OPEN.map(s=>({...s,...tot(s.k)}));
  const idx=k=>STAGES.findIndex(s=>s.k===k), all=[];
  for(const s of STAGES) for(const d of board[s.k]) all.push([s.k==='Lost'?idx(d.from):idx(s.k), d.value]);
  const funnel=STAGES.slice(0,5).map((s,i)=>({...s,v:sum(all.filter(a=>a[0]>=i),a=>a[1])}));
  const late=sum(OPEN,s=>board[s.k].filter(d=>isLate(d,s.k)).length), over=follow.filter(f=>f.due<TODAY).length;
  return {months,now:months[11],last:months[10],open,ov:sum(open,o=>o.v),oe:sum(open,o=>o.e),on:sum(open,o=>o.n),funnel,late,over,
    line: !late&&!over ? 'No overdue follow-ups and no late deals.' : `${over?plural(over,'follow-up')+(over===1?' is':' are'):'No follow-ups are'} overdue and ${late?plural(late,'deal')+(late===1?' is':' are'):'no deals are'} late.`};
}
const P={dash:'<path d="M3 3h7v9H3zM14 3h7v5h-7zM14 12h7v9h-7zM3 16h7v5H3z"/>',org:'<path d="M4 21V4h10v17M14 9h6v12M2 21h20M8 8h2M8 12h2M8 16h2"/>',con:'<circle cx="9" cy="8" r="4"/><path d="M2 21a7 7 0 0 1 14 0M16 4a4 4 0 0 1 0 8M19 21a7 7 0 0 0-3-5.700"/>',deal:'<path d="M3 8h18v12H3zM8 8V4h8v4M3 13h18"/>',pipe:'<path d="M4 4h4v16H4zM10 4h4v9h-4zM16 4h4v13h-4z"/>',plus:'<path d="M12 5v14M5 12h14"/>',call:'<path d="M5 3h4l2 5-3 2a12 12 0 0 0 6 6l2-3 5 2v4a2 2 0 0 1-2 2A17 17 0 0 1 3 5a2 2 0 0 1 2-2z"/>',email:'<path d="M3 5h18v14H3zM3 7l9 6 9-6"/>',note:'<path d="M5 3h10l4 4v14H5zM9 11h6M9 15h6"/>',stage:'<path d="M4 12h15M13 6l6 6-6 6"/>',tick:'<path d="M5 12l5 5 9-10"/>'};
const icon=n=>`<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${P[n]}</svg>`;
const followItem=f=>`<li class="fu"><button class="tick" data-done="${follow.indexOf(f)}" aria-label="Mark done: ${f.what}"></button><span class="what">${f.what}</span><span class="num ${f.due<TODAY?'when pill late':'when'}">${dueText(f.due)}</span><span class="who">${f.who}</span></li>`;
const actItem=([t,w,on,at])=>`<li class="act ${t}"><span class="ic">${icon(t)}</span><div><div>${w}</div><div class="who">${on}</div></div><span class="when num">${at}</span></li>`;
const lateTag='<span class="pill late">Late</span>';

function lineChart(F,w,h){
  const L=46,R=52,T=24,B=26,max=Math.ceil(Math.max(...F.months.map(m=>m.v))/5e4)*5e4;
  const x=i=>L+i*(w-L-R)/11, y=v=>h-B-v/max*(h-T-B), pts=F.months.map((m,i)=>[x(i),y(m.v)]);
  const path='M'+pts.map(p=>p.map(n=>n.toFixed(1)).join(' ')).join('L'), peak=F.months.reduce((b,m,i,a)=>m.v>a[b].v?i:b,0);
  let g=''; for(let v=0;v<=max;v+=5e4) g+=`<path d="M${L} ${y(v)}H${w-R}" stroke="#E3EAEC"/><text x="${L-10}" y="${y(v)+4}" text-anchor="end">${v?short(v):'$0'}</text>`;
  return `<svg class="chart" viewBox="0 0 ${w} ${h}" height="${h}" role="img" aria-label="Revenue won by month">${g}<path d="${path}L${x(11)} ${y(0)}L${x(0)} ${y(0)}Z" fill="#DDF8F0"/><path d="${path}" fill="none" stroke="#04775A" stroke-width="2.500" stroke-linejoin="round"/>`+
   [...new Set([peak,11])].map(i=>`<circle cx="${x(i)}" cy="${pts[i][1]}" r="5" fill="#04775A" stroke="#fff" stroke-width="2"/><text class="strong" x="${x(i)+(i===11?11:0)}" y="${pts[i][1]+(i===11?4:-12)}" text-anchor="${i===11?'start':'middle'}">${short(F.months[i].v)}</text>`).join('')+
   F.months.map((m,i)=>`<text x="${x(i)}" y="${h-6}" text-anchor="middle">${m.label}</text><rect class="hit" x="${x(i)-(w-L-R)/22}" y="${T}" width="${(w-L-R)/11}" height="${h-T-B}" data-tip="${m.label} ${m.year}\n${money(m.v)} won"/>`).join('')+`</svg>${table(F)}`;
}
function barChart(F,w,h){
  const T=20,B=24,step=w/12,bw=Math.min(24,step*.62),max=Math.max(...F.months.map(m=>m.n));
  return `<svg class="chart" viewBox="0 0 ${w} ${h}" height="${h}" role="img" aria-label="Deals won by month">`+F.months.map((m,i)=>{const H=m.n/max*(h-T-B),X=i*step+(step-bw)/2,Y=h-B-H;
   return `<path d="M${X} ${h-B}V${Y+4}q0-4 4-4h${bw-8}q4 0 4 4V${h-B}z" fill="#06D6A0"/><text class="strong" x="${X+bw/2}" y="${Y-6}" text-anchor="middle">${m.n}</text><text x="${X+bw/2}" y="${h-6}" text-anchor="middle">${step<32?m.label[0]:m.label}</text><rect class="hit" x="${i*step}" y="0" width="${step}" height="${h-B}" data-tip="${m.label} ${m.year}\n${plural(m.n,'deal')} won"/>`}).join('')+'</svg>';
}
const table=F=>`<div class="sr"><table><caption>Won by month</caption>${F.months.map(m=>`<tr><th>${m.label} ${m.year}</th><td>${money(m.v)}</td><td>${m.n}</td></tr>`).join('')}</table></div>`;

const cards=(k,tpl)=>`<ul class="cards" data-stage="${k}">${board[k].map(d=>`<li class="card" draggable="true" data-id="${d.id}">${tpl(d,k)}</li>`).join('')}</ul>`;
const addBtn=k=>`<button class="add" aria-label="Add deal in ${k}">${icon('plus')}Add deal</button>`;

function start(dashboard,pipeline){
  document.body.innerHTML='<nav class="side"><a class="name" href="#dashboard">Accountable</a><ul>'+[['Dashboard','dash','dashboard'],['Organizations','org'],['Contacts','con'],['Deals','deal'],['Pipeline','pipe','pipeline']].map(([t,i,h])=>`<li><a ${h?`href="#${h}"`:''} data-nav="${h||''}">${icon(i)}${t}</a></li>`).join('')+'</ul></nav><main></main><div id="tip"></div>';
  const main=document.querySelector('main'),tip=document.getElementById('tip');
  const draw=()=>{const v=location.hash==='#pipeline'?'pipeline':'dashboard'; main.className=v==='pipeline'?'board':'dash';
    const keep={}; main.querySelectorAll('.cards').forEach(c=>keep[c.dataset.stage]=c.scrollTop);
    (v==='pipeline'?pipeline:dashboard)(main,figures());
    main.querySelectorAll('.cards').forEach(c=>c.scrollTop=keep[c.dataset.stage]||0);
    document.querySelectorAll('[data-nav]').forEach(a=>a.classList.toggle('on',a.dataset.nav===v));};
  addEventListener('hashchange',()=>{main.innerHTML='';draw();scrollTo(0,0)}); addEventListener('resize',draw);
  document.fonts.ready.then(draw); draw();
  document.addEventListener('mousemove',e=>{const t=e.target.closest('[data-tip]'); tip.style.opacity=t?1:0; if(t){tip.textContent=t.dataset.tip; tip.style.left=Math.min(e.clientX+14,innerWidth-tip.offsetWidth-8)+'px'; tip.style.top=e.clientY+14+'px';}});
  document.addEventListener('click',e=>{const b=e.target.closest('[data-done]'); if(b){follow.splice(+b.dataset.done,1);draw();}});
  // Dragging follows the spec: probability, close date and totals all change on the drop.
  let held=null; const gap=document.createElement('li'); gap.className='gap';
  const place=(c,y)=>[...c.querySelectorAll('.card:not(.drag)')].find(n=>{const r=n.getBoundingClientRect();return y<r.top+r.height/2});
  main.addEventListener('dragstart',e=>{const c=e.target.closest('.card'); held=c; e.dataTransfer.setData('text/plain',c.dataset.id); setTimeout(()=>c.classList.add('drag'))});
  main.addEventListener('dragover',e=>{const c=e.target.closest('.cards')||e.target.closest('.col')?.querySelector('.cards'); if(!c||!held)return; e.preventDefault(); c.insertBefore(gap,place(c,e.clientY)||null)});
  main.addEventListener('dragend',()=>{held=null;gap.remove();document.querySelectorAll('.drag').forEach(x=>x.classList.remove('drag'))});
  main.addEventListener('drop',e=>{const c=gap.parentElement; if(!c||!held)return; e.preventDefault();
    const was=held.closest('.cards').dataset.stage,to=c.dataset.stage,next=place(c,gap.getBoundingClientRect().top+1);
    const i=board[was].findIndex(d=>d.id==held.dataset.id),[d]=board[was].splice(i,1);
    if(was!==to){const shut=s=>s==='Won'||s==='Lost'; d.prob=STAGES.find(s=>s.k===to).p; if(shut(to))d.close=TODAY; else if(shut(was))d.close=''; d.from=to==='Lost'?(was==='Won'?'Negotiation':was):null; recent.unshift(['stage',`Moved from ${was} to ${to}`,d.name,'Just now']); recent.length=10;}
    const j=next?board[to].findIndex(x=>x.id==next.dataset.id):-1; board[to].splice(j<0?board[to].length:j,0,d); held=null; gap.remove(); draw();});
}

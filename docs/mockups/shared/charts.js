// Charts for the chosen mockup. Every figure glides from what was last shown to the new value.
const $=i=>document.getElementById(i), clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const flat=F=>[...F.months.map(m=>m.v),...F.months.map(m=>m.n),...F.open.map(o=>o.v),...F.open.map(o=>o.e),...F.funnel.map(f=>f.v)];
let shown=null, raf=0, hot=null, hotStage=null, cur=null;
const still=matchMedia('(prefers-reduced-motion: reduce)').matches;

function glide(F){
  cancelAnimationFrame(raf); cur=F;
  const to=flat(F), from=shown||to.map(()=>0), same=from.every((v,i)=>v===to[i]), t0=performance.now(), T=still||same?0:1100;
  const step=t=>{ if(!$('line')){shown=to;return}
    const k=T?clamp((t-t0)/T,0,1):1, e=1-Math.pow(1-k,4); shown=k===1?to:from.map((v,i)=>v+(to[i]-v)*e); paint(); if(k<1)raf=requestAnimationFrame(step); };
  step(t0);
}
function paint(){
  const s=shown, V=s.slice(0,12), N=s.slice(12,24), ov=s.slice(24,28), oe=s.slice(28,32), fv=s.slice(32,37);
  const O=sum(ov,x=>x), E=sum(oe,x=>x);
  $('t0').textContent=money(V[11]); $('t1').textContent=Math.round(N[11]); $('t2').textContent=money(O); $('t3').textContent=money(E);
  $('g0').innerHTML=spark(V); $('g1').innerHTML=miniBars(N); $('g2').innerHTML=stack(ov,O); $('g3').innerHTML=ring(O?E/O:0);
  $('line').innerHTML=revenue(V,$('line').clientWidth,272); $('bars').innerHTML=deals(N,$('bars').clientWidth,196);
  $('open').innerHTML=openRows(ov,oe); $('fun').innerHTML=funnel(fv,$('fun').clientWidth,236);
}
// A smooth curve that never overshoots its points.
function curve(p){
  const n=p.length,d=[],m=[]; for(let i=0;i<n-1;i++)d[i]=(p[i+1][1]-p[i][1])/(p[i+1][0]-p[i][0]);
  m[0]=d[0];m[n-1]=d[n-2]; for(let i=1;i<n-1;i++)m[i]=d[i-1]*d[i]<=0?0:2*d[i-1]*d[i]/(d[i-1]+d[i]);
  return p.slice(1).map((b,i)=>{const a=p[i],h=(b[0]-a[0])/3;return `C${a[0]+h} ${a[1]+m[i]*h} ${b[0]-h} ${b[1]-m[i+1]*h} ${b[0]} ${b[1]}`});
}
const svg=(w,h,label,body)=>`<svg class="chart" viewBox="0 0 ${w} ${h}" height="${h}" ${label?`role="img" aria-label="${label}"`:'aria-hidden="true"'}>${body}</svg>`;

function spark(V){const w=92,h=40,mx=Math.max(1,...cur.months.map(m=>m.v)),p=V.map((v,i)=>[3+i*(w-9)/11,h-4-v/mx*(h-10)]);
  return svg(w,h,'',`<path d="M${p[0]}${curve(p).join('')}" fill="none" stroke="#04775A" stroke-width="2.500" stroke-linecap="round"/><circle cx="${p[11][0]}" cy="${p[11][1]}" r="4" fill="#06D6A0" stroke="#04775A" stroke-width="2"/>`);}
function miniBars(N){const mx=Math.max(1,...cur.months.map(m=>m.n));return svg(92,40,'',N.slice(4).map((v,i)=>{const h=Math.max(4,v/mx*36);return `<rect x="${i*12}" y="${40-h}" width="7" height="${h}" rx="3.500" fill="${i===7?'#04775A':'#06D6A0'}"/>`}).join(''));}
function stack(v,O){let x=0;return svg(92,40,'',v.map((a,i)=>{const w=O?a/O*92:0,r=`<rect x="${x}" y="13" width="${Math.max(0,w-3)}" height="14" rx="4" fill="${OPEN[i].c}"/>`;x+=w;return r}).join(''));}
function ring(k){const c=2*Math.PI*19;return svg(92,48,'',`<g transform="translate(66 24)"><circle r="19" fill="none" stroke="#DDF8F0" stroke-width="7"/><circle r="19" fill="none" stroke="#06D6A0" stroke-width="7" stroke-linecap="round" stroke-dasharray="${c*k} ${c}" transform="rotate(-90)"/><text class="strong" y="4" text-anchor="middle" style="font-size:11px">${Math.round(k*100)}%</text></g>`);}

const N12=()=>shown.slice(12,24);
const LX=w=>i=>50+i*(w-50-34)/11;
function revenue(V,w,h){
  const T=34,B=30,mx=Math.ceil(Math.max(1,...cur.months.map(m=>m.v))/5e4)*5e4,x=LX(w),y=v=>h-B-v/mx*(h-T-B),p=V.map((v,i)=>[x(i),y(v)]),c=curve(p),base=y(0);
  const avg=sum(cur.months.slice(0,11),m=>m.v)/11, peak=cur.months.reduce((b,m,i,a)=>m.v>a[b].v?i:b,0), d=`M${p[0]}${c.slice(0,10).join('')}`, tail=`M${p[10]}${c[10]}`;
  let g='<defs><linearGradient id="sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#06D6A0" stop-opacity=".5"/><stop offset="1" stop-color="#06D6A0" stop-opacity=".03"/></linearGradient></defs>';
  for(let v=0;v<=mx;v+=1e5/2) g+=`<path d="M50 ${y(v)}H${w-34}" stroke="#E9EFF1"/><text x="38" y="${y(v)+4}" text-anchor="end">${v?short(v):'$0'}</text>`;
  if(hot!==null) g+=`<rect x="${x(hot)-22}" y="${T-20}" width="44" height="${h-T-B+20}" rx="10" fill="#E3EAEC" opacity=".7"/>`;
  g+=`<path d="${d}L${x(10)} ${base}L${x(0)} ${base}Z" fill="url(#sea)"/><path d="${tail}L${x(11)} ${base}L${x(10)} ${base}Z" fill="url(#sea)" opacity=".4"/>`+
    `<path d="M50 ${y(avg)}H${w-34}" stroke="#6B8591" stroke-dasharray="2 5" stroke-linecap="round"/><text x="56" y="${y(avg)-8}">Average ${short(avg)}</text>`+
    `<path d="${d}" fill="none" stroke="#04775A" stroke-width="3.500" stroke-linecap="round"/><path d="${tail}" fill="none" stroke="#04775A" stroke-width="3" stroke-dasharray="1 7" stroke-linecap="round"/>`;
  const dot=(i,r)=>`<circle cx="${p[i][0]}" cy="${p[i][1]}" r="${r+5}" fill="#06D6A0" opacity=".3"/><circle cx="${p[i][0]}" cy="${p[i][1]}" r="${r}" fill="#06D6A0" stroke="#04775A" stroke-width="2.500"/>`;
  g+=hot===null?dot(peak,5)+`<text class="strong" x="${p[peak][0]}" y="${p[peak][1]-17}" text-anchor="middle">${short(V[peak])}</text>`+(peak===11?'':dot(11,5)):dot(hot,7);
  g+=cur.months.map((m,i)=>`<text x="${x(i)}" y="${h-7}" text-anchor="middle" ${i===hot?'class="strong"':''}>${m.label}</text>`).join('');
  return svg(w,h,'Revenue won by month',g);
}
function deals(N,w,h){
  const T=8,B=24,mx=Math.max(1,...cur.months.map(m=>m.n)),s=w/12,bw=Math.min(20,s*.68),H=h-T-B;
  return svg(w,h,'Deals won by month',cur.months.map((m,i)=>{const X=i*s+(s-bw)/2,b=N[i]?Math.max(bw,N[i]/mx*H):0,on=i===hot,Y=h-B-b;
    return `<g opacity="${hot===null||on?1:.4}"><rect x="${X}" y="${T}" width="${bw}" height="${H}" rx="${bw/2}" fill="#EEF3F4"/><rect x="${X}" y="${Y}" width="${bw}" height="${b}" rx="${bw/2}" fill="${on?'#04775A':i===11?'#8CEBD1':'#06D6A0'}"/>${b?`<text class="strong" x="${X+bw/2}" y="${Y+bw/2+5}" text-anchor="middle" style="font-size:12px;${on?'fill:#fff':''}">${Math.round(N[i])}</text>`:''}</g><text x="${X+bw/2}" y="${h-6}" text-anchor="middle" style="font-size:10.5px" ${on?'class="strong"':''}>${m.label}</text>`}).join(''));
}
function openRows(v,e){const mx=Math.max(1,...cur.open.map(o=>o.v));
  return cur.open.map((o,i)=>`<div class="or" data-s="${i}" style="opacity:${hotStage===null||hotStage===i?1:.35}"><div class="r"><span><b>${o.k}</b> <span class="muted">${plural(o.n,'deal')}</span></span><span class="num"><b>${short(e[i])}</b> <span class="muted">of ${short(v[i])}</span></span></div><div class="t" style="width:${v[i]/mx*100}%;background:${o.b}"><i style="width:${v[i]?e[i]/v[i]*100:0}%;background:${o.c}"></i></div></div>`).join('');}
function funnel(v,w,h){
  const top=34,bot=30,s=w/5,mid=top+(h-top-bot)/2,full=h-top-bot,mx=Math.max(1,cur.funnel[0].v),half=i=>Math.max(1,v[Math.min(i,4)]/mx*full/2);
  // one continuous outline, cut into stages
  const shape=(i,pad)=>{const a=half(i)+pad,b=half(i+1)+pad,x=i*s,e=x+s,f=x+s*.36,c=s*.32,r=i===0?14:0,z=i===4?14:0;
    return `M${x+r} ${mid-a}H${f}C${f+c} ${mid-a} ${e-c} ${mid-b} ${e-z} ${mid-b}${z?`q${z} 0 ${z} ${z}`:''}V${mid+b-z}${z?`q0 ${z} ${-z} ${z}`:''}C${e-c} ${mid+b} ${f+c} ${mid+a} ${f} ${mid+a}H${x+r}${r?`q${-r} 0 ${-r} ${-r}`:''}V${mid-a+r}${r?`q0 ${-r} ${r} ${-r}`:''}Z`};
  return svg(w,h,'Sales funnel: value reaching each stage',cur.funnel.map((f,i)=>{const on=hotStage===null||hotStage===i,ink=i>2?'#fff':'#073B4C',x=i*s;
    return `<g data-s="${i}" opacity="${on?1:.35}"><path d="${shape(i,0)}" fill="${i===3?f.t:f.c}"/>${i?`<path d="M${x} ${mid-half(i)-1}V${mid+half(i)+1}" stroke="#fff" stroke-width="3"/>`:''}<text x="${x+(i?14:2)}" y="16" style="font:600 14px 'Instrument Sans';fill:#073B4C;letter-spacing:0">${f.k}</text><text x="${x+14}" y="${mid+2}" style="font-size:21px;font-weight:650;letter-spacing:-.06em;fill:${ink}">${short(v[i])}</text><text x="${x+14}" y="${mid+20}" style="fill:${ink}">${Math.round(v[i]/mx*100)}%</text><text x="${x+(i?14:2)}" y="${h-4}" style="font:13px 'Instrument Sans';letter-spacing:0">${i<4?Math.round(cur.funnel[i+1].v/Math.max(1,f.v)*100)+'% moved on':plural(Math.round(sum(N12(),x=>x)),'deal')+' won'}</text><rect x="${x}" y="0" width="${s}" height="${h}" fill="transparent"/></g>`}).join(''));
}
// One card follows whichever mark is pointed at, and months are linked across both charts.
function card(html,x,y){const c=$('cardtip'); c.innerHTML=html; c.style.opacity=1; c.style.left=clamp(x-c.offsetWidth/2,216,innerWidth-c.offsetWidth-8)+'px'; c.style.top=(y-c.offsetHeight-16<8?y+24:y-c.offsetHeight-16)+'px';}
function off(){if(hot===null&&hotStage===null)return; hot=hotStage=null; $('cardtip').style.opacity=0; if($('line'))paint();}
function pickMonth(i){if(!$('line'))return; if(i!==hot){hot=i;hotStage=null;paint();}
  const m=cur.months[i],b=cur.months[i-1],r=$('line').getBoundingClientRect(),mx=Math.ceil(Math.max(...cur.months.map(z=>z.v))/5e4)*5e4,df=b?m.v-b.v:0;
  card(`<span>${m.label} ${m.year}${i===11?', so far':''}</span><b class="num">${money(m.v)}</b><span>${plural(m.n,'deal')} won</span>${b?`<span>${money(Math.abs(df))} ${df<0?'less':'more'} than ${b.label}</span>`:''}`,r.left+LX(r.width)(i),r.top+272-30-m.v/mx*208);}
function pickStage(i,x,y,src){if(hotStage!==i||hot!==null){hotStage=i;hot=null;paint();}
  const f=cur.funnel[i],o=cur.open[i],n=cur.funnel[i+1];
  card(src==='fun'?`<span>${f.k}</span><b class="num">${money(f.v)}</b><span>reached this stage</span>${n?`<span>${money(n.v)} moved on</span>`:''}`:`<span>${o.k}, ${plural(o.n,'open deal')}</span><b class="num">${money(o.e)}</b><span>expected of ${money(o.v)}</span>`,x,y);}
function wire(){
  const at=(el,e,f)=>{const r=el.getBoundingClientRect();pickMonth(clamp(f(e.clientX-r.left,r.width),0,11));};
  $('line').onpointermove=e=>at($('line'),e,(x,w)=>Math.round((x-50)/((w-84)/11))); $('bars').onpointermove=e=>at($('bars'),e,(x,w)=>Math.floor(x/w*12));
  for(const id of ['open','fun']) $(id).onpointermove=e=>{const g=e.target.closest('[data-s]'); if(g)pickStage(+g.dataset.s,e.clientX,e.clientY,id);};
  for(const id of ['line','bars','open','fun']) $(id).onpointerleave=off;
  $('line').onkeydown=e=>{const d={ArrowLeft:-1,ArrowRight:1}[e.key]; if(d){e.preventDefault();pickMonth(clamp((hot??(d>0?-1:12))+d,0,11));} if(e.key==='Escape')off();}; $('line').onblur=off;
}

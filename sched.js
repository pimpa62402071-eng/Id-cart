// ตารางแข่ง: ฟังก์ชันที่ใช้ร่วมกันระหว่างแอปเจ้าหน้าที่ (index.html) และหน้าสำหรับผู้ชม (schedule.html)
(function(){
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const catOf=t=>(t&&t.cat)||'';
const toMin=s=>{const m=/^(\d{1,2}):(\d{2})/.exec(s||'');return m?+m[1]*60+ +m[2]:null};
const fromMin=n=>`${String(Math.floor(n/60)%24).padStart(2,'0')}:${String(n%60).padStart(2,'0')}`;
const has=m=>m.sa!=null&&m.sb!=null&&m.sa!==''&&m.sb!=='';
// จบแล้ว = มีสกอร์และไม่ได้อยู่ระหว่างแข่ง (m.live)
const done=m=>has(m)&&!m.live;
// กำลังแข่ง = กรรมการกดเริ่มแล้ว หรืออยู่ในช่วงเวลาแข่งตามตารางและยังไม่จบ
const isLive=(m,now,dur)=>!done(m)&&!bye(m)&&m.a!=null&&m.b!=null&&(!!m.live||!!now&&m.day===now.day&&toMin(m.time)!=null&&now.min>=toMin(m.time)&&now.min<toMin(m.time)+(dur||30));
const cardsHTML=(m,s)=>{const ev=(m.ev||[]).filter(e=>e.s===s);
 if(ev.length)return ev.map(e=>`<span class="${e.c==='r'?'rc':'yc'} n" title="${e.c==='r'?'ใบแดง':'ใบเหลือง'}${e.no?' เบอร์ '+esc(e.no):''}${e.min?' นาทีที่ '+e.min:''}">${e.no?esc(e.no):''}</span>`).join('');
 const y=+m['y'+s]||0,r=+m['r'+s]||0;return (y?`<span class="yc" title="ใบเหลือง">${y}</span>`:'')+(r?`<span class="rc" title="ใบแดง">${r}</span>`:'')};
const bye=m=>m.stage==='k'&&m.rnd===m.r0&&(m.a==null)!==(m.b==null);
function win(m){
 if(bye(m))return m.a??m.b;
 if(!done(m))return null;
 if(+m.sa>+m.sb)return m.a;if(+m.sb>+m.sa)return m.b;
 return m.w&&(m.w===m.a||m.w===m.b)?m.w:null;
}
const lose=m=>{const w=win(m);return w==null||bye(m)?null:w===m.a?m.b:m.a};
const koName=n=>({2:'ชิงชนะเลิศ',4:'รองชนะเลิศ',8:'ก่อนรองชนะเลิศ'}[n]||`รอบ ${n} ทีม`);
const rname=m=>m.stage==='k'?koName(m.rnd):m.rname?m.rname+(m.grp?' · สาย '+m.grp:''):m.grp?'สาย '+m.grp:'';
const sortM=ms=>[...ms].sort((x,y)=>(x.day??0)-(y.day??0)||(toMin(x.time)??9999)-(toMin(y.time)??9999)||(x.court||0)-(y.court||0)||(y.rnd||0)-(x.rnd||0)||(x.slot||0)-(y.slot||0)||String(x.id).localeCompare(String(y.id)));
function numbers(ms){const n={};let i=0;const used=new Set(ms.filter(m=>m.no).map(m=>+m.no));for(const m of sortM(ms)){if(bye(m))continue;if(m.no){n[m.id]=+m.no;continue}do i++;while(used.has(i));n[m.id]=i}return n}
const groups=(teams,cat)=>[...new Set(teams.filter(t=>catOf(t)===cat&&t.grp).map(t=>t.grp))].sort();
// วิธีตัดสินเมื่อชนะเท่ากัน: 'lot' = ดูผลที่พบกัน (2 ทีม) แล้วจับสลาก / 'gd' = ผลต่างประตู ประตูได้ ใบน้อยกว่า แล้วจับสลาก
let TB='lot';const setTB=v=>{TB=v==='gd'?'gd':'lot'};
const gKey=r=>TB==='lot'?[r.W]:[r.W,r.F-r.A,r.F,-(r.Rd*3+r.Y)];
const keyEq=(x,y)=>{const a=gKey(x),b=gKey(y);return a.every((v,i)=>v===b[i])};
const gMatches=(ms,cat,grp)=>ms.filter(m=>m.stage==='g'&&m.cat===cat&&m.grp===grp&&!bye(m));
const complete=(ms,cat,grp)=>{const g=gMatches(ms,cat,grp);return g.length>0&&g.every(done)};
function standings(teams,ms,cat,grp){
 const rows={};teams.filter(t=>catOf(t)===cat&&t.grp===grp).forEach(t=>rows[t.id]={t,P:0,W:0,D:0,L:0,F:0,A:0,Y:0,Rd:0});
 for(const m of ms){if(m.cat!==cat)continue;for(const s of ['a','b']){const r=rows[m[s]];if(r){r.Y+=+m['y'+s]||0;r.Rd+=+m['r'+s]||0}}}
 for(const m of ms){if(m.stage!=='g'||m.cat!==cat||m.grp!==grp||!done(m))continue;const a=rows[m.a],b=rows[m.b];if(!a||!b)continue;
  const sa=+m.sa,sb=+m.sb;a.P++;b.P++;a.F+=sa;a.A+=sb;b.F+=sb;b.A+=sa;
  if(sa>sb){a.W++;b.L++}else if(sb>sa){b.W++;a.L++}else{a.D++;b.D++}}
 const nm=(x,y)=>String(x.t.name).localeCompare(String(y.t.name),'th');
 const arr=Object.values(rows).sort((x,y)=>{const a=gKey(x),b=gKey(y);for(let i=0;i<a.length;i++)if(a[i]!==b[i])return b[i]-a[i];return nm(x,y)});
 const out=[];for(let i=0;i<arr.length;){let j=i+1;while(j<arr.length&&keyEq(arr[i],arr[j]))j++;const blk=arr.slice(i,j);
  if(blk.length>1){let h2h=false;
   if(TB==='lot'&&blk.length===2){const m=ms.find(m=>m.stage==='g'&&m.cat===cat&&m.grp===grp&&done(m)&&[m.a,m.b].includes(blk[0].t.id)&&[m.a,m.b].includes(blk[1].t.id)),w=m&&win(m);
    if(w!=null){if(w===blk[1].t.id)blk.reverse();blk[0].h2h=blk[1].h2h=true;h2h=true}}
   if(!h2h){const all=blk.every(r=>r.t.lot!=null);if(all){blk.sort((x,y)=>x.t.lot-y.t.lot);blk.forEach(r=>r.byLot=true)}else{blk.sort(nm);blk.forEach(r=>{r.tie=true;r.tieN=blk.length})}}}
  out.push(...blk);i=j}
 return out;
}
// จัดคู่พบกันหมด (circle method) คืนค่าเป็นรายการรอบ แต่ละรอบเป็นรายการคู่ [a,b]
function roundRobin(ids){const a=[...ids];if(a.length<2)return [];if(a.length%2)a.push(null);const n=a.length,rs=[];
 for(let r=0;r<n-1;r++){const ps=[];for(let i=0;i<n/2;i++){const x=a[i],y=a[n-1-i];if(x!=null&&y!=null)ps.push(r%2?[y,x]:[x,y])}rs.push(ps);a.splice(1,0,a.pop())}
 return rs}
// ส่งผู้ชนะไปคู่ถัดไปของสายน็อกเอาต์ คืนรายการคู่ที่เปลี่ยน
function propagate(ms,cat){const ko=ms.filter(m=>m.stage==='k'&&m.cat===cat),ch=[];
 const at=(r,s)=>ko.find(m=>m.rnd===r&&m.slot===s);
 for(const m of [...ko].sort((x,y)=>y.rnd-x.rnd)){if(m.rnd<=2)continue;const nx=at(m.rnd/2,Math.floor(m.slot/2));if(!nx)continue;
  const side=m.slot%2?'b':'a',w=win(m)??null;if(nx[side]!==w){nx[side]=w;ch.push(nx)}}
 return ch}
// ลำดับตำแหน่งมาตรฐานของการวางมือวาง (1 พบ N, ...)
function seedOrder(n){let o=[1];while(o.length<n){const m=o.length*2+1;o=o.flatMap(x=>[x,m-x])}return o}
// สร้างคู่รอบแรกของน็อกเอาต์จากอันดับในสาย คืน {size, pairs:[[a,b],...]} (null = ผ่านอัตโนมัติ)
function koPairs(teams,ms,cat,q){
 const gs=groups(teams,cat),st=Object.fromEntries(gs.map(g=>[g,standings(teams,ms,cat,g).map(r=>r.t.id)]));
 if(q===2&&gs.length%2===0&&gs.length>=2){const top=[],bot=[];
  for(let i=0;i<gs.length;i+=2){const A=st[gs[i]],B=st[gs[i+1]];top.push([A[0],B[1]]);bot.push([B[0],A[1]])}
  const pairs=[...top,...bot].map(p=>p.map(x=>x??null));let size=pairs.length*2;
  return {size,pairs}}
 const seeds=[];for(let k=0;k<q;k++)for(const g of gs)if(st[g][k]!=null)seeds.push(st[g][k]);
 let size=2;while(size<seeds.length)size*=2;
 const ord=seedOrder(size),pairs=[];for(let i=0;i<size;i+=2)pairs.push([seeds[ord[i]-1]??null,seeds[ord[i+1]-1]??null]);
 return {size,pairs}}

function name(T,id){const t=T[id];return t?esc(t.name):'<i class="tbd">ไม่พบทีม</i>'}
// ป้ายทีมที่ยังไม่รู้ผล เช่น "ที่ 1 สาย A", "ผู้ชนะคู่ที่ 43", "ผู้แพ้คู่ที่ 64"
const srcTxt=x=>!x?'':x.t==='g'?`ที่ ${x.rank} สาย ${x.grp}`:x.t==='w'?`ผู้ชนะคู่ที่ ${x.no}`:x.t==='l'?`ผู้แพ้คู่ที่ ${x.no}`:'';
// เติมทีมจากผลคู่ก่อนหน้า (ชนะ/แพ้คู่ที่ N) อัตโนมัติ คืนจำนวนคู่ที่เปลี่ยน
function resolve(ms,teams){let n=0;const cache={};
 for(let pass=0;pass<4;pass++)for(const m of ms)for(const s of ['a','b']){const S_=s.toUpperCase(),x=m['src'+S_];if(!x||m['lock'+S_])continue;
  if(x.t==='g'){if(!teams)continue;if(m[s]!=null&&!m['auto'+S_])continue;const k=m.cat+'|'+x.grp;
   if(!(k in cache))cache[k]=complete(ms,m.cat,x.grp)?standings(teams,ms,m.cat,x.grp):null;const r=cache[k]?.[x.rank-1],v=r&&!r.tie?r.t.id:null;
   if((m[s]??null)!==v){m[s]=v;n++}if(v!=null)m['auto'+S_]=true;else delete m['auto'+S_];continue}
  const pv=ms.find(y=>+y.no===+x.no);const v=pv?(x.t==='w'?win(pv):lose(pv))??null:null;if((m[s]??null)!==v){m[s]=v;n++}}
 return n}
function side(m,s,ctx){const id=m[s];if(id!=null)return name(ctx.T,id);
 const st=srcTxt(m['src'+s.toUpperCase()]);if(st)return `<i class="tbd">${esc(st)}</i>`;
 if(m.stage==='k'&&m.rnd!==m.r0){const pv=ctx.ms.find(x=>x.stage==='k'&&x.cat===m.cat&&x.rnd===m.rnd*2&&x.slot===m.slot*2+(s==='b'?1:0));
  if(pv)return `<i class="tbd">ผู้ชนะ${ctx.num[pv.id]?' คู่ที่ '+ctx.num[pv.id]:''}</i>`}
 return '<i class="tbd">รอทีม</i>'}
function card(m,ctx){
 const w=win(m),d=done(m),h=has(m),n=ctx.num[m.id],live=isLive(m,ctx.now,ctx.dur);
 if(bye(m))return `<div class="mc bye"><div class="mh"><span>${esc(rname(m))}</span></div><div class="mt"><b>${side(m,m.a!=null?'a':'b',ctx)}</b> <span class="mute">ผ่านเข้ารอบอัตโนมัติ (บาย)</span></div></div>`;
 const sc=s=>h?esc(m['s'+s]):'–',pk=d&&+m.sa===+m.sb&&w?' <small>(ตัดสินผู้ชนะ)</small>':'';
 return `<div class="mc ${d?'done':''} ${live?'live':''}" ${ctx.edit?`data-m="${esc(m.id)}" role="button" tabindex="0"`:''}>
 <div class="mh">${n?`<b>คู่ที่ ${n}</b>`:''}${m.time?`<span>${esc(m.time)} น.</span>`:''}${m.court?`<span>สนาม ${esc(m.court)}</span>`:''}<span class="rn">${esc(rname(m))}${ctx.showCat&&m.cat?' · '+esc(m.cat):''}</span>${live?'<span class="lv">● LIVE</span>':d?'<span class="ft">จบแล้ว</span>':''}</div>
 <div class="mt"><span class="tn ${d&&w===m.a?'w':''}">${side(m,'a',ctx)}<span class="cds">${cardsHTML(m,'a')}</span></span><span class="sc ${live&&h?'on':''}">${sc('a')}<i>:</i>${sc('b')}</span><span class="tn r ${d&&w===m.b?'w':''}"><span class="cds">${cardsHTML(m,'b')}</span>${side(m,'b',ctx)}</span></div>${pk}</div>`}
// แผงใหญ่ด้านบน: คู่ที่กำลังแข่ง (ถ้าไม่มี แสดงคู่ถัดไป)
function heroHTML(ms,ctx){
 const lv=sortM(ms.filter(m=>isLive(m,ctx.now,ctx.dur)));
 let list=lv,title='กำลังแข่งขัน';
 if(!lv.length){if(!ctx.now)return '';const nx=sortM(ms.filter(m=>!done(m)&&!bye(m)&&m.day===ctx.now.day&&toMin(m.time)!=null&&toMin(m.time)>ctx.now.min));
  if(!nx.length)return '';const t=nx[0].time;list=nx.filter(m=>m.time===t);title='คู่ถัดไป · '+esc(t)+' น.'}
 const mins=m=>m.live&&m.t0?Math.max(0,Math.floor((Date.now()-Date.parse(m.t0))/60000))+"'":'';
 return `<div class="hero2 ${lv.length?'on':''}"><div class="h2t">${lv.length?'<span class="dot"></span>':''}${title}</div><div class="h2g">${list.map(m=>`<div class="hm" ${ctx.edit?`data-m="${esc(m.id)}" role="button" tabindex="0"`:''}>
 <div class="hmh">${m.court?`สนาม ${esc(m.court)}`:''}${ctx.num[m.id]?` · คู่ที่ ${ctx.num[m.id]}`:''} · ${esc(rname(m))}${m.cat?' · '+esc(m.cat):''}${lv.length&&mins(m)?` <b class="mn">${mins(m)}</b>`:''}</div>
 <div class="hmr"><div class="ht">${side(m,'a',ctx)}<div class="cds">${cardsHTML(m,'a')}</div></div><div class="hs">${has(m)?esc(m.sa):lv.length?'0':'–'}<i>:</i>${has(m)?esc(m.sb):lv.length?'0':'–'}</div><div class="ht">${side(m,'b',ctx)}<div class="cds">${cardsHTML(m,'b')}</div></div></div></div>`).join('')}</div></div>`}
function listHTML(ms,ctx,dayLabel){
 const out=[];let cur=null;for(const m of sortM(ms)){if(m.day!==cur){cur=m.day;out.push(`<h3 class="dh">${esc(dayLabel(cur))}</h3>`)}out.push(card(m,ctx))}
 return out.join('')||'<p class="mute">ยังไม่มีตารางแข่ง</p>'}
function tableHTML(teams,ms,cat,edit){
 const gs=groups(teams,cat);if(!gs.length)return '<p class="mute">ยังไม่ได้แบ่งสาย</p>';
 return gs.map(g=>{const st=standings(teams,ms,cat,g),cp=complete(ms,cat,g),tied=st.filter(r=>r.tie),lots=st.some(r=>r.byLot);
  const ban=cp&&tied.length?`<div class="tieb">⚠ <b>ชนะเท่ากัน ${tied.length} ทีม</b>${tied.length>2?' (งูกินหาง)':''}: ${tied.map(r=>esc(r.t.name)).join(', ')} — ต้อง<b>จับสลาก</b>เพื่อหาอันดับ${edit?`<br><button class="pri sm" data-lot="${esc(g)}" data-cat="${esc(cat)}">🎲 บันทึกผลจับสลาก</button>`:'<br><small>รอผลจับสลากจากกรรมการ</small>'}</div>`:lots&&edit?`<div class="tieb ok">🎲 อันดับที่ชนะเท่ากันตัดสินด้วยการจับสลากแล้ว <button class="sm" data-lot="${esc(g)}" data-cat="${esc(cat)}">แก้ไขผลจับสลาก</button></div>`:'';
  return `<div class="stt"><h3>สาย ${esc(g)}${cp?' <small class="fin">จบรอบแบ่งสาย</small>':''}</h3>${ban}<table class="st"><thead><tr><th>#</th><th class="l">ทีม</th><th title="แข่ง">แข่ง</th><th class="hw" title="ชนะ">ชนะ</th><th title="เสมอ">เสมอ</th><th title="แพ้">แพ้</th><th title="ได้-เสีย">ได้-เสีย</th><th title="ใบเหลือง"><span class="yc"></span></th><th title="ใบแดง"><span class="rc"></span></th></tr></thead><tbody>${
  st.map((r,i)=>`<tr class="${r.t.out?'out':''} ${r.tie&&cp?'tier':''}"><td><span class="rk r${i+1}">${r.tie&&cp?'?':i+1}</span></td><td class="l"><b>${esc(r.t.name)}</b>${r.byLot?' <small class="lotb">🎲 จับสลาก</small>':''}${r.h2h&&cp?' <small class="lotb">ชนะกันเอง</small>':''}${r.t.out?' <small class="xo">ตกรอบ</small>':''}</td><td>${r.P}</td><td class="hw"><b>${r.W}</b></td><td>${r.D}</td><td>${r.L}</td><td>${r.F}-${r.A}</td><td>${r.Y||''}</td><td>${r.Rd||''}</td></tr>`).join('')}</tbody></table></div>`}).join('')+
 `<p class="mute small">เรียงอันดับตามจำนวนครั้งที่ชนะ ${TB==='lot'?'ถ้าชนะเท่ากัน 2 ทีม ดูผลที่พบกันเอง ถ้าเท่ากัน 3 ทีมขึ้นไป (งูกินหาง) หรือพบกันแล้วเสมอ ตัดสินด้วยการจับสลาก':'ถ้าเท่ากันดูผลต่างประตู ประตูที่ทำได้ ใบเหลือง/แดงที่น้อยกว่า ถ้ายังเท่ากันตัดสินด้วยการจับสลาก'} · <span class="yc"></span> ใบเหลือง <span class="rc"></span> ใบแดง (รวมทุกนัด)</p>`}
function bracketHTML(ms,cat,ctx){
 const kx=ms.filter(m=>m.stage==='x'&&m.cat===cat);
 if(kx.length&&!ms.some(m=>m.stage==='k'&&m.cat===cat)){const rs=[];for(const m of [...kx].sort((a,b)=>(+a.no||0)-(+b.no||0)))if(!rs.includes(m.rname||''))rs.push(m.rname||'');
  const fin=kx.find(m=>/ชิงชนะเลิศ/.test(m.rname||'')),th=kx.find(m=>/ที่\s*3/.test(m.rname||'')),cw=fin&&win(fin),tw=th&&win(th);
  return `${cw!=null?`<div class="champ">🏆 แชมป์: <b>${name(ctx.T,cw)}</b> · รองแชมป์: <b>${name(ctx.T,lose(fin))}</b>${tw!=null?` · ที่ 3: <b>${name(ctx.T,tw)}</b>`:''}</div>`:''}<div class="br">${rs.map(r=>`<div class="bc"><h3>${esc(r||'รอบน็อกเอาต์')}</h3>${kx.filter(m=>(m.rname||'')===r).sort((a,b)=>(+a.no||0)-(+b.no||0)).map(m=>card(m,ctx)).join('')}</div>`).join('')}</div>`}
 const ko=ms.filter(m=>m.stage==='k'&&m.cat===cat);if(!ko.length)return '<p class="mute">ยังไม่มีรอบน็อกเอาต์</p>';
 const rs=[...new Set(ko.map(m=>m.rnd))].sort((a,b)=>b-a);
 const champ=ko.find(m=>m.rnd===2),cw=champ&&win(champ);
 return `${cw!=null?`<div class="champ">🏆 แชมป์: <b>${name(ctx.T,cw)}</b></div>`:''}<div class="br">${rs.map(r=>`<div class="bc"><h3>${koName(r)}</h3>${ko.filter(m=>m.rnd===r).sort((a,b)=>a.slot-b.slot).map(m=>card(m,ctx)).join('')}</div>`).join('')}</div>`}
window.SCH={setTB,complete,gMatches,srcTxt,resolve,esc,catOf,toMin,fromMin,has,isLive,heroHTML,done,bye,win,lose,koName,rname,sortM,numbers,groups,standings,roundRobin,propagate,koPairs,card,listHTML,tableHTML,bracketHTML};
})();

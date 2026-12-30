GT.c4={n:'Connect 4',d:'Drop discs and line up four in a row before your friend does.',pp:'2 players',min:2,max:2,c:'#6d4aff',c2:'#3d22c4',
 init:pl=>({b:'.'.repeat(42),t:pl[0],last:-1,mv:0}),turn:G=>G.st.t,
 line(b,i){const r=Math.floor(i/7),c=i%7,p=b[i];for(const [dr,dc] of [[0,1],[1,0],[1,1],[1,-1]]){const cells=[i];for(const s of [1,-1]){let rr=r+dr*s,cc=c+dc*s;while(rr>=0&&rr<6&&cc>=0&&cc<7&&b[rr*7+cc]===p){cells.push(rr*7+cc);rr+=dr*s;cc+=dc*s;}}if(cells.length>=4)return cells;}return null;},
 mount(G,el){el.innerHTML='<div class="gpad"><div class="c4st"></div><div class="c4"></div></div>';el.querySelector('.c4').addEventListener('click',e=>{const b=e.target.closest('[data-col]');if(b)GT.c4.move(GAMES[GV],+b.dataset.col);});},
 update(G,el){const st=G.st,pl=plOf(G),my=st.t===ME&&isPl(G);const w=st.last>=0?GT.c4.line(st.b,st.last):null;
  el.querySelector('.c4st').innerHTML=statusLine(my?'Your turn: pick a column':nm1(st.t)+"'s turn",my)+`<p class="note" style="text-align:center;margin-top:-6px"><span style="color:#ff2a55">●</span> ${esc(nm1(pl[0]))} vs <span style="color:#ffc53d">●</span> ${esc(nm1(pl[1]))}</p>`;
  const bd=el.querySelector('.c4');bd.classList.toggle('can',!!my);bd.innerHTML=[...st.b].map((v,i)=>`<button type="button" data-col="${i%7}" class="${v==='r'?'r':v==='y'?'y':''} ${i===st.last?'lastm':''} ${w&&w.includes(i)?'w':''}" aria-label="Column ${i%7+1}"></button>`).join('');},
 move(G,c){const st=G.st;if(G.status!=='playing'||st.t!==ME)return;const pl=plOf(G);let r=5;while(r>=0&&st.b[r*7+c]!=='.')r--;if(r<0)return;const i=r*7+c,p=pl[0]===ME?'r':'y';const b=st.b.slice(0,i)+p+st.b.slice(i+1);const oth=pl.find(x=>x!==ME);
  const nst={b,t:oth,last:i,mv:st.mv+1};if(GT.c4.line(b,i))gfinish(G,[ME],nm1(ME)+' won Connect 4 against '+nm1(oth),{st:nst});else if(nst.mv>=42)gfinish(G,[],'Connect 4 ended in a draw',{st:nst});else gwrite(G.id,{st:nst});}};

// =============== CHESS ===============
let chTick=0;
GT.chess={n:'Chess',d:'The classic. Checkmate your friend’s king to win.',pp:'2 players',min:2,max:2,c:'#8a73c9',c2:'#4a3590',
 init:(pl,G)=>{const mins=+((G&&G.opt)||{}).clock||0;return {b:CH.init,t:'w',c:'KQkq',ep:-1,last:null,mv:[],...(mins?{clk:{w:mins*60000,b:mins*60000},ts:0,mins}:{})};},turn:G=>G.st.t==='w'?plOf(G)[0]:plOf(G)[1],
 lobbyExtra(G,host){const o=G.opt||{},c=o.clock||0;return host?`<div style="display:flex;justify-content:center;margin:10px 0"><label class="lb" style="margin:0">Chess clock <select class="field" data-gopt="clock" style="margin-top:4px">${[[0,'No clock'],[3,'3 minutes each'],[5,'5 minutes each'],[10,'10 minutes each']].map(([v,n])=>`<option value="${v}" ${c===v?'selected':''}>${n}</option>`).join('')}</select></label></div>`:`<p class="note">${c?'⏱ '+c+' minutes each':'No clock'}</p>`;},
 mount(G,el){chSel=-1;clearInterval(chTick);chTick=setInterval(()=>{const g=GAMES[GV];if(g&&g.type==='chess'&&g.status==='playing')GT.chess.clocks(g,$('#gvBody'));else clearInterval(chTick);},250);el.innerHTML='<div class="gpad"><div class="chclk"></div><div class="chst"></div>'+(G.local?'<div class="chtalk"></div>':'')+'<div class="chess"></div><div class="chmv"></div><p class="note" style="text-align:center;margin-top:10px">Tap a piece, then tap where it goes. Pawns become queens automatically.</p></div>';
  el.querySelector('.chess').addEventListener('click',e=>{const b=e.target.closest('[data-sq]');if(b)GT.chess.tap(GAMES[GV],+b.dataset.sq);});},
 update(G,el){const ps=piecesOf(ME);const S=G.st,pl=plOf(G),mySide=pl[0]===ME?'w':pl[1]===ME?'b':null,my=mySide===S.t;const flip=mySide==='b';
  const leg=my?CH.legal(S):[];const targets=chSel>=0?leg.filter(m=>m.f===chSel):[];const chk=CH.inCheck(S);const ks=S.b.indexOf(S.t==='w'?'K':'k');
  el.querySelector('.chst').innerHTML=statusLine(my?(chk?'Check! Your move':'Your move'):(nm1(GT.chess.turn(G))+(chk?' is in check':' is thinking…')),my)+`<p class="note" style="text-align:center;margin-top:-6px">${esc(nm1(pl[0]))} (white) vs ${esc(nm1(pl[1]))} (black)</p>`;
  let h='';for(let k=0;k<64;k++){const i=flip?63-k:k,r=i>>3,c=i&7,p=S.b[i];const t=targets.find(m=>m.t===i);
   h+=`<button type="button" data-sq="${i}" class="${(r+c)%2?'dk':'lt'} ${i===chSel?'sel':''} ${S.last&&S.last.includes(i)?'lm':''} ${chk&&i===ks?'chk':''} ${t?(p!=='.'||t.ep?'cap':'dot'):''}" aria-label="${'abcdefgh'[c]}${8-r}${p!=='.'?' '+p:''}">${(flip?r===0:r===7)?'':''}${p!=='.'?`<span class="pc-${CH.white(p)?'w':'b'} ${ps&&ps.set==='emoji'?'pcEmo':''}" style="${ps?pieceStyle(ps,CH.white(p)):''}">${chGlyph(p,ps)}</span>`:''}${(flip?k%8===0:c===0)?`<span class="coord">${8-r}</span>`:''}</button>`;}
  const cb=el.querySelector('.chess');cb.innerHTML=h;if(G.local)chTalkRender(G,el);const mvb=el.querySelector('.chmv');if(mvb){const mv=S.mv||[];mvb.innerHTML=mv.length?'<b>Moves</b> '+mv.map((x,i)=>(i%2?'':`<span class="note">${i/2+1}.</span>`)+esc(x)).join(' '):'';mvb.scrollLeft=1e9;}GT.chess.clocks(G,el);const bd=boardOf(ME);cb.style.setProperty('--lt',bd?bd.a:'');cb.style.setProperty('--dk',bd?bd.b:'');cb.classList.toggle('asc-board',!!(bd&&bd.asc));cb.classList.toggle('asc-pieces',!!(ps&&ps.asc));},
 final(G,el){chSel=-1;GT.chess.mount(G,el);GT.chess.update(G,el);const S=G.st,pl=plOf(G),win=(G.win||[])[0],mate=!!win&&CH.inCheck(S);
  const head=win?(win===ME?'Checkmate! You win 🏆':'Checkmate! '+nm1(win)+' wins'):'Stalemate: it\u2019s a draw';const lose=win?pl.find(x=>x!==win):null;
  el.querySelector('.chst').innerHTML=`<div class="chFinal ${win===ME?'me':''}"><b>${esc(head)}</b><span>${mate?esc(nm1(lose))+'\u2019s king has nowhere to go. Winning move: '+esc(chMoveTxt(G)):esc(G.sum||'')}</span></div>`;
  const n=el.querySelector('.gpad>p.note');if(n)n.remove();
  el.querySelector('.gpad').insertAdjacentHTML('beforeend',`<div class="chNext"><button class="btn" type="button" data-chsave="${esc(G.id)}">⬇ Save image</button><button class="btn pri" type="button" data-gnext="${esc(G.id)}">Next: trophy ceremony 🏆 →</button></div>`);},
 clocks(G,el){const S=G.st,box=el&&el.querySelector('.chclk');if(!box)return;if(!S.clk){box.innerHTML='';return;}const pl=plOf(G),now=Date.now();
  const left=side=>S.clk[side]-(S.t===side&&S.ts&&G.status==='playing'?now-S.ts:0),fmt=ms=>{ms=Math.max(0,ms);const m=Math.floor(ms/60000),s=Math.floor(ms%60000/1000);return m+':'+String(s).padStart(2,'0');};
  box.innerHTML=['w','b'].map((sd,i)=>`<span class="chc ${S.t===sd?'on':''} ${left(sd)<20000?'low':''}">${sd==='w'?'♔':'♚'} ${esc(nm1(pl[i]))} <b>${fmt(left(sd))}</b></span>`).join('');
  if(G.status==='playing'&&S.ts&&left(S.t)<=0&&!GT.chess._to){const loser=S.t==='w'?pl[0]:pl[1],winner=pl.find(x=>x!==loser);if(isPl(G)){GT.chess._to=1;setTimeout(()=>GT.chess._to=0,4000);gfinish(G,[winner],nm1(winner)+' beat '+nm1(loser)+' on time ⏱',{st:{...S,clk:{...S.clk,[S.t]:0}}});}}},
 resultImg(G){if(!G.st||!G.st.b)return'';const mt=(G.win||[]).length&&CH.inCheck(G.st);return `<div class="chWin">${chImg(G,320)}<p>${mt?'Checkmate! The winning move: ':'Final move: '}<b>${esc(chMoveTxt(G))}</b></p><button class="btn sm" type="button" data-chsave="${esc(G.id)}">⬇ Save image</button></div>`;},
 tap(G,i){const S=G.st,pl=plOf(G),mySide=pl[0]===ME?'w':pl[1]===ME?'b':null;if(G.status!=='playing'||mySide!==S.t)return;
  if(chSel>=0){const m=CH.legal(S).find(x=>x.f===chSel&&x.t===i);if(m){chSel=-1;chCommit(G,m);return;}}
  chSel=CH.side(S.b[i])===mySide?i:-1;GT.chess.update(G,$('#gvBody'));}};
function chCommit(G,m){const S=G.st,pl=plOf(G),S0={b:S.b,t:S.t,c:S.c,ep:S.ep,last:S.last,mv:S.mv};{const N=CH.apply(S,m);const opp=pl.find(x=>x!==ME);const nl=CH.legal(N);
    {const pc=S.b[m.f],sq=k=>'abcdefgh'[k&7]+(8-(k>>3));N.mv=[...(S.mv||[]),CH.glyph[pc.toUpperCase()]+'\uFE0E'+sq(m.f)+(S.b[m.t]!=='.'||m.ep?'×':'→')+sq(m.t)+(CH.inCheck(N)?(nl.length?'+':'#'):'')].slice(-300);if(S.clk){const now=Date.now(),used=S.ts?now-S.ts:0;N.clk={...S.clk,[S.t]:Math.max(0,S.clk[S.t]-used)};N.ts=now;N.mins=S.mins;}}
    if(!nl.length){if(CH.inCheck(N))gfinish(G,[ME],nm1(ME)+' beat '+nm1(opp)+' by checkmate',{st:N});else gfinish(G,[],'Chess ended in stalemate',{st:N});}
    else{const left=N.b.replace(/[.Kk]/g,'');if(!left)gfinish(G,[],'Chess ended in a draw (only kings left)',{st:N});else gwrite(G.id,{st:N});}
    if(G.local)chAfter(G,S0,m,N,nl);}}

// =============== BATTLESHIP ===============
const BSZ=[5,4,3,3,2];const LAYOUT={};
function bsRandom(){const occ=new Set(),ships=[];for(const n of BSZ){for(let tries=0;tries<500;tries++){const h=Math.random()<.5,r=Math.floor(Math.random()*(h?10:11-n)),c=Math.floor(Math.random()*(h?11-n:10));const cells=Array.from({length:n},(_,k)=>h?r*10+c+k:(r+k)*10+c);if(cells.every(x=>!occ.has(x))){cells.forEach(x=>occ.add(x));ships.push(cells);break;}}}return ships;}
async function bsLayout(gid){if(LAYOUT[gid])return LAYOUT[gid];if(String(gid).startsWith('bot-'))return null;try{const s=await db.doc('data/users/'+ME+'/bs-'+gid).get();if(s.exists&&s.data().ships){LAYOUT[gid]=s.data().ships;return LAYOUT[gid];}}catch(e){}return null;}
const bsResolving={};
GT.bs={n:'Battleship',d:'Hide your fleet, then take turns firing until one navy sinks.',pp:'2 players',min:2,max:2,c:'#1d6fd6',c2:'#0b3b66',
 init:pl=>({ph:'place',rd:{},sh:{},t:null}),
 turn:G=>{const st=G.st;if(st.ph==='place')return isPl(G)&&!(st.rd||{})[ME]?ME:null;const opp=plOf(G).find(x=>x!==st.t);const pend=Object.values((st.sh||{})[opp]||{}).includes('p');return pend?null:st.t;},
 async bg(G){const st=G.st;const pl=plOf(G);
  if(st.ph==='place'&&pl.every(x=>st.rd&&st.rd[x])&&pl[0]===ME&&!bsResolving[G.id+'f']){bsResolving[G.id+'f']=1;await gwrite(G.id,{st:{ph:'fire',t:pl[0]}});return;}
  if(st.ph!=='fire')return;const mine=(st.sh||{})[ME]||{};const pend=Object.keys(mine).filter(k=>mine[k]==='p');if(!pend.length||bsResolving[G.id])return;
  bsResolving[G.id]=1;try{const ships=await bsLayout(G.id);if(!ships)return;const i=+pend[0];const shooter=pl.find(x=>x!==ME);const res={};
   const ship=ships.find(s=>s.includes(i));if(!ship)res[i]='m';else{const hitNow=new Set(Object.keys(mine).filter(k=>mine[k]==='h'||mine[k]==='s').map(Number));hitNow.add(i);if(ship.every(x=>hitNow.has(x)))ship.forEach(x=>res[x]='s');else res[i]='h';}
   const after={...mine,...res};const sunk=ships.filter(s=>s.every(x=>after[x]==='s')).length;
   if(sunk>=ships.length)await gfinish(G,[shooter],nm1(shooter)+' sank '+nm1(ME)+"'s whole fleet",{st:{sh:{[ME]:res}}});
   else{await gwrite(G.id,{st:{sh:{[ME]:res},t:ME}});if(ship)toast(res[i]==='s'?nm1(shooter)+' sank your ship!':nm1(shooter)+' hit your ship!');}}
  finally{bsResolving[G.id]=0;}},
 mount(G,el){el.innerHTML='<div class="gpad"><div class="bsst"></div><div class="bsw"></div><div class="bsctl" style="text-align:center;margin-top:14px"></div></div>';
  el.addEventListener('click',async e=>{const G=GAMES[GV];if(!G||G.type!=='bs')return;
   if(e.target.closest('[data-shuf]')){LAYOUT[G.id]=bsRandom();GT.bs.update(G,el);return;}
   if(e.target.closest('[data-ready]')){const ships=LAYOUT[G.id]||(LAYOUT[G.id]=bsRandom());try{if(!G.local)await db.doc('data/users/'+ME+'/bs-'+G.id).set({ships});await gwrite(G.id,{st:{rd:{[ME]:true}}});}catch(err){fail(err);}return;}
   const f=e.target.closest('[data-fire]');if(f){const st=G.st,opp=plOf(G).find(x=>x!==ME);const sh=(st.sh||{})[opp]||{};if(st.ph!=='fire'||st.t!==ME||Object.values(sh).includes('p')||sh[f.dataset.fire])return;await gwrite(G.id,{st:{sh:{[opp]:{[f.dataset.fire]:'p'}}}});}});},
 async update(G,el){const st=G.st,pl=plOf(G),me=isPl(G),opp=pl.find(x=>x!==ME)||pl[1];
  if(me&&!LAYOUT[G.id]&&st.ph!=='place'){await bsLayout(G.id);}
  if(me&&st.ph==='place'&&!LAYOUT[G.id])LAYOUT[G.id]=(await bsLayout(G.id))||bsRandom();
  const ships=me?LAYOUT[G.id]||[]:[];const shipSet=new Set(ships.flat());
  const myShots=(st.sh||{})[opp]||{},atMe=(st.sh||{})[me?ME:pl[0]]||{};const pendOut=Object.values(myShots).includes('p');
  let s;if(st.ph==='place')s=st.rd&&st.rd[ME]?statusLine('Waiting for '+nm1(opp)+' to place their ships'):statusLine('Place your fleet: shuffle until you like it, then press Ready',true);
  else if(!me)s=statusLine(nm1(st.t)+' is firing');
  else if(st.t===ME)s=pendOut?statusLine('Waiting for '+nm1(opp)+' to answer… (they need Fgffgds open)'):statusLine('Your turn: fire at enemy waters!',true);
  else s=statusLine(nm1(opp)+' is aiming at you…');
  el.querySelector('.bsst').innerHTML=s;
  bsCss();const roles=bsRoles(ships);
  const grid=(map,own,can,uid)=>{const d=bsD(uid);return `<div class="bsg bsT-${d.id} w-${d.w} hp-${d.hp} ${can?'can':''}" style="${bsVars(d)}">${Array.from({length:100},(_,i)=>{const v=map[i];return `<button type="button" ${can&&!v?`data-fire="${i}"`:''} class="${own&&shipSet.has(i)?'ship '+(roles[i]||''):''} ${v||''}" aria-label="${'ABCDEFGHIJ'[i%10]}${Math.floor(i/10)+1}${v==='h'?' hit':v==='m'?' miss':v==='s'?' sunk':''}"></button>`;}).join('')}</div>`;};
  el.querySelector('.bsw').innerHTML=me?`<div class="bsb"><h4>Your fleet</h4>${grid(atMe,true,false,ME)}</div>${st.ph==='fire'?`<div class="bsb"><h4>Enemy waters</h4>${grid(myShots,false,st.t===ME&&!pendOut,opp)}</div>`:''}`:`<div class="bsb"><h4>${esc(nm1(pl[0]))}'s waters</h4>${grid((st.sh||{})[pl[0]]||{},false,false,pl[0])}</div><div class="bsb"><h4>${esc(nm1(pl[1]))}'s waters</h4>${grid((st.sh||{})[pl[1]]||{},false,false,pl[1])}</div>`;
  el.querySelector('.bsctl').innerHTML=me&&st.ph==='place'&&!(st.rd&&st.rd[ME])?'<button class="btn" data-shuf>Shuffle ships</button> <button class="btn mint" data-ready>Ready</button><p class="note" style="margin-top:10px">🚢 Change your fleet and sea in the Shop, under Game gear → Battleship.</p>':'';}};

// =============== WILD CARDS ===============
const WC={deck(){const d=[];for(const c of 'rgby'){d.push(c+'0');for(const v of ['1','2','3','4','5','6','7','8','9','s','v','d'])d.push(c+v,c+v);}for(let i=0;i<4;i++)d.push('w','w4');return shuffle(d);},
 val:c=>c[0]==='w'?c:c.slice(1),col:c=>c[0]==='w'?'w':c[0],
 label:c=>{const v=WC.val(c);return v==='s'?'⊘':v==='v'?'⇄':v==='d'?'+2':v==='w'?'★':v==='w4'?'+4':v;},
 ok(c,st){const top=st.pile[st.pile.length-1];return c[0]==='w'||c[0]===st.col||(top[0]!=='w'&&WC.val(c)===WC.val(top));},
 card:(c,extra='',attrs='')=>`<button type="button" class="wc ${WC.col(c)} ${extra}" ${attrs}><small>${esc(WC.label(c))}</small><span>${esc(WC.label(c))}</span></button>`,
 colName:{r:'red',g:'green',b:'blue',y:'yellow'}};
GT.wild={n:'Wild Cards',d:'Match colours or numbers, play skips and +4s, and empty your hand first.',pp:'2–6 players',min:2,max:6,c:'#ef4444',c2:'#9f1239',
 init(pl){let deck=WC.deck();const h={};for(const p of pl)h[p]=deck.splice(0,7);let ti=deck.findIndex(c=>c[0]!=='w'&&/\d/.test(c[1]));const top=deck.splice(ti,1)[0];return {deck,pile:[top],col:top[0],h,o:pl,i:0,dir:1,drew:0,log:'Game on! '+nm1(pl[0])+' goes first.',n:0};},
 turn:G=>G.st.o[G.st.i],
 mount(G,el){el.innerHTML='<div class="wtable"><div class="wst"></div><div class="opps"></div><div class="pile"></div><div class="wlog note"></div><div class="hand"></div><div class="wctl"></div></div>';
  el.addEventListener('click',async e=>{const G=GAMES[GV];if(!G||G.type!=='wild')return;const st=G.st;if(G.status!=='playing'||st.o[st.i]!==ME)return;
   const c=e.target.closest('[data-card]');if(c){const idx=+c.dataset.card,card=st.h[ME][idx];if(!WC.ok(card,st)||(st.drew&&idx!==st.h[ME].length-1)){toast("You can't play that card");return;}
    let col=card[0];if(card[0]==='w'){col=await new Promise(res=>{const w=document.createElement('div');w.className='modalBg';w.innerHTML='<div class="modal" style="text-align:center"><h3>Pick a colour</h3><div class="colPick" style="justify-content:center;margin-top:12px">'+'rgby'.split('').map(k=>`<button type="button" data-c="${k}" class="wc ${k}" style="width:56px;height:56px;border-radius:50%" aria-label="${WC.colName[k]}"></button>`).join('')+'</div></div>';document.body.appendChild(w);w.onclick=ev=>{const b=ev.target.closest('[data-c]');if(b){w.remove();res(b.dataset.c);}};});}
    GT.wild.play(G,idx,col);return;}
   if(e.target.closest('[data-draw]'))GT.wild.draw(G);if(e.target.closest('[data-pass]'))GT.wild.pass(G);});},
 next(st,k=1){const n=st.o.length;return ((st.i+st.dir*k)%n+n*10)%n;},
 drawN(st,who,k){const got=[];for(let j=0;j<k;j++){if(!st.deck.length){const top=st.pile.pop();st.deck=shuffle(st.pile);st.pile=[top];}if(!st.deck.length)break;got.push(st.deck.pop());}st.h[who]=[...st.h[who],...got];return got;},
 play(G,idx,col){const st=JSON.parse(JSON.stringify(G.st));const card=st.h[ME].splice(idx,1)[0];st.pile.push(card);if(st.pile.length>40)st.pile=st.pile.slice(-30);st.col=card[0]==='w'?col:card[0];st.drew=0;st.n++;
  const v=WC.val(card);let log=nm1(ME)+' played '+(card[0]==='w'?(v==='w4'?'+4':'Wild')+' → '+WC.colName[col]:WC.colName[card[0]]+' '+WC.label(card));
  if(v==='s'){log+=' · '+nm1(st.o[GT.wild.next(st)])+' is skipped';st.i=GT.wild.next(st,2);}
  else if(v==='v'){if(st.o.length===2)st.i=GT.wild.next(st,2);else{st.dir*=-1;st.i=GT.wild.next(st,1);}log+=' · direction reversed';}
  else if(v==='d'||v==='w4'){const vi=GT.wild.next(st),k=v==='d'?2:4;GT.wild.drawN(st,st.o[vi],k);log+=' · '+nm1(st.o[vi])+' draws '+k;st.i=GT.wild.next(st,2);}
  else st.i=GT.wild.next(st,1);
  if(st.h[ME].length===1)log+=' · ONE CARD LEFT!';st.log=log;
  if(!st.h[ME].length)gfinish(G,[ME],nm1(ME)+' won Wild Cards',{st});else gwrite(G.id,{st});},
 draw(G){const st=JSON.parse(JSON.stringify(G.st));if(st.drew)return;const got=GT.wild.drawN(st,ME,1);st.n++;
  if(got.length&&WC.ok(got[0],st)){st.drew=1;st.log=nm1(ME)+' drew a card';}else{st.drew=0;st.i=GT.wild.next(st,1);st.log=nm1(ME)+' drew a card and passed';}gwrite(G.id,{st});},
 pass(G){const st=JSON.parse(JSON.stringify(G.st));st.drew=0;st.i=GT.wild.next(st,1);st.n++;st.log=nm1(ME)+' passed';gwrite(G.id,{st});},
 update(G,el){const st=G.st,turn=st.o[st.i],my=turn===ME&&isPl(G);const top=st.pile[st.pile.length-1];
  el.querySelector('.wst').innerHTML=statusLine(my?(st.drew?'Play the card you drew, or pass':'Your turn!'):nm1(turn)+"'s turn",my);
  el.querySelector('.opps').innerHTML=st.o.filter(x=>x!==ME).map(id=>`<div class="opp ${id===turn?'turn':''}">${avatar(id,'m',{dot:false})}<span>${esc(nm1(id))}</span><span class="chip">${(st.h[id]||[]).length} cards</span></div>`).join('');
  el.querySelector('.pile').innerHTML=`<button type="button" class="wc back" ${my&&!st.drew?'data-draw':''} aria-label="Draw a card"><span>DRAW</span></button>${WC.card(top,'','tabindex="-1" aria-label="Top card"')}<div style="display:flex;flex-direction:column;align-items:center;gap:4px"><span class="note">Colour</span><span class="wc ${st.col}" style="width:40px;height:40px;border-radius:50%;border-width:2px"></span></div>`;
  el.querySelector('.wlog').textContent=st.log||'';
  const hand=isPl(G)?st.h[ME]||[]:[];el.querySelector('.hand').innerHTML=hand.map((c,i)=>WC.card(c,my&&WC.ok(c,st)&&(!st.drew||i===hand.length-1)?'ok':'',`data-card="${i}" aria-label="${esc(WC.label(c))} ${c[0]==='w'?'wild':WC.colName[c[0]]}"`)).join('')||(isPl(G)?'':'<p class="note">You are watching.</p>');
  el.querySelector('.wctl').innerHTML=my&&st.drew?'<button class="btn" data-pass>Pass</button>':'';}};

// =============== DRAW & GUESS ===============
const DWORDS='apple banana pizza burger cake donut ice cream cookie cat dog fish bird snake spider rabbit horse elephant giraffe lion penguin octopus shark whale butterfly bee house castle bridge tower tent rocket plane car bus train bicycle boat helicopter tractor sun moon star rainbow cloud lightning snowman tree flower cactus mushroom volcano island mountain beach guitar drum piano trumpet camera phone laptop robot alien ghost dragon unicorn crown sword shield key lock clock lamp umbrella glasses hat shoe sock shirt backpack balloon kite candle gift ladder hammer scissors toothbrush football basketball tennis trophy medal skateboard surfboard chair bed bathtub door window fence mailbox anchor compass map treasure pirate ninja wizard king queen astronaut doctor chef firefighter teacher'.split(' ').concat(['ice cream','hot dog','fire truck','light bulb','paper plane','traffic light','roller coaster','tooth fairy','snow globe','soccer ball']).filter((w,i,a)=>w&&a.indexOf(w)===i);
const DCOLS=['#1d1633','#ef4444','#f59e0b','#eab308','#22c55e','#3b82f6','#8b5cff','#ec4899','#8b5a2b','#ffffff'];
const DT=80000;
const normW=s=>String(s||'').toLowerCase().replace(/[^a-z]/g,'');
function lev(a,b){if(Math.abs(a.length-b.length)>1)return 9;const d=Array.from({length:a.length+1},(_,i)=>[i]);for(let j=1;j<=b.length;j++)d[0][j]=j;for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++)d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]===b[j-1]?0:1));return d[a.length][b.length];}
let dgState={col:'#1d1633',w:6,cur:null,pts:[],lastSend:0,timer:0,advancing:''};
GT.draw={n:'Draw & Guess',d:'One person draws, everyone else races to guess the word.',pp:'2–8 players',min:2,max:8,c:'#ec4899',c2:'#9d174d',
 init(pl){const o=shuffle(pl);return {o,r:0,tot:o.length*(o.length<=3?2:1),ph:'pick',ch:shuffle(DWORDS).slice(0,3),w:'',t0:0,s:{},g:{},pts:{},cm:{},clr:{}};},
 drawer:st=>st.o[st.r%st.o.length],turn:G=>G.st.ph==='pick'?GT.draw.drawer(G.st):null,
 score(st,id){return Object.values((st.pts||{})[id]||{}).reduce((a,b)=>a+(+b||0),0);},
 mount(G,el){el.innerHTML=`<div class="dg"><div><div class="dgtop" style="margin-bottom:8px"></div><canvas class="dgc" width="1000" height="750"></canvas><div class="tools dtools"></div></div><div class="dgside"><div class="timer"><i></i></div><div class="scoreList"></div><div class="guesses"></div><form class="dgf" style="display:flex;gap:6px"><input class="field" maxlength="40" placeholder="Type your guess" aria-label="Your guess"><button class="btn pri">Guess</button></form></div></div>`;
  const cv=el.querySelector('canvas');const pos=e=>{const r=cv.getBoundingClientRect();return [Math.round((e.clientX-r.left)/r.width*1000),Math.round((e.clientY-r.top)/r.height*750)];};
  cv.addEventListener('pointerdown',e=>{const G=GAMES[GV];if(!G||G.st.ph!=='draw'||GT.draw.drawer(G.st)!==ME)return;cv.setPointerCapture(e.pointerId);dgState.cur='s'+newId();dgState.pts=[pos(e)];GT.draw.flushStroke(G,false);});
  cv.addEventListener('pointermove',e=>{if(!dgState.cur)return;const p=pos(e),l=dgState.pts[dgState.pts.length-1];if(Math.hypot(p[0]-l[0],p[1]-l[1])<4)return;dgState.pts.push(p);GT.draw.paintLocal();if(Date.now()-dgState.lastSend>250)GT.draw.flushStroke(GAMES[GV],false);});
  const end=()=>{if(!dgState.cur)return;GT.draw.flushStroke(GAMES[GV],true);dgState.cur=null;};cv.addEventListener('pointerup',end);cv.addEventListener('pointercancel',end);
  el.querySelector('.dg').addEventListener('click',e=>{const G=GAMES[GV];if(!G||G.type!=='draw')return;const c=e.target.closest('[data-dc]');if(c){dgState.col=c.dataset.dc;GT.draw.update(G,el);}const w=e.target.closest('[data-dw]');if(w){dgState.w=+w.dataset.dw;GT.draw.update(G,el);}
   if(e.target.closest('[data-clear]'))gwrite(G.id,{st:{clr:{[G.st.r]:'s'+newId()}}});
   if(e.target.closest('[data-undo]')){const mine=Object.entries(G.st.s||{}).filter(([k,v])=>v&&v.r===G.st.r).sort((a,b)=>a[0]<b[0]?1:-1)[0];if(mine)gwrite(G.id,{st:{s:{[mine[0]]:null}}});}
   const pw=e.target.closest('[data-word]');if(pw)gwrite(G.id,{st:{ph:'draw',w:pw.dataset.word,t0:Date.now(),ch:[]}});
   if(e.target.closest('[data-skip]'))GT.draw.advance(G,true);});
  el.querySelector('.dgf').addEventListener('submit',e=>{e.preventDefault();const G=GAMES[GV];const i=e.target.querySelector('input');const t=i.value.trim();i.value='';if(!t||!G)return;GT.draw.guess(G,t);});
  clearInterval(dgState.timer);dgState.timer=setInterval(()=>{const G=GAMES[GV];if(G&&G.type==='draw'&&G.status==='playing'){GT.draw.tick(G,el);}},250);},
 stop(){clearInterval(dgState.timer);},
 flushStroke(G,fin){if(!G||!dgState.cur)return;dgState.lastSend=Date.now();const p=dgState.pts.map(([x,y])=>x+','+y).join(' ');gwrite(G.id,{st:{s:{[dgState.cur]:{r:G.st.r,c:dgState.col,w:dgState.w,p}}}});},
 paintLocal(){const G=GAMES[GV];if(!G)return;GT.draw.paint(G,$('#gvBody canvas'),true);},
 paint(G,cv,withLocal){if(!cv)return;const ctx=cv.getContext('2d');const st=G.st;ctx.fillStyle='#fff';ctx.fillRect(0,0,1000,750);const clr=(st.clr||{})[st.r]||'';
  const strokes=Object.entries(st.s||{}).filter(([k,v])=>v&&v.r===st.r&&k>clr).sort((a,b)=>a[0]<b[0]?-1:1).map(([k,v])=>[k,v.c,v.w,(v.p||'').split(' ').map(q=>q.split(',').map(Number))]);
  if(withLocal&&dgState.cur){const ix=strokes.findIndex(s=>s[0]===dgState.cur);const loc=[dgState.cur,dgState.col,dgState.w,dgState.pts];if(ix>=0)strokes[ix]=loc;else strokes.push(loc);}
  ctx.lineCap='round';ctx.lineJoin='round';for(const [,c,w,pts] of strokes){if(!pts.length||isNaN(pts[0][0]))continue;ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(pts[0][0],pts[0][1]);if(pts.length===1)ctx.lineTo(pts[0][0]+.1,pts[0][1]);for(const [x,y] of pts.slice(1))ctx.lineTo(x,y);ctx.stroke();}
  if(st.be&&st.ph!=='pick'){ctx.save();ctx.font='440px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(st.be,500,400);ctx.restore();
   if(st.ph==='draw'){const N=48,f=Math.min(1,(Date.now()-st.t0)/(st.bd||45000)),show=Math.floor(f*N);const ord=[...Array(N).keys()].sort((a,b)=>hashStr(st.w+a)-hashStr(st.w+b));ctx.fillStyle='#fff';for(const k of ord.slice(show)){ctx.fillRect((k%8)*125,Math.floor(k/8)*125,126,126);}
    ctx.strokeStyle='#e9e4f5';ctx.lineWidth=2;for(const k of ord.slice(show)){ctx.strokeRect((k%8)*125+6,Math.floor(k/8)*125+6,113,113);}}}},
 hint(st){const w=st.w,el=Date.now()-st.t0;const show=new Set();const idx=[...w].map((ch,i)=>i).filter(i=>/[a-z]/i.test(w[i]));const sh=idx.sort((a,b)=>hashStr(w+a)-hashStr(w+b));const n=el>DT*.75?2:el>DT*.5?1:0;sh.slice(0,n).forEach(i=>show.add(i));return [...w].map((ch,i)=>ch===' '?'  ':show.has(i)?ch.toUpperCase():'_').join(' ');},
 guess(G,t){const st=G.st,r=st.r;if(st.ph!=='draw'||GT.draw.drawer(st)===ME||((st.g||{})[r]||{})[ME])return;
  if(normW(t)===normW(st.w)){const sec=(Date.now()-st.t0)/1000;const pts=Math.max(20,Math.round(120-sec*1.2));gwrite(G.id,{st:{g:{[r]:{[ME]:Date.now()}},pts:{[ME]:{[r]:pts}}}});toast('You got it! +'+pts,'',null);ding(true);}
  else{if(lev(normW(t),normW(st.w))===1)toast('So close!');gwrite(G.id,{st:{cm:{[newId()]:{r,by:ME,t:t.slice(0,40),at:Date.now()}}}});}},
 advance(G,force){const st=G.st,key=G.id+':'+st.r+':'+st.ph;if(dgState.advancing===key)return;dgState.advancing=key;
  if(st.ph==='draw'){const gu=Object.keys((st.g||{})[st.r]||{});const dr=GT.draw.drawer(st);gwrite(G.id,{st:{ph:'reveal',rt:Date.now(),pts:{[dr]:{[st.r]:gu.length*30}}}});return;}
  if(st.ph==='reveal'||force){const r=st.r+1;const oldS=Object.fromEntries(Object.entries(st.s||{}).filter(([,v])=>v).map(([k])=>[k,null]));
   if(r>=st.tot){const sc=st.o.map(id=>[id,GT.draw.score(st,id)]).sort((a,b)=>b[1]-a[1]);const top=sc[0][1];const win=sc.filter(x=>x[1]===top&&top>0).map(x=>x[0]);gfinish(G,win,'Draw & Guess: '+sc.map(([id,s])=>nm1(id)+' '+s).join(', '),{st:{s:oldS}});return;}
   gwrite(G.id,{st:{r,ph:'pick',ch:shuffle(DWORDS).slice(0,3),w:'',t0:0,s:oldS,be:''}});}},
 tick(G,el){const st=G.st,dr=GT.draw.drawer(st);const elp=Date.now()-st.t0;if(st.be&&st.ph==='draw')GT.draw.paint(G,el.querySelector('canvas'),false);
  if(st.ph==='draw'){el.querySelector('.timer i').style.width=Math.max(0,100-100*elp/DT)+'%';const gu=Object.keys((st.g||{})[st.r]||{}).length;
   const dt=el.querySelector('.dgtop .wordHint');if(dt&&dr!==ME&&!((st.g||{})[st.r]||{})[ME])dt.textContent=GT.draw.hint(st);
   if((dr===ME||(G.host===ME&&!ONLINE.has(dr)&&elp>DT+8000))&&(elp>DT||gu>=st.o.length-1))GT.draw.advance(G);}
  else if(st.ph==='reveal'&&(dr===ME||(G.host===ME&&!ONLINE.has(dr)))&&Date.now()-(st.rt||0)>4500)GT.draw.advance(G);
  else if(st.ph==='pick'&&G.host===ME&&dr!==ME&&!ONLINE.has(dr)&&Date.now()-(G.t0||0)>20000&&!el.querySelector('[data-skip]')){const t=el.querySelector('.dgtop');if(t)t.insertAdjacentHTML('beforeend',' <button class="btn sm" data-skip>Skip turn</button>');}},
 update(G,el){const st=G.st,dr=GT.draw.drawer(st),me=isPl(G),iDraw=dr===ME,got=((st.g||{})[st.r]||{})[ME];
  let top='';if(st.ph==='pick')top=iDraw?`<div class="status mine">Pick a word to draw</div><div class="tools" style="justify-content:center">${(st.ch||[]).map(w=>`<button class="btn pri" data-word="${esc(w)}">${esc(w)}</button>`).join('')}</div>`:statusLine(nm1(dr)+' is picking a word…');
  else if(st.ph==='draw')top=iDraw?`<div class="status mine">Draw: ${esc(st.w.toUpperCase())}</div>`:got?`<div class="status mine">You got it: ${esc(st.w.toUpperCase())} ✔</div>`:`<div class="wordHint">${esc(GT.draw.hint(st))}</div><p class="note" style="text-align:center">${esc(nm1(dr))} is drawing · ${st.w.replace(/[^a-z]/gi,'').length} letters</p>`;
  else top=`<div class="status">The word was <b>${esc(st.w.toUpperCase())}</b></div>`;
  top+=`<p class="note" style="text-align:center">Turn ${Math.min(st.r+1,st.tot)} of ${st.tot}</p>`;
  el.querySelector('.dgtop').innerHTML=top;
  el.querySelector('.dtools').innerHTML=iDraw&&st.ph==='draw'?DCOLS.map(c=>`<button type="button" class="sw ${dgState.col===c?'on':''}" data-dc="${c}" style="background:${c};${c==='#ffffff'?'box-shadow:inset 0 0 0 1px #999':''}" aria-label="Colour ${c}"></button>`).join('')+[4,8,16,32].map(w=>`<button type="button" class="btn sm ${dgState.w===w?'pri':''}" data-dw="${w}">${w===32?'Big':w===16?'Thick':w===8?'Med':'Thin'}</button>`).join('')+'<button class="btn sm" data-undo>Undo</button><button class="btn sm" data-clear>Clear</button>':'';
  GT.draw.paint(G,el.querySelector('canvas'),true);
  const sc=st.o.map(id=>[id,GT.draw.score(st,id)]).sort((a,b)=>b[1]-a[1]);el.querySelector('.scoreList').innerHTML=sc.map(([id,s])=>`<div>${avatar(id,'xs',{dot:false})}<span>${esc(nm1(id))}${id===dr?' ✏️':''}${((st.g||{})[st.r]||{})[id]?' ✔':''}</span><b>${s}</b></div>`).join('');
  const cm=Object.values(st.cm||{}).filter(c=>c&&c.r===st.r);const ok=Object.entries((st.g||{})[st.r]||{}).map(([id,at])=>({by:id,at,ok:1}));
  el.querySelector('.guesses').innerHTML=[...cm,...ok].sort((a,b)=>a.at-b.at).map(c=>c.ok?`<div class="ok">${esc(nm1(c.by))} guessed the word!</div>`:`<div><b>${esc(nm1(c.by))}:</b> ${esc(c.t)}</div>`).join('')||'<span class="note">Guesses show up here.</span>';
  const g=el.querySelector('.guesses');g.scrollTop=g.scrollHeight;
  el.querySelector('.dgf').classList.toggle('hide',!me||iDraw||!!got||st.ph!=='draw');}};

// =============== IMPOSTER ===============
const ICATS={Food:['pizza','sushi','pancakes','tacos','spaghetti','burger','curry','ice cream','popcorn','salad'],Animals:['penguin','giraffe','dolphin','kangaroo','owl','tiger','octopus','panda','camel','squirrel'],Places:['beach','airport','library','hospital','zoo','cinema','school','desert','museum','supermarket'],Sports:['football','cricket','tennis','golf','swimming','basketball','boxing','skiing','surfing','cycling'],Jobs:['doctor','pilot','chef','teacher','firefighter','farmer','astronaut','police officer','dentist','artist'],'At home':['fridge','sofa','toothbrush','pillow','television','lamp','oven','mirror','bathtub','washing machine']};
GT.imp={n:'Imposter',d:'Everyone knows the secret word except the imposter. Give clues, then vote out the faker.',pp:'3–8 players',min:3,max:8,c:'#f97316',c2:'#9a3412',
 init(pl){const cat=pick(Object.keys(ICATS));return {ph:'clue',cat,w:pick(ICATS[cat]),imp:pick(pl),o:shuffle(pl),i:0,rnd:0,cl:{},v:{},gs:''};},
 turn:G=>{const st=G.st;if(st.ph==='clue')return st.o[st.i];if(st.ph==='vote')return (st.v||{})[ME]||!isPl(G)?null:ME;if(st.ph==='guess')return st.imp;return null;},
 mount(G,el){el.innerHTML='<div class="gpad"><div class="ist"></div><div class="secret card" style="text-align:center;margin:10px auto 16px;max-width:460px"></div><div class="iclues plist"></div><form class="if" style="display:flex;gap:8px;margin-top:14px"><input class="field" maxlength="24" aria-label="Your answer"><button class="btn pri">Send</button></form></div>';
  el.addEventListener('click',e=>{const G=GAMES[GV];if(!G||G.type!=='imp')return;const v=e.target.closest('[data-vote]');if(v&&G.st.ph==='vote'&&isPl(G)&&!(G.st.v||{})[ME])GT.imp.vote(G,v.dataset.vote);});
  el.querySelector('.if').addEventListener('submit',e=>{e.preventDefault();const G=GAMES[GV];const i=e.target.querySelector('input');const t=i.value.trim();if(!t||!G)return;
   const st=G.st;if(st.ph==='clue'&&st.o[st.i]===ME){if(normW(t).includes(normW(st.w))&&st.imp!==ME){toast("You can't say the word itself!");return;}i.value='';let ni=st.i+1,rnd=st.rnd;let ph='clue';if(ni>=st.o.length){ni=0;rnd++;if(rnd>=2)ph='vote';}gwrite(G.id,{st:{cl:{[ME]:{[st.rnd]:t.slice(0,24)}},i:ni,rnd,ph}});}
   else if(st.ph==='guess'&&st.imp===ME){i.value='';const ok=normW(t)===normW(st.w);gfinish(G,ok?[ME]:st.o.filter(x=>x!==ME),ok?'The imposter '+nm1(ME)+' was caught but guessed the word ('+st.w+') and won!':'The crew caught '+nm1(ME)+' and the word was safe ('+st.w+')',{st:{gs:t.slice(0,24)}});}});},
 vote(G,id){gwrite(G.id,{st:{v:{[ME]:id}}});},
 bg(G){const st=G.st;if(st.ph!=='vote'||G.host!==ME)return;const pl=st.o;if(!pl.every(p=>(st.v||{})[p]))return;if(finishing[G.id+'v'])return;finishing[G.id+'v']=1;
  const tally={};for(const p of pl){const t=st.v[p];tally[t]=(tally[t]||0)+1;}const max=Math.max(...Object.values(tally));const top=Object.keys(tally).filter(k=>tally[k]===max);
  if(top.length===1&&top[0]===st.imp)gwrite(G.id,{st:{ph:'guess'}});else gfinish(G,[st.imp],'The imposter '+nm1(st.imp)+' fooled everyone! The word was '+st.w);},
 update(G,el){const st=G.st,me=isPl(G),imp=st.imp===ME;
  let s;if(st.ph==='clue')s=statusLine(st.o[st.i]===ME?'Your turn: give a one-word clue':nm1(st.o[st.i])+' is thinking of a clue… (round '+(st.rnd+1)+' of 2)',st.o[st.i]===ME);
  else if(st.ph==='vote')s=statusLine((st.v||{})[ME]||!me?'Waiting for everyone to vote ('+Object.keys(st.v||{}).length+'/'+st.o.length+')':'Vote: who is the imposter?',!(st.v||{})[ME]&&me);
  else s=statusLine(imp?'You were caught! Guess the secret word to steal the win':nm1(st.imp)+' was caught! They get one guess at the word…',imp);
  el.querySelector('.ist').innerHTML=s;
  el.querySelector('.secret').innerHTML=!me?'<span class="note">You are watching.</span>':imp?`<h3 style="color:var(--bad)">You are the imposter 🕵️</h3><p class="note">Category: <b>${esc(st.cat)}</b>. Blend in and work out the word.</p>`:`<span class="note">The secret word is</span><h3 style="font-size:34px">${esc(st.w)}</h3><p class="note">Category: ${esc(st.cat)}. One of you doesn't know it!</p>`;
  el.querySelector('.iclues').innerHTML=st.o.map(id=>{const c=(st.cl||{})[id]||{};const voted=Object.values(st.v||{}).filter(v=>v===id).length;
   return `<div class="prow ${st.ph==='clue'&&st.o[st.i]===id?'turn':''}" style="${st.ph==='clue'&&st.o[st.i]===id?'border-color:var(--gold)':''}">${avatar(id,'m',{dot:false})}<div class="nm"><b>${esc(nm1(id))}</b><small>${[c[0],c[1]].filter(Boolean).map(esc).join(' · ')||'No clues yet'}</small></div>${st.ph==='vote'&&me&&!(st.v||{})[ME]&&id!==ME?`<button class="btn sm danger" data-vote="${esc(id)}">Vote</button>`:''}${st.ph!=='clue'&&voted?`<span class="chip">${voted} vote${voted>1?'s':''}</span>`:''}</div>`;}).join('');
  const f=el.querySelector('.if');const show=me&&((st.ph==='clue'&&st.o[st.i]===ME)||(st.ph==='guess'&&imp));f.classList.toggle('hide',!show);f.querySelector('input').placeholder=st.ph==='guess'?'Guess the secret word':'Your clue (one or two words)';}};

// =============== TYPE RACE ===============
const PASSAGES=['The quick little robot rolled across the kitchen floor, looking for crumbs and humming a song it had heard on the radio that morning.','Every summer the whole family packed the car, argued about snacks for an hour, and then drove to the same beach they had loved for years.','A good friend is someone who laughs at your jokes, keeps your secrets, and still answers the phone when you call at the worst possible time.','The volcano rumbled once, then twice, and the birds lifted off the trees all at once like a dark cloud heading for the open sea.','She practised the piano every evening until the neighbours knew every song by heart and started humming along through the thin walls.','Racing down the final straight, the driver held his breath, tapped the brakes at the very last second, and slid past for the win.','Our team trained in the rain all winter, and when the big match finally came, the sun came out and nobody could stop us.','The old map showed an island shaped like a sleeping cat, with a small red cross drawn right where its nose should be.'];
let trState={sent:0,lastC:-1};
GT.type={n:'Type Race',d:'Type the passage as fast as you can. First to the finish line wins.',pp:'1–8 players',min:1,max:8,c:'#0ea5e9',c2:'#075985',live:1,
 init:pl=>({txt:pick(PASSAGES),start:Date.now()+5000,p:{}}),turn:()=>null,
 mount(G,el){trState={sent:0,lastC:-1};el.innerHTML='<div class="tr"><div class="trst"></div><div class="lanes"></div><div class="passage"></div><input class="field trin" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Type here" placeholder="Type here when the race starts"></div>';
  const inp=el.querySelector('.trin');inp.addEventListener('input',()=>{const G=GAMES[GV];if(!G||G.type!=='type')return;GT.type.typed(G,el);});
  clearInterval(dgState.timer);dgState.timer=setInterval(()=>{const G=GAMES[GV];if(G&&G.type==='type'&&G.status==='playing')GT.type.tick(G,el);},300);},
 stop(){clearInterval(dgState.timer);},
 typed(G,el){const st=G.st,inp=el.querySelector('.trin');if(Date.now()<st.start||((st.p||{})[ME]||{}).done){inp.value='';return;}const v=inp.value;let c=0;while(c<v.length&&c<st.txt.length&&v[c]===st.txt[c])c++;
  GT.type.paintPassage(st,el,c,v.length);const done=c>=st.txt.length;if(done||Date.now()-trState.sent>350||c===st.txt.length){if(c!==trState.lastC){trState.sent=Date.now();trState.lastC=c;const ms=Date.now()-st.start;gwrite(G.id,{st:{p:{[ME]:done?{c,done:ms,wpm:Math.round(st.txt.length/5/(ms/60000))}:{c}}}});if(done){inp.disabled=true;toast('Finished! '+Math.round(st.txt.length/5/(ms/60000))+' words per minute');}}}},
 paintPassage(st,el,c,len){const t=st.txt;const bad=Math.max(0,len-c);el.querySelector('.passage').innerHTML=`<span class="d">${esc(t.slice(0,c))}</span><span class="x">${esc(t.slice(c,c+bad))}</span><span class="c"></span>${esc(t.slice(c+bad))}`;},
 tick(G,el){const st=G.st,pl=plOf(G);const left=st.start-Date.now();
  el.querySelector('.trst').innerHTML=left>0?`<div class="status mine">Get ready… ${Math.ceil(left/1000)}</div>`:statusLine(((st.p||{})[ME]||{}).done?'You finished! Waiting for the others':'Go! Type!',true);
  const inp=el.querySelector('.trin');if(left<=0&&!inp.disabled&&isPl(G)&&document.activeElement!==inp&&!((st.p||{})[ME]||{}).done)inp.focus();
  if(G.host===ME){const all=pl.every(p=>((st.p||{})[p]||{}).done);if(all||Date.now()-st.start>150000){const fin=pl.filter(p=>((st.p||{})[p]||{}).done).sort((a,b)=>st.p[a].done-st.p[b].done);gfinish(G,fin.slice(0,1),fin.length?'Type Race: '+fin.map(p=>nm1(p)+' '+st.p[p].wpm+' wpm').join(', '):'Nobody finished the Type Race');}}},
 rank(G){const st=G.st,P=st.p||{},pl=plOf(G);return pl.slice().sort((a,b)=>{const x=P[a]||{},y=P[b]||{};if(x.done&&y.done)return x.done-y.done;if(x.done)return -1;if(y.done)return 1;return (y.c||0)-(x.c||0);});},
 update(G,el){const st=G.st,pl=plOf(G);el.querySelector('.lanes').innerHTML=pl.map(id=>{const p=(st.p||{})[id]||{};const pc=Math.min(100,100*(p.c||0)/st.txt.length);return `<div class="lane"><span style="width:70px;font-weight:800;font-size:13px;overflow:hidden;text-overflow:ellipsis">${esc(nm1(id))}</span><div class="road"><span class="car" style="left:${Math.max(4,pc)}%">${avatar(id,'s',{dot:false})}</span></div><span style="width:60px;text-align:right;font-weight:800;font-size:13px">${p.done?p.wpm+' wpm':Math.round(pc)+'%'}</span></div>`;}).join('');
  const inp=el.querySelector('.trin');inp.classList.toggle('hide',!isPl(G));const mine=(st.p||{})[ME]||{};let c=0;const v=inp.value;while(c<v.length&&v[c]===st.txt[c])c++;GT.type.paintPassage(st,el,c,v.length);if(mine.done)inp.disabled=true;GT.type.tick(G,el);}};

// =============== LAVA WORDS ===============
let DICT=null,dictLoading=false;
async function loadDict(){if(DICT||dictLoading)return;dictLoading=true;try{const r=await fetch('words.txt');if(r.ok){const t=await r.text();DICT=new Set(t.split('\n'));}}catch(e){}dictLoading=false;}
const PROMPTS=["ar","rd","va","rk","ard","ks","ab","ba","ac","ck","ack","cu","us","se","use","ses","af","al","lo","on","ne","one","nes","an","nd","do","and","ned","ni","oni","nin","me","en","nt","men","ent","ns","ons","as","sed","em","sh","he","she","hes","hi","shi","hin","si","sin","ate","ted","tes","ati","tin","tt","to","oi","ir","rs","bb","be","ss","ess","sse","ys","bo","ot","ts","br","ev","vi","ia","io","tio","ion","di","ic","ca","ica","cat","om","ome","ens","mi","na","min","ina","du","uc","ct","ee","cti","or","tor","ors","ea","am","rr","ra","ran","ant","rat","et","tte","nc","ce","anc","nce","ho","red","enc","ri","rin","bi","id","de","ide","des","din","il","li","it","ie","ili","lit","iti","tie","ies","ty","ity","ec","ect","tl","ly","ur","ure","res","bl","la","iv","ve","abl","lat","tiv","ive","le","ble","ler","st","les","est","oo","lu","ut","eg","ga","no","rm","ma","ali","ll","all","lly","oa","od","ol","is","lis","ish","ist","sts","nat","ig","gi","gin","ls","ine","rt","ort","ou","un","oun","und","nde","ded","ndi","ds","out","ov","ove","eb","ad","da","rac","el","ven","ene","rea","ast","ge","ro","og","ru","up","pt","ter","bs","sc","ces","ssi","ci","sa","co","con","nte","ei","sm","nti","nts","th","int","the","so","rb","rp","ta","ai","sta","ain","ner","ers","ins","ste","ous","ten","sti","tr","str","tra","act","dl","su","der","bu","cal","ans","hu","ele","era","ato","tu","ua","ep","ib","rie","ry","den","nta","cl","im","ms","mat","mm","mo","com","mp","pa","pl","gl","os","cr","tat","ite","ret","ue","ui","ul","lt","tur","um","mu","ula","sto","op","ph","tic","ch","che","chi","ier","ver","if","fi","ow","led","rn","qu","ag","age","ob","ona","ari","pu","unc","man","ap","dd","end","lin","dr","her","ere","eri","ip","po","pos","ud","mis","ore","rou","mb","sl","vo","oc","wa","au","sp","fa","ff","fe","av","fl","fo","for","fr","ay","gh","ha","ld","ug","ht","ght","rc","car","ef","rg","rl","wo","pe","gg","gr","gra","go","ric","gu","hea","ead","sn","pp","pi","pin","ps","gs","ngs","ick","tri","igh","ak","ki","kin","tro","lie","ke","lle","lli","we","wi","nu","ass","ex","lan","per","ill","ew","ang","nge","pla","nk","nn","ell","cha","cke","pr","pre","par","art","dis","app","ear","rec","pro","fu","ful","ker","ub","aw","tc","ind","imp","nf","inc"];
const lvTime=n=>Math.max(6000,12000-n*250);
GT.lava={n:'Lava Words',d:'Type a word with the letters shown before the lava rises. Lose all your lives and you are out.',pp:'2–8 players',min:2,max:8,c:'#f97316',c2:'#7f1d1d',
 prompt:(G,n)=>PROMPTS[hashStr(G.id+':'+n)%PROMPTS.length],
 init(pl,G){const o=shuffle(pl);return {o,i:0,n:0,lv:Object.fromEntries(o.map(p=>[p,3])),pr:GT.lava.prompt(G,0),dl:Date.now()+lvTime(0)+3000,used:{},last:null};},
 turn:G=>G.st.o[G.st.i],
 alive:st=>st.o.filter(p=>(st.lv[p]||0)>0),
 nextI(st,lv){const n=st.o.length;for(let k=1;k<=n;k++){const j=(st.i+k)%n;if((lv[st.o[j]]||0)>0)return j;}return st.i;},
 mount(G,el){loadDict();el.innerHTML='<div class="lava"><div class="lst"></div><div class="prompt">…</div><div class="ring"></div><div class="llast note"></div><form class="lf" style="display:flex;gap:8px;width:min(420px,92vw)"><input class="field" maxlength="20" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Your word"><button class="btn pri">Go</button></form></div>';
  el.querySelector('.lf').addEventListener('submit',e=>{e.preventDefault();const G=GAMES[GV];const i=e.target.querySelector('input');const w=i.value.trim().toLowerCase();if(!G||!w)return;GT.lava.submit(G,w,i);});
  clearInterval(dgState.timer);dgState.timer=setInterval(()=>{const G=GAMES[GV];if(G&&G.type==='lava'&&G.status==='playing')GT.lava.tick(G,el);},200);},
 stop(){clearInterval(dgState.timer);},
 submit(G,w,inp){const st=G.st;if(st.o[st.i]!==ME)return;const bad=m=>{toast(m);inp.select();};
  if(!/^[a-z]{3,20}$/.test(w))return bad('Use 3 or more letters');if(!w.includes(st.pr))return bad('It must contain '+st.pr.toUpperCase());if((st.used||{})[w])return bad('Already used!');if(DICT&&!DICT.has(w))return bad('Not in the word list');
  inp.value='';const n=st.n+1;gwrite(G.id,{st:{i:GT.lava.nextI(st,st.lv),n,pr:GT.lava.prompt(G,n),dl:Date.now()+lvTime(n),used:{[w]:1},last:{by:ME,w}}});},
 boom(G,victim){const st=G.st,key=G.id+':'+st.n;if(dgState.advancing===key)return;dgState.advancing=key;const lv={...st.lv,[victim]:Math.max(0,(st.lv[victim]||0)-1)};const alive=st.o.filter(p=>lv[p]>0);const n=st.n+1;
  if(alive.length<=1){gfinish(G,alive,'Lava Words: '+(alive[0]?nm1(alive[0])+' survived the lava!':'Everyone melted'),{st:{lv,last:{by:victim,boom:1}}});return;}
  gwrite(G.id,{st:{lv,i:GT.lava.nextI(st,lv),n,pr:GT.lava.prompt(G,n),dl:Date.now()+lvTime(n),last:{by:victim,boom:1}}});},
 tick(G,el){const st=G.st,turn=st.o[st.i],left=st.dl-Date.now(),tot=lvTime(st.n);
  el.querySelector('.lava').style.setProperty('--lv',(8+Math.min(70,70*(1-left/tot)))+'%');
  if(left<=0&&(turn===ME||(G.host===ME&&left<-4000)))GT.lava.boom(G,turn);},
 update(G,el){const st=G.st,turn=st.o[st.i],my=turn===ME;
  el.querySelector('.lst').innerHTML=statusLine(my?'Your turn! Quick, type a word':nm1(turn)+' is typing…',my);
  el.querySelector('.prompt').textContent=st.pr.toUpperCase();
  el.querySelector('.ring').innerHTML=st.o.map(id=>`<div class="p ${id===turn?'turn':''} ${(st.lv[id]||0)<=0?'out':''}">${avatar(id,'m',{dot:false})}<span>${esc(nm1(id))}</span><span class="hearts">${'♥'.repeat(Math.max(0,st.lv[id]||0))||'💀'}</span></div>`).join('');
  const l=st.last;el.querySelector('.llast').innerHTML=l?(l.boom?`🌋 ${esc(nm1(l.by))} got burned!`:`${esc(nm1(l.by))} played <b>${esc(l.w)}</b>`):'Make a word that contains the letters above.';
  const f=el.querySelector('.lf');f.classList.toggle('hide',!my);if(my)setTimeout(()=>f.querySelector('input').focus(),30);}};

// =============== LIVE ARENA HELPERS (kart, tag) ===============
let live={room:null,raf:0,keys:{},peers:{},me:null,gid:''};
addEventListener('keydown',e=>{if(!live.gid)return;if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(e.key)&&document.activeElement.tagName!=='INPUT')e.preventDefault();live.keys[e.key.toLowerCase()]=1;});
addEventListener('keyup',e=>{live.keys[e.key.toLowerCase()]=0;});
async function liveJoin(G){live.gid=G.id;live.peers={};if(!room||G.local)return;try{live.room=await room.join((G.type==='kart'?'k-':'t-')+G.id.toLowerCase().replace(/[^a-z0-9]/g,'').slice(0,40));live.room.onPeers(ch=>{const map={};for(const p of ch.peers){if(p.isMe)continue;const id=p.by||(p.presence||{}).uid;if(id&&p.presence&&typeof p.presence.x==='number')map[id]={...p.presence,_t:Date.now()};}for(const id in map){const old=live.peers[id];map[id].rx=old?old.rx:map[id].x;map[id].ry=old?old.ry:map[id].y;map[id].ra=old?old.ra:map[id].a||0;}live.peers=map;},()=>{});}catch(e){live.room=null;}}
function liveStop(){cancelAnimationFrame(live.raf);if(live.room){live.room.leave().catch(()=>{});}live.room=null;live.gid='';live.peers={};}
function padHTML(kind){return kind==='kart'?'<div class="pad"><div><button data-k="arrowleft" aria-label="Steer left">◀</button><button data-k="arrowright" aria-label="Steer right">▶</button></div><div><button data-k="arrowdown" aria-label="Brake">⏹</button><button data-k="arrowup" aria-label="Accelerate">▲</button></div></div>':'<div class="joy"><i></i></div>';}
function bindPad(el){el.querySelectorAll('[data-k]').forEach(b=>{const k=b.dataset.k;const on=e=>{e.preventDefault();live.keys[k]=1;b.classList.add('on');},off=e=>{live.keys[k]=0;b.classList.remove('on');};b.addEventListener('pointerdown',on);b.addEventListener('pointerup',off);b.addEventListener('pointerleave',off);b.addEventListener('pointercancel',off);});
 const j=el.querySelector('.joy');if(j){const knob=j.querySelector('i');let id=null;const mv=e=>{const r=j.getBoundingClientRect();let dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2);const d=Math.hypot(dx,dy),m=r.width/2-20;if(d>m){dx*=m/d;dy*=m/d;}knob.style.transform=`translate(${dx}px,${dy}px)`;live.joy=[dx/m,dy/m];};
  j.addEventListener('pointerdown',e=>{id=e.pointerId;j.setPointerCapture(id);mv(e);});j.addEventListener('pointermove',e=>{if(e.pointerId===id)mv(e);});const end=()=>{id=null;live.joy=null;knob.style.transform='';};j.addEventListener('pointerup',end);j.addEventListener('pointercancel',end);}}
const COARSE=matchMedia('(pointer:coarse)').matches;function fitCanvas(cv,mx){if(!cv._ro&&'ResizeObserver' in window){cv._ro=new ResizeObserver(()=>{cv._r=null;});cv._ro.observe(cv);}const r=cv._r||(cv._r=cv.getBoundingClientRect()),d=Math.min(mx||(COARSE?1.5:2),devicePixelRatio||1);const w=Math.round(r.width*d),h=Math.round(r.height*d);if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h;}return d;}

// =============== KART ===============
const KTRACKS=[
 {n:'Sunny Circuit',W:150,grip:1,C:[[400,1150],[300,700],[500,300],[1000,220],[1300,450],[1700,300],[2100,450],[2150,900],[1800,1150],[1400,1000],[1100,1250],[700,1350]],
  th:{bg:'#3f9b4b',bg2:'#47a654',road:'#3b3f47',k1:'#ef4444',k2:'#f3f4f6',line:'#ffffff55',deco:'tree'},pads:[.3,.45,.62,.88],boxes:[.08,.25,.47,.65,.8]},
 {n:'Desert Dunes',W:160,grip:.85,C:[[300,800],[350,350],[800,200],[1150,450],[1400,250],[1900,200],[2250,500],[2000,800],[2300,1150],[1900,1400],[1300,1250],[900,1450],[450,1300]],
  th:{bg:'#d9b26f',bg2:'#d2a962',road:'#6e5136',k1:'#f97316',k2:'#fde68a',line:'#ffffff44',deco:'cactus'},pads:[.22,.38,.55,.83],boxes:[.1,.28,.4,.58,.7,.9]},
 {n:'Frosty Peaks',W:165,grip:.42,C:[[400,400],[1000,300],[1500,500],[2000,300],[2300,700],[1900,1000],[1500,850],[1200,1100],[1500,1400],[900,1450],[500,1200],[700,800]],
  th:{bg:'#e6eff7',bg2:'#dce8f2',road:'#5f7389',k1:'#3b82f6',k2:'#ffffff',line:'#ffffff66',deco:'pine'},pads:[.12,.32,.5,.75],boxes:[.05,.25,.42,.6,.9]},
 {n:'Neon City',W:145,grip:1,C:[[300,300],[1200,250],[1300,600],[1700,650],[1800,250],[2300,300],[2300,1300],[1700,1350],[1600,950],[1100,950],[1000,1350],[300,1300]],
  th:{bg:'#070b18',bg2:'#0b1124',road:'#1a2033',k1:'#ec4899',k2:'#22d3ee',line:'#22d3ee77',deco:'tower',night:1},pads:[.08,.24,.38,.68,.8],boxes:[.15,.32,.52,.7,.85]}];
const KBOT=['Turbo','Blaze','Nova','Ziggy','Rocket','Pixel','Comet'];
const KITEM={boost:'🍄',boost3:'🍄🍄🍄',banana:'🍌',shell:'🔴',shield:'🛡️'};
function ktPrep(i){const T=KTRACKS[i]||KTRACKS[0];if(T.pts)return T;
 // tracks are stretched 1.6x around their middle: longer straights, wider corners, ~60% longer laps
 const C0=T.C,SC=1.6,cx=C0.reduce((a,p)=>a+p[0],0)/C0.length,cy=C0.reduce((a,p)=>a+p[1],0)/C0.length,C=C0.map(p=>[cx+(p[0]-cx)*SC,cy+(p[1]-cy)*SC]),n=C.length,pts=[];
 for(let i=0;i<n;i++){const p0=C[(i-1+n)%n],p1=C[i],p2=C[(i+1)%n],p3=C[(i+2)%n];for(let t=0;t<1;t+=1/60){const t2=t*t,t3=t2*t;const f=k=>.5*((2*p1[k])+(-p0[k]+p2[k])*t+(2*p0[k]-5*p1[k]+4*p2[k]-p3[k])*t2+(-p0[k]+3*p1[k]-3*p2[k]+p3[k])*t3);pts.push([f(0),f(1)]);}}
 const N=pts.length,tg=pts.map((p,i)=>{const q=pts[(i+1)%N],r=pts[(i-1+N)%N];const a=Math.atan2(q[1]-r[1],q[0]-r[0]);return [Math.cos(a),Math.sin(a),a];});
 let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const [x,y] of pts){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);}
 let s=7+i*13;const rnd=()=>{s=(s*16807)%2147483647;return s/2147483647;};const deco=[];
 for(let k=0;k<2400&&deco.length<260;k++){const x=x0-450+rnd()*(x1-x0+900),y=y0-450+rnd()*(y1-y0+900);let d=1e9;for(const p of pts)d=Math.min(d,(p[0]-x)**2+(p[1]-y)**2);if(Math.sqrt(d)>T.W/2+75)deco.push([x,y,.7+rnd()*.7,rnd()]);}
 const box=[];T.boxes.forEach((f,j)=>{const i=Math.floor(f*N),p=pts[i],t=tg[i];[-.3,0,.3].forEach((o,q)=>box.push({id:j*3+q,x:p[0]-t[1]*o*T.W,y:p[1]+t[0]*o*T.W}));});
 Object.assign(T,{pts,tg,N,deco,box,bb:[x0,y0,x1,y1],padI:T.pads.map(f=>Math.floor(f*N))});
 const path=new Path2D();pts.forEach(([x,y],i)=>i?path.lineTo(x,y):path.moveTo(x,y));path.closePath();T.path=path;return T;}
function ktNear(T,x,y,hint){let best=1e9,bi=0;const N=T.N;const rng=hint==null?[0,N]:[hint-25,hint+25];for(let k=rng[0];k<rng[1];k++){const i=(k%N+N)%N;const p=T.pts[i];const d=(p[0]-x)**2+(p[1]-y)**2;if(d<best){best=d;bi=i;}}return [bi,Math.sqrt(best)];}
const ktWrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
function ktSnd(f1,f2,dur,type,vol){if(!PREF.sound)return;try{actx=actx||new (window.AudioContext||window.webkitAudioContext)();const o=actx.createOscillator(),g=actx.createGain(),t=actx.currentTime;o.type=type||'square';o.frequency.setValueAtTime(f1,t);o.frequency.exponentialRampToValueAtTime(f2,t+dur);g.gain.setValueAtTime(vol||.06,t);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g);g.connect(actx.destination);o.start(t);o.stop(t+dur+.02);}catch(e){}}
function ktEngine(on,speed){const K=live.k;if(!K)return;try{if(!on||!PREF.sound){if(K.eng){K.eng.g.gain.value=0;K.eng.o.stop();K.eng=null;}return;}
 if(!K.eng){actx=actx||new (window.AudioContext||window.webkitAudioContext)();const o=actx.createOscillator(),f=actx.createBiquadFilter(),g=actx.createGain();o.type='sawtooth';f.type='lowpass';f.frequency.value=700;g.gain.value=0;o.connect(f);f.connect(g);g.connect(actx.destination);o.start();K.eng={o,g};}
 K.eng.o.frequency.value=55+Math.abs(speed)*.22;K.eng.g.gain.value=.018+Math.min(.02,Math.abs(speed)/30000);}catch(e){}}
function ktNewKart(id,T,slot){const p0=T.pts[0],t=T.tg[0];const back=-70-Math.floor(slot/2)*60,side=(slot%2?1:-1)*T.W*.24;const x=p0[0]+t[0]*back-t[1]*side,y=p0[1]+t[1]*back+t[0]*side;
 return {id,x,y,a:t[2],vx:0,vy:0,lap:-1,half:true,ti:ktNear(T,x,y)[0],done:false,drift:0,dc:0,boost:0,spin:0,shield:0,item:null,itemN:0,steer:0,lapT0:0,best:0,off:false,cap:1};}
function ktProg(T,k){return k?(k.lap*T.N+k.ti):-1e9;}
// One physics step for any kart (you, or a CPU racer on the host)
function ktPhys(k,inp,dt,T,started,now){const fx=Math.cos(k.a),fy=Math.sin(k.a);let fwd=k.vx*fx+k.vy*fy,lat=-k.vx*fy+k.vy*fx;
 const [ti,dist]=ktNear(T,k.x,k.y,k.ti);k.off=dist>T.W/2+8;let turn=0;k.steer+=((inp.steer||0)-k.steer)*Math.min(1,dt*12);
 if(k.spin>0){k.spin-=dt;turn=13;fwd*=Math.pow(.12,dt);lat*=Math.pow(.12,dt);k.drift=0;}
 else if(started&&!k.done){if(k.boost>0)k.boost-=dt;const bo=k.boost>0;const max=(bo?820:560)*(k.off&&!bo?.4:1)*k.cap;
  if(inp.up)fwd+=(bo?950:540)*dt;if(inp.down)fwd-=(fwd>0?950:380)*dt;if(bo)fwd+=650*dt;
  fwd-=fwd*(k.off?1.6:.42)*dt;if(fwd>max)fwd-=(fwd-max)*Math.min(1,(k.off?4:2.5)*dt);fwd=Math.max(-170,fwd);
  const sp=Math.min(1,Math.abs(fwd)/150)*(fwd<0?-1:1);const st=k.steer;
  if(inp.drift&&!k.drift&&Math.abs(st)>.3&&fwd>260&&!k.off){k.drift=Math.sign(st);k.dc=0;ktSnd(300,180,.08,'triangle',.03);}
  if(k.drift){if(!inp.drift||fwd<170||k.off){const lvl=k.dc>1.35?2:k.dc>.7?1:0;if(lvl){k.boost=Math.max(k.boost,lvl===2?1:.5);k.fl=lvl;if(k.me)ktSnd(200,900,.35,'sawtooth',.05);}k.drift=0;k.dc=0;}
   else{turn=k.drift*(1.55+1.05*st*k.drift)*sp;k.dc+=dt*(st*k.drift>0?1.3:.8);}}
  if(!k.drift)turn=st*2.75*sp;}
 else{fwd*=Math.pow(.25,dt);}
 const g=(k.drift?2.2:9)*T.grip*(k.off?.85:1);lat*=Math.exp(-g*dt);
 k.vx=fx*fwd-fy*lat;k.vy=fy*fwd+fx*lat;k.a+=turn*dt;k.x+=k.vx*dt;k.y+=k.vy*dt;
 // invisible fence keeps you from cutting across the infield
 const p=T.pts[ti],lim=T.W/2+230;if(dist>lim){const dx=k.x-p[0],dy=k.y-p[1];k.x=p[0]+dx/dist*lim;k.y=p[1]+dy/dist*lim;k.vx*=.5;k.vy*=.5;}
 // boost pads
 if(!k.off)for(const pi of T.padI){let di=ti-pi;if(di>T.N/2)di-=T.N;if(di<-T.N/2)di+=T.N;if(di>=0&&di<5){const t=T.tg[pi],q=T.pts[pi];const o=(k.x-q[0])*-t[1]+(k.y-q[1])*t[0];if(Math.abs(o)<T.W*.26){if(k.boost<.8&&k.me)ktSnd(250,1100,.3,'sawtooth',.04);k.boost=Math.max(k.boost,1);}}}
 // laps
 if(k.ti>T.N*.4&&k.ti<T.N*.6)k.half=true;
 if(k.ti>T.N*.85&&ti<T.N*.15&&k.half&&started){k.lap++;k.half=false;if(k.lap>=1){const lt=now-k.lapT0;k.best=k.best?Math.min(k.best,lt):lt;k.last=lt;}k.lapT0=now;k.lapEv=now;}
 if(k.ti<T.N*.15&&ti>T.N*.85&&!k.half){k.lap--;k.half=true;}
 k.ti=ti;return Math.hypot(k.vx,k.vy);}
function ktUseItem(k,K,T,now){const it=k.item;if(!it)return;const fx=Math.cos(k.a),fy=Math.sin(k.a);
 if(it==='boost'||it==='boost3'){k.boost=Math.max(k.boost,1.15);if(k.me)ktSnd(220,1200,.4,'sawtooth',.06);if(it==='boost3'&&--k.itemN>0)return;}
 else if(it==='banana'){K.objs.push({id:K.pre+(K.seq++),t:'b',x:k.x-fx*40,y:k.y-fy*40,a:0,own:k.id,born:now,life:45});if(k.me)ktSnd(500,300,.12,'triangle',.05);}
 else if(it==='shell'){K.objs.push({id:K.pre+(K.seq++),t:'s',x:k.x+fx*42,y:k.y+fy*42,a:k.a,v:Math.max(900,Math.hypot(k.vx,k.vy)+380),own:k.id,born:now,life:5.5,ti:k.ti,tgt:null});if(k.me)ktSnd(900,400,.2,'square',.05);}
 else if(it==='shield'){k.shield=7;if(k.me)ktSnd(600,1200,.25,'sine',.06);}
 k.item=null;k.itemN=0;}
function ktGiveItem(k,rank,total){const r=Math.random(),back=total>1?rank/(total-1):0;let it;
 if(back>.6)it=r<.35?'boost3':r<.65?'shell':r<.85?'boost':'shield';else if(back>.25)it=r<.3?'shell':r<.55?'boost':r<.75?'banana':r<.9?'shield':'boost3';else it=r<.5?'banana':r<.75?'boost':r<.9?'shield':'shell';
 k.item=it;k.itemN=it==='boost3'?3:1;}

// ---- Kart chase view (3D, behind your kart) ----
const KSKY={tree:['#5ab8ff','#cdeeff','#cdeeffcc','#4d9a55','#2f7a3f'],cactus:['#ff9a5a','#ffe2b0','#ffe2b0cc','#c98a4a','#a8703a'],pine:['#7fb2e6','#eaf4ff','#eaf4ffd9','#ffffff','#9fb6cc'],tower:['#05050f','#2a1240','#2a124099','#1a1030','#0d0a1c']};
function ktPj(CP,W,x,y){const dx=x-CP.cx,dy=y-CP.cy,dd=dx*CP.fx+dy*CP.fy;if(dd<25)return null;const lat=-dx*CP.fy+dy*CP.fx,s=CP.f/dd;return [W/2+lat*s,CP.hy+CP.hh*s,s,dd];}
function ktSkyline(c,th,W,hy,ca,d){const k=KSKY[th.deco]||KSKY.tree,off=((-ca/(Math.PI*2))%1+1)%1*W*2;
 const band=(col,amp,base,freq,seed,sharp)=>{c.fillStyle=col;c.beginPath();c.moveTo(0,hy+1);for(let x=0;x<=W;x+=6*d){const u=(x+off*(base/120+.5))/W*freq*Math.PI*2+seed;let v=Math.sin(u)*.5+Math.sin(u*2.3+seed)*.3+Math.sin(u*5.1)*.2;if(sharp)v=1-Math.abs(Math.sin(u*.9+seed))*1.4+Math.sin(u*3)*.2;c.lineTo(x,hy-(base+v*amp)*d);}c.lineTo(W,hy+1);c.closePath();c.fill();};
 if(th.deco==='tower'){for(let L=0;L<2;L++){c.fillStyle=L?'#140d26':'#0c0818';const n=40;for(let i=0;i<n;i++){const x=((i/n*W*2+off*(L?.8:.5))%(W*2))-W*.5,w=(26+(i*37%40))*d,h=(40+(i*53%110)*(L?1:.7))*d;c.fillRect(x,hy-h,w,h);if(L){c.fillStyle=['#ec4899','#22d3ee','#a855f7','#facc15'][i%4]+'aa';for(let yy=hy-h+6*d;yy<hy-6*d;yy+=10*d)for(let xx=x+4*d;xx<x+w-6*d;xx+=9*d)if((xx*7+yy*3+i)%5<2)c.fillRect(xx,yy,3*d,4*d);c.fillStyle='#140d26';}}}
  c.fillStyle='#ffffffcc';for(let i=0;i<40;i++){c.fillRect((i*97+off*.2)%W,(i*53)%(hy*.6),1.5*d,1.5*d);}return;}
 band(k[4]+'99',26,58,2,1.3,th.deco==='pine');band(k[3],18,30,3,4.1,false);}
function ktSprite(c,sx,sy,s,L,r,f,steer,now){kDraw(c,sx,sy,s,L,r,f,steer,now);}
function nowOk(K,t){if(t-(K.qc||0)<1500)return false;K.qc=t;return true;}
function ktChase(c,G,K,T,th,CP,W,H,d,now,all){const k=KSKY[th.deco]||KSKY.tree,hy=CP.hy;c.setTransform(1,0,0,1,0,0);
 const sky=c.createLinearGradient(0,0,0,hy);sky.addColorStop(0,k[0]);sky.addColorStop(1,k[1]);c.fillStyle=sky;c.fillRect(0,0,W,hy+1);
 if(!th.night){c.fillStyle='#ffffffcc';for(let i=0;i<5;i++){const x=((i*W*.37-CP.ca/(Math.PI*2)*W*3)%(W*1.4)+W*1.4)%(W*1.4)-W*.2,y=hy*(.18+(i%3)*.14);c.beginPath();c.ellipse(x,y,46*d,13*d,0,0,7);c.ellipse(x+26*d,y-6*d,30*d,12*d,0,0,7);c.fill();}}
 ktSkyline(c,th,W,hy,CP.ca,d);
 c.fillStyle=th.bg;c.fillRect(0,hy,W,H-hy);
 const step=Math.max(1,Math.round(d*(K.fs||1)));for(let y=H;y>hy+1;y-=step){const dd=CP.hh*CP.f/(y-hy);if(dd>1540)break;const d2=CP.hh*CP.f/Math.max(.5,y-step-hy),half=W/2*dd/CP.f,sh=Math.max(1,Math.min(300,d2-dd));const os=K.offS||1;try{c.drawImage(K.off,(800-half)*os,(1560-dd-sh)*os,half*2*os,sh*os,0,y-step,W,step);}catch(e){}}
 const fg=c.createLinearGradient(0,hy,0,hy+H*.14);fg.addColorStop(0,k[2]);fg.addColorStop(1,k[2].slice(0,7)+'00');c.fillStyle=fg;c.fillRect(0,hy-1,W,H*.14);
 // things standing up: scenery, item boxes, karts (far ones first)
 const L=[];
 for(const [x,y,s,r] of T.deco){const p=ktPj(CP,W,x,y);if(p&&p[3]>150&&p[0]>-W*.3&&p[0]<W*1.3&&p[3]<1500)L.push([p[3],'d',p,s,r]);}
 if(!G.st.tt)for(const bx of T.box){if((K.boxT[bx.id]||0)>now)continue;const p=ktPj(CP,W,bx.x,bx.y);if(p)L.push([p[3],'b',p,bx]);}
 if(K.gpos){const p=ktPj(CP,W,K.gpos.x,K.gpos.y);if(p&&p[3]>70)L.push([p[3],'g',p]);}
 for(const x of all){const p=ktPj(CP,W,x.x,x.y);if(p&&p[3]>70)L.push([p[3],'k',p,x]);}
 L.sort((a,b)=>b[0]-a[0]);
 const flagsOf=q=>(q.drift?(q.dc>1.35?3:q.dc>.7?2:1):0)|(q.boost>0?4:0)|(q.spin>0?8:0)|(q.shield>0?16:0);
 for(const e of L){const [sx,sy,s,dd]=e[2],fade=Math.min(1,(1500-dd)/400,e[1]==='k'?(dd-70)/70:e[1]==='d'?(dd-150)/90:1);c.globalAlpha=Math.max(0,fade);
  if(e[1]==='d'){const sz=e[3]*s,r=e[4];c.save();c.translate(sx,sy);c.scale(sz,sz);c.fillStyle='#00000033';c.beginPath();c.ellipse(0,0,30,8,0,0,7);c.fill();
   if(th.deco==='tree'){c.fillStyle='#6b4423';c.fillRect(-5,-30,10,30);c.fillStyle='#166534';c.beginPath();c.arc(0,-52,30,0,7);c.fill();c.fillStyle='#22863a';c.beginPath();c.arc(-9,-62,19,0,7);c.fill();}
   else if(th.deco==='cactus'){if(r<.45){c.fillStyle='#a8865a';c.beginPath();c.ellipse(0,-12,26,16,0,Math.PI,0);c.fill();c.fillStyle='#c4a174';c.beginPath();c.ellipse(-6,-16,12,8,0,0,7);c.fill();}else{c.fillStyle='#3f7d3a';c.beginPath();c.roundRect(-8,-70,16,70,8);c.fill();c.beginPath();c.roundRect(-26,-50,8,26,4);c.fill();c.fillRect(-26,-30,20,8);c.beginPath();c.roundRect(18,-58,8,24,4);c.fill();c.fillRect(6,-40,20,8);c.fillStyle='#5aa152';c.fillRect(-3,-66,4,60);}}
   else if(th.deco==='pine'){c.fillStyle='#5b3a1e';c.fillRect(-4,-16,8,16);for(let i=0;i<3;i++){const yb=-14-i*22,w=30-i*7;c.fillStyle='#14532d';c.beginPath();c.moveTo(-w,yb);c.lineTo(0,yb-34);c.lineTo(w,yb);c.fill();c.fillStyle='#ffffffd9';c.beginPath();c.moveTo(-w*.35,yb-22);c.lineTo(0,yb-34);c.lineTo(w*.35,yb-22);c.fill();}}
   else{const w=60+r*50,h=80+((r*7)%1)*110,col=['#ec4899','#22d3ee','#a855f7','#facc15'][Math.floor(r*4)];c.fillStyle='#111833';c.fillRect(-w/2,-h,w,h);c.strokeStyle=col;c.lineWidth=3;c.shadowColor=col;c.shadowBlur=14;c.strokeRect(-w/2,-h,w,h);c.shadowBlur=0;c.fillStyle='#fde68a66';for(let i=-w/2+8;i<w/2-8;i+=14)for(let j=-h+10;j<-8;j+=16)if(((i*7+j*3+r*100)|0)%3)c.fillRect(i,j,6,7);}
   c.restore();}
  else if(e[1]==='b'){const bx=e[3];c.save();c.translate(sx,sy);c.scale(s,s);c.fillStyle='#00000033';c.beginPath();c.ellipse(0,0,16,5,0,0,7);c.fill();const bob=Math.sin(now/250+bx.id)*4;c.translate(0,-28+bob);c.rotate(Math.sin(now/500+bx.id)*.3);const hue=(now/8+bx.id*40)%360;c.fillStyle=`hsla(${hue},90%,60%,.9)`;c.strokeStyle='#fff';c.lineWidth=2.5;c.beginPath();c.roundRect(-14,-14,28,28,6);c.fill();c.stroke();c.fillStyle='#fff';c.font='900 20px Nunito,sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('?',0,1);c.textBaseline='alphabetic';c.restore();}
  else if(e[1]==='g'){c.globalAlpha=.45*Math.max(0,fade);ktSprite(c,sx,sy,s,Object.assign(kLivItem(null,'ghost'),{c:'#e5e7eb'}),ktWrap(K.gpos.a-CP.ca),0,0,now);}
  else{const x=e[3],bi=x.bot?+x.id.slice(3):-1,f=x.k?flagsOf(x.k):x.p?(x.p.f||0):(x.fl||0);ktSprite(c,sx,sy,s,x.id===ME?kLiv(ME):x.bot?kLivBot(bi):kLiv(x.id),ktWrap(x.a-CP.ca),f,x.k?x.k.steer:0,now);}}
 c.globalAlpha=1;}
GT.kart={n:'Kart',d:'Drift, boost and throw bananas in a live race against friends and CPU racers. 4 tracks!',pp:'1–8 players',min:1,max:8,c:'#22c55e',c2:'#166534',live:1,
 init(pl,G){const o=(G&&G.opt)||{},tt=+o.mode===1;const nb=tt?0:Math.max(0,Math.min(8-pl.length,o.bots!=null?o.bots:3));return {start:Date.now()+8000,laps:o.laps||3,tr:o.track>=0?o.track:Math.floor(Math.random()*KTRACKS.length),bots:nb,fin:{},...(tt?{tt:1}:{})};},turn:()=>null,
 lobbyExtra(G,host){const o=G.opt||{};const tr=o.track>=0?o.track:-1,lp=o.laps||3,nb=o.bots!=null?o.bots:3;
  const md=+o.mode||0;return host?`<div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin:10px 0"><label class="lb" style="margin:0">Mode <select class="field" data-gopt="mode" style="margin-top:4px"><option value="0" ${md?'':'selected'}>Race</option><option value="1" ${md?'selected':''}>Time trial (beat your ghost)</option></select></label><label class="lb" style="margin:0">Track <select class="field" data-gopt="track" style="margin-top:4px"><option value="-1" ${tr<0?'selected':''}>Random</option>${KTRACKS.map((t,i)=>`<option value="${i}" ${tr===i?'selected':''}>${t.n}</option>`).join('')}</select></label><label class="lb" style="margin:0">Laps <select class="field" data-gopt="laps" style="margin-top:4px">${[1,2,3,5].map(n=>`<option value="${n}" ${lp===n?'selected':''}>${n}</option>`).join('')}</select></label><label class="lb" style="margin:0">CPU racers <select class="field" data-gopt="bots" style="margin-top:4px">${[0,1,2,3,4,5,6,7].map(n=>`<option value="${n}" ${nb===n?'selected':''}>${n}</option>`).join('')}</select></label></div>`
   :`<p class="note">${md?'⏱ Time trial · ':''}Track: <b>${tr<0?'Random':KTRACKS[tr].n}</b> · ${lp} lap${lp>1?'s':''}${md?'':' · '+nb+' CPU racer'+(nb===1?'':'s')}</p>`;},
 mount(G,el){const st=G.st,T=ktPrep(st.tr||0),touch=!!(window.matchMedia&&matchMedia('(pointer:coarse)').matches);
  const pad=isPl(G)?`<div class="pad kpad"><div><button data-k="arrowleft" aria-label="Steer left">◀</button><button data-k="arrowright" aria-label="Steer right">▶</button></div><div><button data-k="x" aria-label="Use item" class="kit">🎁</button><button data-k=" " aria-label="Drift" class="kdr">DRIFT</button><button data-k="arrowdown" aria-label="Brake">⏹</button>${touch?'':'<button data-k="arrowup" aria-label="Accelerate">▲</button>'}</div></div>`:'';
  el.innerHTML=`<div class="cv"><canvas></canvas><div class="hud"><span class="hl"></span><span class="hr"></span></div><div class="big3"></div><button class="kview" type="button" aria-label="Change camera">📷 <span></span></button>${pad}</div>`;bindPad(el);liveJoin(G);el.querySelector('.kview').onclick=e=>{const K=live.k;if(!K)return;K.view=K.view==='top'?'chase':'top';LS.set('kview',K.view);e.currentTarget.blur();};
  const pl=plOf(G),bots=Array.from({length:st.bots||0},(_,i)=>'cpu'+i),slots=[...pl,...bots];
  live.k={view:LS.get('kview','chase'),T,touch,objs:[],skid:[],parts:[],boxT:{},hitSeen:new Set(),hits:[],seq:0,pre:String(ME).slice(-4)+'-',cam:null,bots:[],rb:{},flash:null,wrong:0,lastKey:{},beep:-1};
  if(isPl(G)){live.me=ktNewKart(ME,T,slots.indexOf(ME));live.me.me=true;live.me.lapT0=st.start;}else live.me=null;
  if(G.host===ME)live.k.bots=bots.map((id,i)=>Object.assign(ktNewKart(id,T,slots.indexOf(id)),{lapT0:st.start,skill:(G.local?[.74,.86,.97][botLv(G)]:.86)+((i*37)%11)/100,lane:((i*53)%7-3)/3*T.W*.22,useT:0}));
  const cv=el.querySelector('canvas');let last=performance.now();
  const gid=G.id;const loop=t=>{const dt=Math.min(.05,(t-last)/1000);last=t;if(!live.k||live.gid!==gid||!cv.isConnected){ktEngine(false);return;}const G=GAMES[gid];if(!G||G.status!=='playing'){if(G&&G.status&&G.status!=='playing'&&G.status!=='lobby'){ktEngine(false);return;}live.raf=requestAnimationFrame(loop);return;}try{GT.kart.step(G,dt);GT.kart.draw(G,cv,el);}catch(e){console.error(e);}live.raf=requestAnimationFrame(loop);};live.raf=requestAnimationFrame(loop);},
 stop(){ktEngine(false);liveStop();live.k=null;},
 // everyone the local client can see, with progress for positions
 karts(G){const K=live.k,T=K.T,out=[];if(live.me)out.push({id:ME,k:live.me,x:live.me.x,y:live.me.y,a:live.me.a,prog:ktProg(T,live.me),mine:1});
  for(const id in live.peers){const p=live.peers[id];out.push({id,x:p.rx,y:p.ry,a:p.ra,prog:(p.lap!=null?p.lap:-1)*T.N+(p.ti||0),p});}
  if(G.host===ME)for(const b of K.bots)out.push({id:b.id,k:b,x:b.x,y:b.y,a:b.a,prog:ktProg(T,b),mine:1,bot:1});
  else{const hp=live.peers[G.host];if(hp&&hp.b)hp.b.forEach((b,i)=>{const id='cpu'+i,r=K.rb[id]||(K.rb[id]={rx:b[0],ry:b[1],ra:b[2]});r.x=b[0];r.y=b[1];r.a=b[2];out.push({id,x:r.rx,y:r.ry,a:r.ra,prog:b[3]*T.N+b[4],bot:1,fl:b[5]});});}
  return out;},
 step(G,dt){const st=G.st,K=live.k,T=K.T,keys=live.keys,now=Date.now(),started=now>=st.start;const m=live.me;
  const left=st.start-now;const sec=Math.ceil(left/1000);if(left>0&&sec<=3&&sec!==K.beep){K.beep=sec;ktSnd(440,440,.15,'square',.05);}if(left<=0&&K.beep!==0){K.beep=0;ktSnd(880,880,.35,'square',.06);}
  const edge=k=>{const v=!!keys[k],was=K.lastKey[k];K.lastKey[k]=v;return v&&!was;};
  let all=GT.kart.karts(G);const fin=st.fin||{};
  const rankOf=id=>{const s=all.slice().sort((a,b)=>(fin[a.id]&&fin[b.id])?fin[a.id]-fin[b.id]:fin[a.id]?-1:fin[b.id]?1:b.prog-a.prog);return s.findIndex(x=>x.id===id);};
  let spd=0;
  if(m){const inp={up:K.touch?!(keys['arrowdown']||keys['s']):(keys['arrowup']||keys['w']),down:keys['arrowdown']||keys['s'],steer:(keys['arrowleft']||keys['a']?-1:0)+(keys['arrowright']||keys['d']?1:0),drift:keys[' ']||keys['shift']};
   if(live.joy)inp.steer=Math.max(-1,Math.min(1,live.joy[0]*1.4));
   const wasDone=m.done;spd=ktPhys(m,inp,dt,T,started,now);
   if((edge('x')||edge('e'))&&started&&!m.done&&m.spin<=0)ktUseItem(m,K,T,now/1000);
   if(st.tt&&started){K.rec=K.rec||[];
    if(m.lapEv===now){if(m.lap>=1&&m.last){const key='kghost2_'+st.tr,g=LS.get(key,null);if(!g||m.last<g.t){LS.set(key,{t:Math.round(m.last),p:K.rec.slice(0,5000)});K.ghost=null;if(g)toast('👻 New best lap!','You beat your ghost by '+((g.t-m.last)/1000).toFixed(2)+'s');}}K.rec=[];K.recT=0;}
    if(!K.recT||now-K.recT>=100){K.recT=now;K.rec.push([now-m.lapT0,Math.round(m.x),Math.round(m.y),+m.a.toFixed(2)]);}
    const g=K.ghost||(K.ghost=LS.get('kghost2_'+st.tr,null)||{p:[]});const t=now-m.lapT0;K.gpos=null;if(g.p.length>1&&m.lap>=0&&!m.done){let i=0;while(i<g.p.length-2&&g.p[i+1][0]<t)i++;const a=g.p[i],b=g.p[i+1],f=Math.max(0,Math.min(1,(t-a[0])/Math.max(1,b[0]-a[0])));if(t<=g.p[g.p.length-1][0])K.gpos={x:a[1]+(b[1]-a[1])*f,y:a[2]+(b[2]-a[2])*f,a:a[3]+ktWrap(b[3]-a[3])*f};}}
   if(m.lap>=st.laps&&!m.done){m.done=true;const ms=now-st.start;gwrite(G.id,{st:{fin:{[ME]:ms},...(m.best?{lap:{[ME]:Math.round(m.best)}}:{})}});toast('🏁 Finished in '+(ms/1000).toFixed(1)+'s!');ktSnd(523,1046,.5,'square',.06);}
   if(m.lapEv&&now-m.lapEv<50&&m.lap>=1&&m.lap<st.laps){K.flash={t:now,txt:m.lap===st.laps-1?'FINAL LAP!':'Lap '+(m.lap+1)};ktSnd(660,990,.25,'square',.05);}
   const tg=T.tg[m.ti];if(started&&!m.done&&spd>120&&(Math.cos(m.a)*tg[0]+Math.sin(m.a)*tg[1])<-.4)K.wrong+=dt;else K.wrong=0;}
  if(m&&m.shield>0)m.shield-=dt;
  // CPU racers (simulated by the host, everyone else sees them through the host's updates)
  if(G.host===ME){const hum=all.filter(x=>!x.bot).map(x=>x.prog),lead=hum.length?Math.max(...hum):0;
   for(const b of K.bots){if(b.shield>0)b.shield-=dt;const sp=Math.hypot(b.vx,b.vy),look=Math.floor(9+sp/45),ti=(b.ti+look)%T.N,p=T.pts[ti],tg=T.tg[ti];
    const lane=b.lane+Math.sin(now/2300+b.skill*40)*T.W*.12;const tx=p[0]-tg[1]*lane,ty=p[1]+tg[0]*lane;const da=ktWrap(Math.atan2(ty-b.y,tx-b.x)-b.a);
    const ta=T.tg[(b.ti+28)%T.N][2],curv=Math.abs(ktWrap(ta-T.tg[b.ti][2]));const tgt=560*b.skill*(1-Math.min(.42,curv*.42));
    const gap=ktProg(T,b)-lead;b.cap=hum.length?(gap<-T.N*.25?1.1:gap>T.N*.3?.9:1):1;
    ktPhys(b,{up:sp<tgt,down:sp>tgt+90,steer:Math.max(-1,Math.min(1,da*2.6))},dt,T,started,now);
    if(b.item){b.useT-=dt;if(b.useT<=0)ktUseItem(b,K,T,now/1000);}
    if(b.lap>=st.laps&&!b.done){b.done=true;gwrite(G.id,{st:{fin:{[b.id]:now-st.start}}});}}}
  // item boxes
  const mineK=all.filter(x=>x.mine);
  if(!st.tt)for(const bx of T.box){if((K.boxT[bx.id]||0)>now)continue;for(const x of mineK){if((x.k.x-bx.x)**2+(x.k.y-bx.y)**2<34*34){K.boxT[bx.id]=now+3000;if(!x.k.item&&!x.k.done){ktGiveItem(x.k,rankOf(x.id),all.length);if(x.k.me)ktSnd(700,1400,.18,'triangle',.06);else x.k.useT=1+Math.random()*3;}break;}}}
  // my objects (bananas, shells)
  const nowS=now/1000;all=GT.kart.karts(G);
  for(const o of K.objs){o.life-=dt;if(o.t==='s'){const own=all.find(x=>x.id===o.own),op=own?own.prog:0;
    if(!o.tgt||!all.find(x=>x.id===o.tgt)){let best=null;for(const x of all){if(x.id===o.own)continue;const d=x.prog-op;if(d>0&&(!best||d<best.d))best={id:x.id,d};}o.tgt=best?best.id:'-';}
    const t=all.find(x=>x.id===o.tgt);const [ti]=ktNear(T,o.x,o.y,o.ti);o.ti=ti;let tx,ty;if(t&&Math.hypot(t.x-o.x,t.y-o.y)<420){tx=t.x;ty=t.y;}else{const q=T.pts[(ti+12)%T.N];tx=q[0];ty=q[1];}
    const da=ktWrap(Math.atan2(ty-o.y,tx-o.x)-o.a);o.a+=Math.max(-5*dt,Math.min(5*dt,da));o.x+=Math.cos(o.a)*o.v*dt;o.y+=Math.sin(o.a)*o.v*dt;}}
  for(const id in live.peers){const h=live.peers[id].h;if(h)K.objs=K.objs.filter(o=>!h.includes(o.id));}
  K.objs=K.objs.filter(o=>o.life>0);
  // hits: I decide hits on my own kart (and the CPU racers if I'm host)
  const objs=[...K.objs.map(o=>({...o,local:1}))];for(const id in live.peers){const p=live.peers[id];(p.o||[]).forEach(o=>objs.push({id:o[0],t:o[1],x:o[2],y:o[3],own:o[4],born:0}));}
  for(const x of mineK){const k=x.k;for(const o of objs){if(K.hitSeen.has(o.id+'|'+k.id))continue;if(o.own===k.id&&nowS-o.born<(o.t==='b'?.8:.5))continue;
    if((k.x-o.x)**2+(k.y-o.y)**2<(o.t==='b'?28:30)**2){K.hitSeen.add(o.id+'|'+k.id);if(o.local)K.objs=K.objs.filter(q=>q.id!==o.id);else K.hits.push(o.id);
     if(k.shield>0){k.shield=0;if(k.me)ktSnd(900,300,.2,'sine',.06);}else{k.spin=1.1;k.drift=0;if(k.me){ktSnd(300,60,.45,'sawtooth',.07);try{navigator.vibrate&&navigator.vibrate(120);}catch(e){}}}}}}
  // bumping into each other
  for(const x of mineK){for(const y of all){if(y.id===x.id)continue;const dx=x.k.x-y.x,dy=x.k.y-y.y,d=Math.hypot(dx,dy);if(d>0&&d<42){const push=(42-d)*(y.mine?.5:1);x.k.x+=dx/d*push;x.k.y+=dy/d*push;const vn=x.k.vx*dx/d+x.k.vy*dy/d;if(vn<0){x.k.vx-=dx/d*vn*1.2;x.k.vy-=dy/d*vn*1.2;}}}}
  for(const p of K.parts){p.x+=p.vx*dt;p.y+=p.vy*dt;p.l-=dt;}K.parts=K.parts.filter(p=>p.l>0);
  // effects for my kart
  if(m)GT.kart.fx(m,dt,spd,T);
  for(const b of K.bots)GT.kart.fx(b,dt,Math.hypot(b.vx,b.vy),T);
  ktEngine(!!m&&!m.done,spd);
  if(K.hits.length>15)K.hits=K.hits.slice(-15);
  if(live.room&&m){const pr={uid:ME,x:Math.round(m.x),y:Math.round(m.y),a:+m.a.toFixed(2),lap:m.lap,ti:m.ti,f:(m.drift?(m.dc>1.35?3:m.dc>.7?2:1):0)|(m.boost>0?4:0)|(m.spin>0?8:0)|(m.shield>0?16:0),o:K.objs.map(o=>[o.id,o.t,Math.round(o.x),Math.round(o.y),o.own]),h:K.hits};
   if(G.host===ME)pr.b=K.bots.map(b=>[Math.round(b.x),Math.round(b.y),+b.a.toFixed(2),b.lap,b.ti,(b.boost>0?4:0)|(b.spin>0?8:0)|(b.shield>0?16:0)]);live.room.presence(pr).catch(()=>{});}
  if(G.host===ME){const pl=plOf(G),ids=[...pl,...K.bots.map(b=>b.id)];const allHum=pl.every(p=>fin[p]);
   if(allHum||now-st.start>st.laps*100000+60000){const byP={};for(const x of all)byP[x.id]=x.prog;const order=ids.slice().sort((a,b)=>(fin[a]&&fin[b])?fin[a]-fin[b]:fin[a]?-1:fin[b]?1:(byP[b]||-1e9)-(byP[a]||-1e9));
    const nmK=id=>id.startsWith('cpu')?KBOT[+id.slice(3)]+' (CPU)':nm1(id);
    gfinish(G,order[0]&&!order[0].startsWith('cpu')?[order[0]]:[],'Kart at '+T.n+': '+order.map((p,i)=>(i+1)+'. '+nmK(p)+' '+(fin[p]?(fin[p]/1000).toFixed(1)+'s':'DNF')).join(', '));}}},
 fx(k,dt,spd,T){const K=live.k,fx=Math.cos(k.a),fy=Math.sin(k.a);
  if((k.drift||k.spin>0)&&spd>80){for(const s of [-1,1]){const wx=k.x-fx*16-fy*s*12,wy=k.y-fy*16+fx*s*12;if(k['w'+s])K.skid.push([k['w'+s][0],k['w'+s][1],wx,wy]);k['w'+s]=[wx,wy];}}else{k['w-1']=k.w1=null;}
  if(K.skid.length>700)K.skid.splice(0,K.skid.length-700);
  if(K.parts.length<320){if(k.drift&&k.dc>.7&&Math.random()<.8)for(const s of [-1,1])K.parts.push({x:k.x-fx*20-fy*s*13,y:k.y-fy*20+fx*s*13,vx:-fx*60+(Math.random()-.5)*120,vy:-fy*60+(Math.random()-.5)*120,l:.3,m:.3,c:k.dc>1.35?'#fb923c':'#60a5fa',s:4});
   if(k.boost>0)K.parts.push({x:k.x-fx*28,y:k.y-fy*28,vx:-fx*200+(Math.random()-.5)*60,vy:-fy*200+(Math.random()-.5)*60,l:.25,m:.25,c:Math.random()<.5?'#fde047':'#f97316',s:7});
   if(k.off&&spd>150&&Math.random()<.6)K.parts.push({x:k.x-fx*22,y:k.y-fy*22,vx:(Math.random()-.5)*80,vy:(Math.random()-.5)*80,l:.6,m:.6,c:T.th.deco==='pine'?'#ffffffcc':T.th.deco==='cactus'?'#b4884acc':'#7c5a2ecc',s:9});}},
 draw(G,cv,el){const st=G.st,K=live.k,T=K.T,th=T.th;
  // keep it smooth: if frames get slow, draw at a lower resolution and a coarser road
  {const t=performance.now();if(!K.q){K.q=COARSE?1.5:2;K.fs=1;K.ft=16;}if(K.lt&&t-K.lt<1500)K.ft=K.ft*.85+(t-K.lt)*.15;K.lt=t;if(K.ft>23&&nowOk(K,t)){if(K.q>1)K.q=Math.max(1,K.q-.25);else if((K.os||1)>.45)K.os=Math.max(.45,(K.os||1)-.15);else K.fs=Math.min(2.5,K.fs+.5);}}
  const d=fitCanvas(cv,K.q),main=cv.getContext('2d'),W=cv.width,H=cv.height,now=Date.now(),m=live.me;
  let c=main;const all=GT.kart.karts(G),fin=st.fin||{};
  for(const id in live.peers){const p=live.peers[id];p.rx+=(p.x-p.rx)*.35;p.ry+=(p.y-p.ry)*.35;p.ra+=ktWrap((p.a||0)-p.ra)*.35;}
  for(const id in K.rb){const r=K.rb[id];if(r.x==null)continue;r.rx+=(r.x-r.rx)*.35;r.ry+=(r.y-r.ry)*.35;r.ra+=ktWrap(r.a-r.ra)*.35;}
  // camera: chase view behind your kart (or the leader if you're watching)
  const order=all.slice().sort((a,b)=>(fin[a.id]&&fin[b.id])?fin[a.id]-fin[b.id]:fin[a.id]?-1:fin[b.id]?1:b.prog-a.prog);
  const foc=m?{x:m.x,y:m.y,a:m.spin>0?(K.cam?K.cam.a:m.a):m.a,v:Math.hypot(m.vx,m.vy)}:order[0]?{x:order[0].x,y:order[0].y,a:order[0].a,v:300}:{x:T.pts[0][0],y:T.pts[0][1],a:T.tg[0][2],v:0};
  if(!K.cam)K.cam={x:foc.x,y:foc.y,a:foc.a,z:1};const cam=K.cam;cam.a+=ktWrap(foc.a-cam.a)*.08;const la=Math.min(160,foc.v*.22);cam.x+=(foc.x+Math.cos(foc.a)*la-cam.x)*.18;cam.y+=(foc.y+Math.sin(foc.a)*la-cam.y)*.18;cam.z+=((1.12-Math.min(.32,foc.v/2600))-cam.z)*.05;
  const sc=Math.min(W,H)/900*cam.z*(W<H?1.15:1),cy=H*.6,rot=-Math.PI/2-cam.a,cr=Math.cos(rot),sr=Math.sin(rot);
  let proj=(x,y)=>{const dx=(x-cam.x)*sc,dy=(y-cam.y)*sc;return [W/2+dx*cr-dy*sr,cy+dx*sr+dy*cr];};
  const ch=K.view!=='top';let CP=null;
  if(ch){K.ca=K.ca==null?foc.a:K.ca+ktWrap(foc.a-K.ca)*.1;const back=230,f=Math.min(W,H)*1.02,hy=Math.round(H*(W>H?.36:.34)),hh=(H*.76-hy)*back/f,fx=Math.cos(K.ca),fy=Math.sin(K.ca);
   CP={f,hy,hh,fx,fy,ca:K.ca,cx:foc.x-fx*back,cy:foc.y-fy*back};const os=K.os||(K.os=COARSE?.6:1);if(!K.off||K.offS!==os){K.off=document.createElement('canvas');K.off.width=K.off.height=Math.round(1600*os);K.offS=os;}c=K.off.getContext('2d');}
  c.setTransform(1,0,0,1,0,0);c.fillStyle=th.bg;if(ch){const os=K.offS||1;c.fillRect(0,0,K.off.width,K.off.height);c.scale(os,os);c.translate(800,1560);c.rotate(-Math.PI/2-K.ca);c.translate(-CP.cx,-CP.cy);}else{c.fillRect(0,0,W,H);c.translate(W/2,cy);c.rotate(rot);c.scale(sc,sc);c.translate(-cam.x,-cam.y);}
  const [x0,y0,x1,y1]=T.bb;
  if(!T.pat){try{const pc=document.createElement('canvas');pc.width=pc.height=240;const q=pc.getContext('2d');q.fillStyle=th.bg;q.fillRect(0,0,240,240);q.fillStyle=th.bg2;q.fillRect(0,0,120,120);q.fillRect(120,120,120,120);T.pat=c.createPattern(pc,'repeat')||th.bg;}catch(e){T.pat=th.bg;}}
  c.fillStyle=T.pat;c.fillRect(x0-1600,y0-1600,x1-x0+3200,y1-y0+3200);
  if(th.night){c.strokeStyle='#ffffff08';c.lineWidth=2;for(let gx=Math.floor((x0-1600)/100)*100;gx<x1+1600;gx+=100){c.beginPath();c.moveTo(gx,y0-1600);c.lineTo(gx,y1+1600);c.stroke();}for(let gy=Math.floor((y0-1600)/100)*100;gy<y1+1600;gy+=100){c.beginPath();c.moveTo(x0-1600,gy);c.lineTo(x1+1600,gy);c.stroke();}}
  // track
  c.lineJoin='round';c.lineCap='round';if(!th.night){c.strokeStyle='#0000002a';c.lineWidth=T.W+50;c.stroke(T.path);}
  c.strokeStyle=th.k2;c.lineWidth=T.W+26;c.stroke(T.path);c.setLineDash([24,24]);c.strokeStyle=th.k1;c.stroke(T.path);c.setLineDash([]);
  if(th.night){c.shadowColor=th.k2;c.shadowBlur=30;}c.strokeStyle=th.road;c.lineWidth=T.W;c.stroke(T.path);c.shadowBlur=0;
  c.setLineDash([34,30]);c.strokeStyle=th.line;c.lineWidth=4;c.stroke(T.path);c.setLineDash([]);
  // skid marks
  c.strokeStyle=th.night?'#ffffff14':'#0000002e';c.lineWidth=6;c.beginPath();for(const s of K.skid){c.moveTo(s[0],s[1]);c.lineTo(s[2],s[3]);}c.stroke();
  // start line and grid
  {const p=T.pts[0],t=T.tg[0];c.save();c.translate(p[0],p[1]);c.rotate(t[2]);const hw=T.W/2,n=Math.ceil(T.W/12.5);for(let i=0;i<n;i++)for(let j=0;j<2;j++){c.fillStyle=(i+j)%2?'#fff':'#111';c.fillRect(j*12-12,-hw+i*12.5,12,12.5);}
   c.strokeStyle='#ffffff88';c.lineWidth=3;for(let s=0;s<8;s++){const bk=-70-Math.floor(s/2)*60,sd=(s%2?1:-1)*T.W*.24;c.beginPath();c.moveTo(bk+24,sd-16);c.lineTo(bk+30,sd-16);c.lineTo(bk+30,sd+16);c.lineTo(bk+24,sd+16);c.stroke();}c.restore();}
  // boost pads
  for(const pi of T.padI){const p=T.pts[pi],t=T.tg[pi];c.save();c.translate(p[0],p[1]);c.rotate(t[2]);const w=T.W*.5,pulse=(now/120)%3;c.fillStyle='#f97316';c.globalAlpha=.85;c.fillRect(0,-w/2,62,w);c.globalAlpha=1;
   for(let i=0;i<3;i++){c.fillStyle=Math.floor(pulse)===i?'#fff':'#fde047';c.beginPath();c.moveTo(8+i*18,-w/2+8);c.lineTo(20+i*18,0);c.lineTo(8+i*18,w/2-8);c.lineTo(2+i*18,w/2-8);c.lineTo(14+i*18,0);c.lineTo(2+i*18,-w/2+8);c.fill();}c.restore();}
  if(!ch){
  // item boxes
  if(!st.tt)for(const bx of T.box){if((K.boxT[bx.id]||0)>now)continue;c.save();c.translate(bx.x,bx.y);c.rotate(now/600+bx.id);const hue=(now/8+bx.id*40)%360;c.fillStyle=`hsla(${hue},90%,60%,.85)`;c.strokeStyle='#fff';c.lineWidth=3;c.beginPath();c.roundRect(-15,-15,30,30,6);c.fill();c.stroke();c.rotate(-(now/600+bx.id)-rot);c.fillStyle='#fff';c.font='bold 22px Nunito,sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('?',0,1);c.restore();}
  }
  if(!ch){
  // scenery
  for(const [x,y,s,r] of T.deco){c.save();c.translate(x,y);c.scale(s,s);
   if(th.deco==='tree'){c.fillStyle='#00000033';c.beginPath();c.arc(8,8,30,0,7);c.fill();c.fillStyle='#166534';c.beginPath();c.arc(0,0,30,0,7);c.fill();c.fillStyle='#22863a';c.beginPath();c.arc(-6,-6,19,0,7);c.fill();}
   else if(th.deco==='cactus'){if(r<.45){c.fillStyle='#00000026';c.beginPath();c.ellipse(6,6,26,18,r*6,0,7);c.fill();c.fillStyle='#a8865a';c.beginPath();c.ellipse(0,0,26,18,r*6,0,7);c.fill();c.fillStyle='#c4a174';c.beginPath();c.ellipse(-5,-4,14,9,r*6,0,7);c.fill();}
    else{c.fillStyle='#00000026';c.beginPath();c.arc(6,6,15,0,7);c.fill();c.fillStyle='#3f7d3a';for(const [ax,ay,ar] of [[0,0,15],[-18,4,9],[17,-5,9]]){c.beginPath();c.arc(ax,ay,ar,0,7);c.fill();}c.fillStyle='#5aa152';c.beginPath();c.arc(-3,-3,8,0,7);c.fill();}}
   else if(th.deco==='pine'){c.fillStyle='#0000001c';c.beginPath();c.arc(8,8,28,0,7);c.fill();c.fillStyle='#14532d';c.beginPath();for(let i=0;i<16;i++){const rr=i%2?16:30,aa=i*Math.PI/8;c.lineTo(Math.cos(aa)*rr,Math.sin(aa)*rr);}c.fill();c.fillStyle='#ffffffd0';c.beginPath();c.arc(-5,-5,10,0,7);c.fill();}
   else{const w=60+r*50,h=60+((r*7)%1)*50;c.fillStyle='#111833';c.strokeStyle=['#ec4899','#22d3ee','#a855f7','#facc15'][Math.floor(r*4)];c.lineWidth=3;c.shadowColor=c.strokeStyle;c.shadowBlur=18;c.fillRect(-w/2,-h/2,w,h);c.strokeRect(-w/2,-h/2,w,h);c.shadowBlur=0;c.fillStyle='#fde68a55';for(let i=-w/2+10;i<w/2-8;i+=16)for(let j=-h/2+10;j<h/2-8;j+=16)if(((i*7+j*3+r*100)|0)%3)c.fillRect(i,j,6,6);}
   c.restore();}
  }
  // bananas and shells
  const objs=[...K.objs.map(o=>[o.id,o.t,o.x,o.y])];for(const id in live.peers)(live.peers[id].o||[]).forEach(o=>objs.push(o));
  for(const o of objs){c.save();c.translate(o[2],o[3]);c.fillStyle='#00000040';c.beginPath();c.arc(4,4,12,0,7);c.fill();
   if(o[1]==='b'){c.rotate(now/900);c.fillStyle='#facc15';c.strokeStyle='#a16207';c.lineWidth=2;c.beginPath();c.arc(0,0,14,.4,Math.PI*1.3);c.arc(-4,-3,9,Math.PI*1.3,.4,true);c.closePath();c.fill();c.stroke();}
   else{c.fillStyle='#dc2626';c.beginPath();c.arc(0,0,13,0,7);c.fill();c.fillStyle='#fff';c.fillRect(-13,-3,26,6);c.fillStyle='#fecaca';c.beginPath();c.arc(-4,-5,4,0,7);c.fill();}c.restore();}
  // particles
  for(const p of K.parts){c.globalAlpha=Math.max(0,p.l/p.m);c.fillStyle=p.c;c.beginPath();c.arc(p.x,p.y,p.s*(.5+p.l/p.m*.5),0,7);c.fill();}c.globalAlpha=1;
  if(ch){c=main;ktChase(c,G,K,T,th,CP,W,H,d,now,all);proj=(x,y)=>{const p=ktPj(CP,W,x,y);return p?[p[0],p[1]-46*p[2]+30*d]:[-9999,-9999];};}
  // karts
  const kart=(x,y,a,L,f,steer)=>{if(ch)return;c.save();c.translate(x,y);c.rotate(a);if(f&8)c.rotate(now/40);kDraw2D(c,L,f,steer,now);c.restore();};
  const flagsOf=k=>(k.drift?(k.dc>1.35?3:k.dc>.7?2:1):0)|(k.boost>0?4:0)|(k.spin>0?8:0)|(k.shield>0?16:0);
  const labels=[];
  for(const x of all){if(x.id===ME)continue;const f=x.k?flagsOf(x.k):x.p?(x.p.f||0):(x.fl||0);const bi=x.bot?+x.id.slice(3):-1;kart(x.x,x.y,x.a,x.bot?kLivBot(bi):kLiv(x.id),f,x.k?x.k.steer:0);labels.push([x.x,x.y,x.bot?KBOT[bi]:nm1(x.id)]);}
  if(K.gpos&&!ch){c.globalAlpha=.4;kart(K.gpos.x,K.gpos.y,K.gpos.a,Object.assign(kLivItem(null,'ghost'),{c:'#e5e7eb'}),0,0);c.globalAlpha=1;}
  if(m)kart(m.x,m.y,m.a,kLiv(ME),flagsOf(m),m.steer);
  // screen-space overlay
  c.setTransform(1,0,0,1,0,0);
  if(m&&m.boost>0){c.strokeStyle='#ffffff40';c.lineWidth=2*d;for(let i=0;i<14;i++){const ang=Math.random()*Math.PI*2,r1=Math.min(W,H)*(.42+Math.random()*.1);c.beginPath();c.moveTo(W/2+Math.cos(ang)*r1,cy+Math.sin(ang)*r1);c.lineTo(W/2+Math.cos(ang)*r1*1.5,cy+Math.sin(ang)*r1*1.5);c.stroke();}}
  c.textAlign='center';c.lineJoin='round';c.font=`800 ${13*d}px Nunito,sans-serif`;for(const [x,y,n] of labels){const [sx,sy]=proj(x,y);c.lineWidth=4*d;c.strokeStyle='#000a';c.strokeText(n,sx,sy-30*d);c.fillStyle='#fff';c.fillText(n,sx,sy-30*d);}
  const myRank=m?order.findIndex(x=>x.id===ME):-1;const ord=n=>n+(['th','st','nd','rd'][(n%100>10&&n%100<14)?0:n%10<4?n%10:0]);
  const fmt=ms=>{if(!(ms>0))return '0:00.0';const s=ms/1000,mm=Math.floor(s/60),ss=(s-mm*60).toFixed(1);return mm+':'+(ss<10?'0':'')+ss;};
  const panel=(x,y,w,h)=>{c.fillStyle='#0009';c.beginPath();c.roundRect(x,y,w,h,12*d);c.fill();};
  const top=48*d;
  if(m){panel(10*d,top,(st.tt?205:150)*d,96*d);c.textAlign='left';c.fillStyle=myRank===0?'#fde047':'#fff';c.font=`900 ${38*d}px Nunito,sans-serif`;const rt=ord(myRank+1);c.fillText(rt,22*d,top+42*d);const rw=(c.measureText&&c.measureText(rt).width)||rt.length*22*d;c.font=`700 ${15*d}px Nunito,sans-serif`;c.fillStyle='#ffffffb0';c.fillText('/ '+all.length,22*d+rw+6*d,top+40*d);
   c.fillStyle='#fff';c.font=`800 ${15*d}px Nunito,sans-serif`;c.fillText(m.done?'Finished!':'Lap '+Math.max(1,Math.min(st.laps,m.lap+1))+' / '+st.laps,22*d,top+64*d);c.fillStyle='#ffffffc0';c.font=`700 ${13*d}px Nunito,sans-serif`;c.fillText('⏱ '+fmt(m.done?fin[ME]:now-st.start)+(m.best?'  ★ '+fmt(m.best):'')+(st.tt&&K.ghost&&K.ghost.t?'  👻 '+fmt(K.ghost.t):''),22*d,top+84*d);
   // item slot
   const isz=64*d,ix=W-isz-12*d;panel(ix,top,isz,isz);c.strokeStyle=m.item?'#fde047':'#ffffff40';c.lineWidth=3*d;c.beginPath();c.roundRect(ix,top,isz,isz,12*d);c.stroke();c.textAlign='center';c.textBaseline='middle';
   if(m.item){c.font=`${(m.item==='boost3'?14+(m.itemN>1?0:12):34)*d}px sans-serif`;c.fillText(m.item==='boost3'?'🍄'.repeat(m.itemN):KITEM[m.item],ix+isz/2,top+isz/2+2*d);}else{c.fillStyle='#ffffff40';c.font=`800 ${12*d}px Nunito,sans-serif`;c.fillText('ITEM',ix+isz/2,top+isz/2);}
   c.textBaseline='alphabetic';if(m.item&&!K.touch){c.fillStyle='#ffffffb0';c.font=`700 ${11*d}px Nunito,sans-serif`;c.fillText('press E',ix+isz/2,top+isz+15*d);}
   // speed
   const kmh=Math.round(Math.hypot(m.vx,m.vy)*.32);c.textAlign='center';c.font=`900 ${26*d}px Nunito,sans-serif`;c.lineWidth=5*d;c.strokeStyle='#000a';c.strokeText(kmh,W/2,H-(K.touch||live.joy?150:96)*d);c.fillStyle='#fff';c.fillText(kmh,W/2,H-(K.touch||live.joy?150:96)*d);c.font=`700 ${11*d}px Nunito,sans-serif`;c.fillStyle='#ffffffa0';c.fillText('KM/H',W/2,H-(K.touch||live.joy?136:82)*d);}
  // minimap
  {const mw=Math.min(150*d,W*.3),mh=mw*.7,mx=W-mw-12*d,my=top+(m?84:0)*d+(m&&m.item&&!K.touch?16*d:0);panel(mx,my,mw,mh);const s2=Math.min((mw-16*d)/(x1-x0),(mh-16*d)/(y1-y0)),ox=mx+mw/2-(x0+x1)/2*s2,oy=my+mh/2-(y0+y1)/2*s2;
   c.strokeStyle='#ffffffb0';c.lineWidth=4*d;c.beginPath();T.pts.forEach(([x,y],i)=>i?c.lineTo(ox+x*s2,oy+y*s2):c.moveTo(ox+x*s2,oy+y*s2));c.closePath();c.stroke();
   for(const x of all){if(x.id===ME)continue;c.fillStyle=x.bot?KBC[+x.id.slice(3)%KBC.length]:kcol(x.id);c.beginPath();c.arc(ox+x.x*s2,oy+x.y*s2,3.5*d,0,7);c.fill();}
   if(m){c.fillStyle=kcol(ME);c.strokeStyle='#fff';c.lineWidth=2*d;c.beginPath();c.arc(ox+m.x*s2,oy+m.y*s2,5*d,0,7);c.fill();c.stroke();}}
  // banners
  c.textAlign='center';const big=(txt,col,y)=>{c.font=`900 ${34*d}px Nunito,sans-serif`;c.lineWidth=6*d;c.strokeStyle='#000b';c.strokeText(txt,W/2,y);c.fillStyle=col;c.fillText(txt,W/2,y);};
  if(K.wrong>1&&Math.floor(now/400)%2)big('⚠ WRONG WAY','#f87171',H*.3);
  if(K.flash&&now-K.flash.t<1600)big(K.flash.txt,'#fde047',H*.3);
  const left=st.start-now;
  if(left>0){const lit=left>3000?0:4-Math.ceil(left/1000);const lw=40*d,lx=W/2-lw*1.6,ly=top;panel(lx-10*d,ly-4*d,lw*3.2+20*d,lw+8*d);for(let i=0;i<3;i++){c.fillStyle=i<lit?'#ef4444':'#3f1d1d';c.beginPath();c.arc(lx+lw*.5+i*lw*1.1,ly+lw/2,lw*.4,0,7);c.fill();}
   c.font=`800 ${15*d}px Nunito,sans-serif`;c.fillStyle='#fff';c.lineWidth=4*d;c.strokeStyle='#000a';const tip=T.n+' · '+st.laps+' laps';c.strokeText(tip,W/2,ly+lw+34*d);c.fillText(tip,W/2,ly+lw+34*d);
   if(m){const hint=K.touch?(W/d<520?'◀ ▶ steer · hold DRIFT on corners':'Steer ◀ ▶ · hold DRIFT in corners for a boost · 🎁 uses items'):'▲▼◀▶ or WASD drive · hold SPACE while turning to drift · E uses items';c.font=`700 ${13*d}px Nunito,sans-serif`;c.strokeText(hint,W/2,ly+lw+56*d);c.fillText(hint,W/2,ly+lw+56*d);}}
  if(m&&m.done){const fins=Object.keys(fin).sort((a,b)=>fin[a]-fin[b]);const bw=Math.min(300*d,W*.8),bh=(56+fins.length*24)*d,bx=W/2-bw/2,by=H*.36;panel(bx,by,bw,bh);c.fillStyle='#fde047';c.font=`900 ${22*d}px Nunito,sans-serif`;c.fillText('🏁 You finished '+ord(fins.indexOf(ME)+1)+'!',W/2,by+32*d);
   c.font=`700 ${14*d}px Nunito,sans-serif`;fins.forEach((id,i)=>{c.fillStyle=id===ME?'#fde047':'#fff';c.fillText((i+1)+'. '+(id.startsWith('cpu')?KBOT[+id.slice(3)]:id===ME?'You':nm1(id))+'  '+fmt(fin[id]),W/2,by+(58+i*24)*d);});}
  el.querySelector('.big3').textContent=left>0?(left>3000?'':Math.ceil(left/1000)):left>-800?'GO!':'';
  el.querySelector('.hl').textContent=m?'':'👀 Watching';{const kb=el.querySelector('.kview span');if(kb)kb.textContent=K.view==='top'?'Top view':'Chase view';}el.querySelector('.hr').textContent='';},
 final(G,el){const st=G.st||{},fin=st.fin||{},lap=st.lap||{},pl=plOf(G),ids=[...pl,...Array.from({length:st.bots||0},(_,i)=>'cpu'+i)];const T=ktPrep(st.tr||0);
  const order=ids.slice().sort((a,b)=>(fin[a]&&fin[b])?fin[a]-fin[b]:fin[a]?-1:fin[b]?1:0);const nmK=id=>id.startsWith('cpu')?KBOT[+id.slice(3)]+' 🤖':nm1(id);const fmt=ms=>{if(!(ms>0))return '—';const s=ms/1000,mm=Math.floor(s/60),ss=(s-mm*60).toFixed(2);return mm+':'+(ss<10?'0':'')+ss;};
  el.innerHTML=`<div class="kfin"><div style="font-size:56px">🏁</div><h2>${st.tt?'Time trial complete':'Race results'}</h2><p class="note">${esc(T.n)} · ${st.laps} laps</p><div class="kres">${order.map((id,i)=>`<div class="krow ${id===ME?'me':''}"><span class="kpos p${i+1}">${fin[id]?i+1:'DNF'}</span><span class="knm">${id.startsWith('cpu')?'<span class="av a-s" style="background:'+KBC[+id.slice(3)%KBC.length]+'">🤖</span>':avatar(id,'s',{dot:false})}<b>${esc(nmK(id))}</b></span><span class="kt">${fin[id]?fmt(fin[id]):'—'}</span><span class="kl note">${lap[id]?'★ '+fmt(lap[id]):''}</span></div>`).join('')}</div><button class="btn pri" type="button" data-gnext="${esc(G.id)}">Next: trophy ceremony 🏆 →</button></div>`;},
 update(G,el){}};

// =============== TAG ===============
const TAG={W:1400,H:900,R:22,walls:[[300,200,200,60],[900,180,60,240],[600,450,220,60],[200,600,60,200],[1050,600,220,60],[1150,300,60,160]]};
function tagCollide(o){o.x=Math.max(TAG.R,Math.min(TAG.W-TAG.R,o.x));o.y=Math.max(TAG.R,Math.min(TAG.H-TAG.R,o.y));for(const [x,y,w,h] of TAG.walls){const cx=Math.max(x,Math.min(x+w,o.x)),cy=Math.max(y,Math.min(y+h,o.y));const dx=o.x-cx,dy=o.y-cy,d=Math.hypot(dx,dy);if(d<TAG.R){if(d===0){o.y=y-TAG.R;continue;}o.x=cx+dx/d*TAG.R;o.y=cy+dy/d*TAG.R;}}}
GT.tag={n:'Tag',d:"Live tag in an arena. Whoever is 'it' chases the others. Spend the least time as it to win.",pp:'2–8 players',min:2,max:8,c:'#a855f7',c2:'#6b21a8',live:1,
 init:pl=>{const s=Date.now()+5000;return {start:s,dur:90000,it:pick(pl),tagAt:s,itT:{}};},turn:()=>null,
 mount(G,el){el.innerHTML=`<div class="cv"><canvas></canvas><div class="hud"><span class="hl"></span><span class="hr"></span></div><div class="big3"></div>${isPl(G)?padHTML('tag'):''}</div>`;bindPad(el);liveJoin(G);
  const pl=plOf(G),i=Math.max(0,pl.indexOf(ME)),a=i/pl.length*Math.PI*2;live.me={x:700+Math.cos(a)*420,y:450+Math.sin(a)*300,itMs:0,sent:false};tagCollide(live.me);if(G.local)tagBotsInit(G);
  const cv=el.querySelector('canvas');let last=performance.now();const gid=G.id;const loop=t=>{const dt=Math.min(.05,(t-last)/1000);last=t;if(live.gid!==gid||!cv.isConnected)return;const G=GAMES[gid];if(!G||G.status!=='playing'){if(G&&G.status&&G.status!=='playing'&&G.status!=='lobby')return;live.raf=requestAnimationFrame(loop);return;}try{GT.tag.step(G,dt);GT.tag.draw(G,cv,el);}catch(e){console.error(e);}live.raf=requestAnimationFrame(loop);};live.raf=requestAnimationFrame(loop);},
 stop(){liveStop();},
 step(G,dt){if(G.local)tagBots(G,dt);const st=G.st,m=live.me,K=live.keys,now=Date.now();if(!isPl(G)||!m)return;const on=now>=st.start&&now<st.start+st.dur;
  if(on){let dx=(K['arrowright']||K['d']?1:0)-(K['arrowleft']||K['a']?1:0),dy=(K['arrowdown']||K['s']?1:0)-(K['arrowup']||K['w']?1:0);if(live.joy){dx=live.joy[0];dy=live.joy[1];}const l=Math.hypot(dx,dy);if(l>1){dx/=l;dy/=l;}
   const sp=st.it===ME?330:300;m.x+=dx*sp*dt;m.y+=dy*sp*dt;tagCollide(m);if(st.it===ME)m.itMs+=dt*1000;
   if(st.it===ME&&now-st.tagAt>2000){for(const id in live.peers){const p=live.peers[id];if(Math.hypot(p.x-m.x,p.y-m.y)<TAG.R*2.1&&plOf(G).includes(id)){gwrite(G.id,{st:{it:id,tagAt:now}});toast('Tagged '+nm1(id)+'!');break;}}}}
  if(now>=st.start+st.dur&&!m.sent){m.sent=true;gwrite(G.id,{st:{itT:{[ME]:Math.round(m.itMs)}}});}
  if(live.room)live.room.presence({uid:ME,x:Math.round(m.x),y:Math.round(m.y)}).catch(()=>{});
  if(G.host===ME&&now>st.start+st.dur+1500){const pl=plOf(G),it=st.itT||{};if(pl.every(p=>it[p]!=null)||now>st.start+st.dur+8000){const sc=pl.filter(p=>it[p]!=null).sort((a,b)=>it[a]-it[b]);gfinish(G,sc.slice(0,1),'Tag: '+sc.map(p=>nm1(p)+' '+(it[p]/1000).toFixed(1)+'s as it').join(', '));}}},
 draw(G,cv,el){const st=G.st,d=fitCanvas(cv),c=cv.getContext('2d'),W=cv.width,H=cv.height,m=live.me,now=Date.now();
  for(const id in live.peers){const p=live.peers[id];p.rx+=(p.x-p.rx)*.4;p.ry+=(p.y-p.ry)*.4;}
  const sc=Math.min(W/(TAG.W+40),H/(TAG.H+40));c.setTransform(1,0,0,1,0,0);c.fillStyle='#120e22';c.fillRect(0,0,W,H);c.setTransform(sc,0,0,sc,(W-TAG.W*sc)/2,(H-TAG.H*sc)/2);
  c.fillStyle='#231c3d';c.beginPath();c.roundRect(0,0,TAG.W,TAG.H,30);c.fill();c.strokeStyle='#ffffff10';c.lineWidth=2;for(let x=0;x<TAG.W;x+=70){c.beginPath();c.moveTo(x,0);c.lineTo(x,TAG.H);c.stroke();}for(let y=0;y<TAG.H;y+=70){c.beginPath();c.moveTo(0,y);c.lineTo(TAG.W,y);c.stroke();}
  c.fillStyle='#8b5cff';for(const [x,y,w,h] of TAG.walls){c.beginPath();c.roundRect(x,y,w,h,14);c.fill();}
  const ball=(x,y,id,label)=>{const it=st.it===id;if(it){c.fillStyle='#ff5c7a55';c.beginPath();c.arc(x,y,TAG.R+14+Math.sin(now/120)*4,0,7);c.fill();}c.fillStyle=colOf(id);c.beginPath();c.arc(x,y,TAG.R,0,7);c.fill();c.lineWidth=4;c.strokeStyle=it?'#ff5c7a':'#fff';c.stroke();
   c.font='bold 20px Nunito,sans-serif';c.textAlign='center';c.fillStyle='#fff';c.fillText(it?'IT! '+label:label,x,y-TAG.R-10);};
  for(const id in live.peers){const p=live.peers[id];ball(p.rx,p.ry,id,nm1(id));}if(isPl(G)&&m)ball(m.x,m.y,ME,'You');
  const left=st.start-now,rem=st.start+st.dur-now;el.querySelector('.big3').textContent=left>0?Math.ceil(left/1000):left>-800?'GO!':rem<=0?'Time!':'';
  el.querySelector('.hl').textContent=st.it===ME?"You're IT! Tag someone":nm1(st.it)+' is it · run!';el.querySelector('.hr').textContent=rem>0?Math.ceil(Math.min(st.dur,rem)/1000)+'s':'';},
 update(G,el){}};

// =============== SOLO (your Apex games) ===============
GT.gp={local:'games/gp/index.html',n:'Grand Prix',d:'Apex Grand Prix: twenty cars, real circuits, pit stops and crashes.',pp:'Solo',solo:1,c:'#e10600',c2:'#450a0a',slug:'25405c94-fd73-4d72-a10b-8c8c0182ef57',url:'https://claude.ai/artifact/5boH2inWi7YwnELJuNasaW'};
GT.golf={local:'games/golf/index.html',n:'Golf',d:'Apex Golf: fairways, greens and wind. Play a round or a whole tour.',pp:'Solo',solo:1,c:'#0e9f6e',c2:'#064e3b',slug:'af21f22b-4247-4966-8110-d4b7ac309649',url:'https://claude.ai/artifact/af21f22b-4247-4966-8110-d4b7ac309649'};

// =============== LIFTOFF (coin game) ===============
const LO_FEED='zz-liftoff-feed',LO_MIN=10,LO_MAX=5000,LO_DAILY=3000;
let LO={ph:'idle',bet:50,auto:0,t0:0,crash:1,cashed:0,raf:0,hist:LS.get('lohist',[]),feed:{}};
const loMult=t=>Math.floor(Math.exp(0.12*t/1000)*100)/100;
function loCrashPoint(){const u=Math.random();if(u<0.03)return 1;return Math.min(1000,Math.max(1,Math.floor(97/(100*(1-u))*100)/100));}
function loDay(){const d=today();let x=LS.get('loday',{});if(x.d!==d)x={d,w:0};return x;}
function loStop(){cancelAnimationFrame(LO.raf);LO.raf=0;if(LO.ph==='fly'&&!LO.cashed){LO.ph='crash';}}
GT.liftoff={n:'Liftoff',d:'A rocket climbs and the multiplier rises. Cash out before it flies away! Coins only, just for fun.',pp:'Coins',solo:1,custom:1,c:'#f59e0b',c2:'#9a3412',
 open(){GV='solo-liftoff';$('#gv').classList.remove('hide');$('#gvName').textContent='Liftoff';$('#gvPls').innerHTML='';$('#gvQuit').classList.add('hide');gvKey='';setPresence();
  const el=$('#gvBody');if(!OWNER&&SRV===true&&!['16','18'].includes(myP().ageg)){el.innerHTML=`<div class="lobby"><div style="font-size:64px">🚀</div><h2>Liftoff is for ages 16 and up</h2><p class="note">It’s a betting-style game, so it unlocks on your 16th birthday. There are plenty of other games to earn coins with!</p><button class="btn pri" type="button" onclick="location.hash='#games';closeGame()">Back to games</button></div>`;return;}el.innerHTML=`<div class="lo"><div class="loHist"></div><div class="loStage"><canvas></canvas><div class="loBig">1.00×</div><div class="loMsg"></div></div>
   <div class="loCtl card"><div class="loRow"><label class="lb" style="margin:0" for="loBet">Bet</label><span class="coin" id="loBal"></span></div>
   <div class="loRow"><input id="loBet" class="field" type="number" min="${LO_MIN}" max="${LO_MAX}" step="10" value="${LO.bet}" inputmode="numeric"><button class="btn sm" data-lb="half">½</button><button class="btn sm" data-lb="dbl">2×</button><button class="btn sm" data-lb="max">Max</button></div>
   <div class="loRow"><label class="lb" style="margin:0;white-space:nowrap" for="loAuto">Auto cash out at</label><input id="loAuto" class="field" type="number" min="1.1" step="0.1" placeholder="Off" value="${LO.auto||''}" style="max-width:120px"><span class="note">×</span></div>
   <button class="btn pri loGo" style="width:100%;min-height:56px;font-size:20px">Launch</button><p class="note loNote" style="margin:8px 0 0"></p></div>
   <div class="card loFeed"><b>Big wins</b><div class="loFeedList note">No big wins yet. Be the first!</div></div></div>`;
  el.querySelector('.loGo').onclick=()=>LO.ph==='fly'?GT.liftoff.cash():GT.liftoff.launch();
  el.addEventListener('click',e=>{const b=e.target.closest('[data-lb]');if(!b||LO.ph==='fly')return;const i=$('#loBet');let v=+i.value||LO_MIN;v=b.dataset.lb==='half'?v/2:b.dataset.lb==='dbl'?v*2:Math.min(LO_MAX,coins());i.value=Math.max(LO_MIN,Math.min(LO_MAX,Math.floor(v)));});
  GT.liftoff.paint();GT.liftoff.draw();
  if(db&&!LO.sub){LO.sub=db.doc('games/'+LO_FEED).onSnapshot(s=>{LO.feed=(s.exists&&s.data().w)||{};GT.liftoff.feedPaint();},()=>{});}},
 paint(){if(!$('.lo'))return;$('#loBal').textContent=OWNER?'∞':coins().toLocaleString();const day=loDay();
  $('.loHist').innerHTML=LO.hist.slice(-14).reverse().map(m=>`<span class="chip" style="${m>=2?'background:#2ee6a822;color:var(--mint)':m<1.2?'background:#ff5c7a22;color:var(--bad)':''}">${m.toFixed(2)}×</span>`).join('');
  const go=$('.loGo');go.textContent=LO.ph==='fly'?(LO.cashed?'Cashed out!':'Cash out '+Math.floor(LO.bet*loMult(Date.now()-LO.t0)).toLocaleString()):'Launch';go.classList.toggle('mint',LO.ph==='fly'&&!LO.cashed);go.disabled=LO.ph==='fly'&&!!LO.cashed;
  $('.loNote').textContent=OWNER?'Admin: unlimited coins.':SRV===true?'Max bet '+(myP().ageg==='16'?'200':'1,000')+' · up to '+(myP().ageg==='16'?'1,000':'3,000')+' coins a day. Coins are just for fun: they can\'t be bought or cashed out.':'Bets today: '+day.w.toLocaleString()+' of '+LO_DAILY.toLocaleString()+' coins. Coins are just for fun: they can\'t be bought or cashed out.';},
 feedPaint(){const L=$('.loFeedList');if(!L)return;const w=Object.values(LO.feed).filter(x=>x&&x.by).sort((a,b)=>b.at-a.at).slice(0,12);resolveNames(w.map(x=>x.by)).then(()=>{L.innerHTML=w.length?w.map(x=>`<div style="display:flex;gap:8px;align-items:center;margin-top:6px">${avatar(x.by,'xs',{dot:false})}<span style="flex:1"><b style="color:var(--ink)">${esc(nm1(x.by))}</b> cashed out at <b style="color:var(--mint)">${(+x.m).toFixed(2)}×</b></span><span class="coin">+${(+x.amt).toLocaleString()}</span></div>`).join(''):'No big wins yet. Be the first!';});},
 launch(){if(!PROF[ME]){toast('Your profile is still loading');return;}const bet=Math.floor(+$('#loBet').value||0);const auto=+$('#loAuto').value||0;
  if(bet<LO_MIN){toast('Minimum bet is '+LO_MIN);return;}if(bet>LO_MAX){toast('Maximum bet is '+LO_MAX.toLocaleString());return;}if(!OWNER&&bet>coins()){toast('Not enough coins');return;}
  const day=loDay();if(!OWNER&&day.w+bet>LO_DAILY){toast('Daily limit reached','You can bet '+LO_DAILY.toLocaleString()+' coins a day. Come back tomorrow!');return;}
  if(SRV!==false){$('.loGo').disabled=true;srv('lo-bet',{bet,auto}).then(r=>{$('.loGo').disabled=false;if(r&&r.error){toast(r.error);return;}if(r===null)return GT.liftoff.launchLocal(bet,auto);LO.srv=1;LO.lim=r.limit;LO.bet=bet;LO.auto=auto>=1.01?auto:0;LO.ph='fly';LO.cashed=0;LO.crash=1e9;LO.t0=Date.now();$('.loMsg').textContent='';GT.liftoff.fly();
    clearInterval(LO.poll);LO.poll=setInterval(()=>{if(LO.ph!=='fly'){clearInterval(LO.poll);return;}srv('lo-status').then(s=>{if(!s||s.error||LO.ph!=='fly')return;if(s.cashed&&!LO.cashed)GT.liftoff.cashShow(s.cashed,s.win);if(s.crashed||s.idle||s.cashed){LO.crash=s.crash||loMult(Date.now()-LO.t0);clearInterval(LO.poll);}});},700);});return;}
  GT.liftoff.launchLocal(bet,auto);},
 launchLocal(bet,auto){const day=loDay();if(!OWNER){day.w+=bet;LS.set('loday',day);}LO.srv=0;LO.bet=bet;LO.auto=auto>=1.01?auto:0;earn(-bet);LO.ph='fly';LO.cashed=0;LO.crash=loCrashPoint();LO.t0=Date.now();$('.loMsg').textContent='';GT.liftoff.fly();},
 fly(){
  const loop=()=>{if(LO.ph!=='fly')return;const m=loMult(Date.now()-LO.t0);if(!LO.cashed&&LO.auto&&m>=LO.auto)GT.liftoff.cash(LO.auto);if(m>=LO.crash){GT.liftoff.boom();return;}GT.liftoff.draw();GT.liftoff.paint();LO.raf=requestAnimationFrame(loop);};LO.raf=requestAnimationFrame(loop);GT.liftoff.paint();},
 cash(at){if(LO.ph!=='fly'||LO.cashed)return;if(LO.srv){if(LO.asking)return;LO.asking=1;srv('lo-cash').then(r=>{LO.asking=0;if(!r||r.error){if(r)toast(r.error);return;}if(r.cashed)GT.liftoff.cashShow(r.cashed,r.win);if(r.crash)LO.crash=r.crash;else if(r.crashed)LO.crash=loMult(Date.now()-LO.t0);});return;}
  const m=at||loMult(Date.now()-LO.t0);if(m>=LO.crash)return;earn(Math.floor(LO.bet*m));GT.liftoff.cashShow(m,Math.floor(LO.bet*m));},
 cashShow(m,win){if(LO.cashed)return;LO.cashed=m;ding(true);
  $('.loMsg').innerHTML=`<span style="color:var(--mint)">You cashed out at ${m.toFixed(2)}× · +${win.toLocaleString()}</span>`;if(m>=5)confetti(60);
  if(m>=3&&db){const id=newId();const fe=Object.entries(LO.feed).filter(([,x])=>x).sort((a,b)=>a[1].at-b[1].at);const patch={w:{[id]:{by:ME,m,amt:win,at:Date.now()}}};if(fe.length>25)for(const [k] of fe.slice(0,fe.length-25))patch.w[k]=null;
   db.doc('games/'+LO_FEED).update(patch).catch(e=>{if(e&&e.code==='invalid_argument')db.doc('games/'+LO_FEED).set({type:'feed',w:{[id]:{by:ME,m,amt:win,at:Date.now()}}}).catch(()=>{});});}
  GT.liftoff.paint();},
 boom(){LO.ph='crash';LO.hist.push(LO.crash);LO.hist=LO.hist.slice(-30);LS.set('lohist',LO.hist);GT.liftoff.draw(true);
  if(!LO.cashed)$('.loMsg').innerHTML=`<span style="color:var(--bad)">Flew away at ${LO.crash.toFixed(2)}× · −${LO.bet.toLocaleString()}</span>`;
  setTimeout(()=>{if(LO.ph==='crash')LO.ph='idle';GT.liftoff.paint();},900);GT.liftoff.paint();},
 draw(boom){const cv=$('.lo canvas');if(!cv)return;const d=fitCanvas(cv),c=cv.getContext('2d'),W=cv.width,H=cv.height;const t=LO.ph==='idle'?0:Date.now()-LO.t0;const m=LO.ph==='crash'?LO.crash:loMult(t);
  const g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,'#0b0620');g.addColorStop(1,'#2a1150');c.fillStyle=g;c.fillRect(0,0,W,H);
  c.fillStyle='#ffffff55';for(let i=0;i<60;i++){const x=(hashStr('s'+i)%1000)/1000*W,y=((hashStr('y'+i)%1000)/1000*H+t*.02*(1+i%3))%H;c.fillRect(x,y,1.5*d,1.5*d);}
  const pad=30*d,maxT=Math.max(8000,t*1.15),maxM=Math.max(2,m*1.2);const X=tt=>pad+(W-2*pad)*tt/maxT,Y=mm=>H-pad-(H-2*pad)*(mm-1)/(maxM-1);
  if(LO.ph!=='idle'){c.beginPath();c.moveTo(X(0),Y(1));for(let s=0;s<=60;s++){const tt=t*s/60;c.lineTo(X(tt),Y(Math.min(m,Math.exp(0.12*tt/1000))));}c.lineWidth=4*d;c.strokeStyle=boom||LO.ph==='crash'?'#ff5c7a':'#ffc53d';c.stroke();
   c.lineTo(X(t),H-pad);c.lineTo(X(0),H-pad);c.closePath();c.fillStyle=boom||LO.ph==='crash'?'#ff5c7a22':'#ffc53d22';c.fill();
   const rx=X(t),ry=Y(m),ang=Math.atan2(Y(m)-Y(Math.exp(0.12*Math.max(0,t-300)/1000)),X(t)-X(Math.max(0,t-300)));c.save();c.translate(rx,ry);c.rotate(ang);
   if(LO.ph==='crash'){c.fillStyle='#ffb300';for(let i=0;i<10;i++){c.beginPath();c.arc((Math.random()-.5)*40*d,(Math.random()-.5)*40*d,(4+Math.random()*8)*d,0,7);c.fill();}}
   else{c.fillStyle='#ff6a00';c.beginPath();c.moveTo(-22*d,-5*d);c.lineTo(-36*d-Math.random()*10*d,0);c.lineTo(-22*d,5*d);c.fill();c.fillStyle='#f4f1ff';c.beginPath();c.moveTo(20*d,0);c.quadraticCurveTo(8*d,-10*d,-20*d,-8*d);c.lineTo(-20*d,8*d);c.quadraticCurveTo(8*d,10*d,20*d,0);c.fill();c.fillStyle='#8b5cff';c.beginPath();c.arc(4*d,0,4*d,0,7);c.fill();c.fillStyle='#ff5c7a';c.fillRect(-20*d,-12*d,8*d,6*d);c.fillRect(-20*d,6*d,8*d,6*d);}
   c.restore();}
  const big=$('.loBig');big.textContent=(LO.ph==='idle'?(LO.hist.length?LO.hist[LO.hist.length-1]:1):m).toFixed(2)+'×';big.style.color=LO.ph==='crash'?'#ff5c7a':LO.cashed?'#2ee6a8':'#fff';}
};
GT.cricket={local:'games/cricket/index.html',n:'Cricket',d:'Apex Cricket: bat, bowl and chase targets in T20s, Tests and a career.',pp:'Solo',solo:1,c:'#0f7a3d',c2:'#05220f'};
GT.fc={local:'games/fc/index.html',n:'FC',d:'Apex FC: leagues, cups and a pro career as your own player.',pp:'Solo',solo:1,c:'#1d4ed8',c2:'#06123a'};
fillPicker();

// =============== LEADERBOARDS ===============
const wkKey=()=>{const d=new Date(),day=(d.getDay()+6)%7,m=new Date(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate()-day));return m.toISOString().slice(0,10);};
const ct=(p,t,k)=>+(((p.cntT||{})[t]||{})[k])||0;
const fmtLap=ms=>{const s=ms/1000,m=Math.floor(s/60),x=(s-m*60).toFixed(2);return (m?m+':':'')+(m&&x<10?'0':'')+x+'s';};
const LBS=[
 {k:'week',n:'🔥 Wins this week',v:p=>p.wk&&p.wk.k===wkKey()?+p.wk.w||0:0},{k:'wins',n:'👑 All-time wins',v:p=>+((p.cnt||{}).w)||0},{k:'games',n:'🎮 Games played',v:p=>+((p.cnt||{}).g)||0},
 {k:'gpmp',n:'🏁 Grand Prix Online wins',v:p=>ct(p,'gpmp','w')},{k:'gpsolo',n:'🏎️ Grand Prix podiums (solo)',v:p=>+((p.lb||{}).gpPod)||0},
 {k:'kart',n:'🏎️ Kart wins',v:p=>ct(p,'kart','w')},...KTRACKS.map((t,i)=>({k:'kl'+i,n:'⏱ Kart fastest lap · '+t.n,v:p=>+((p.lb||{})['kart'+i])||0,low:1,fmt:fmtLap})),
 {k:'chess',n:'♟️ Chess wins',v:p=>ct(p,'chess','w')},{k:'cricket',n:'🏏 Cricket highest score',v:p=>+((p.lb||{}).cricket)||0,fmt:v=>v+' runs'},{k:'crw',n:'🏏 Cricket wins',v:p=>ct(p,'cricket','w')},
 {k:'fc',n:'⚽ FC wins',v:p=>ct(p,'fc','w')},{k:'fcg',n:'⚽ FC most goals in a match',v:p=>+((p.lb||{}).fcGoals)||0,fmt:v=>v+' goals'},
 {k:'golf18',n:'⛳ Golf best 18-hole round',v:p=>(p.lb||{}).golf18,low:1,has:p=>(p.lb||{}).golf18!=null,fmt:v=>v===0?'E':(v>0?'+':'')+v},{k:'golf9',n:'⛳ Golf best 9-hole round',v:p=>(p.lb||{}).golf9,low:1,has:p=>(p.lb||{}).golf9!=null,fmt:v=>v===0?'E':(v>0?'+':'')+v},
 ...['c4','bs','wild','draw','imp','type','lava','tag'].filter(t=>GT[t]).map(t=>({k:t,n:'🏆 '+GT[t].n+' wins',v:p=>ct(p,t,'w')})),
 {k:'streak',n:'🔥 Login streak',v:p=>+p.dstreak||0,fmt:v=>v+' days'}];
let LB={k:'week',who:'all'};
function renderLB(){const el=$('#lbBox');if(!el||!PROF[ME])return;const b=LBS.find(x=>x.k===LB.k)||LBS[0];
 let ids=Object.keys(PROF).filter(id=>!BANNED[id]&&(id===ME||((P(id).priv||{}).lb!=='off'))&&(LB.who==='all'||id===ME||(typeof mutual==='function'&&mutual(id))));
 const has=b.has||(p=>{const v=b.v(p);return v!=null&&v>0;});ids=ids.filter(id=>has(P(id)));
 ids.sort((a,c)=>b.low?b.v(P(a))-b.v(P(c)):b.v(P(c))-b.v(P(a)));const me=ids.indexOf(ME),top=ids.slice(0,20),f=b.fmt||(v=>v.toLocaleString());
 el.innerHTML=`<div class="lbHead"><select class="field" id="lbSel" aria-label="Leaderboard">${LBS.map(x=>`<option value="${x.k}" ${x.k===b.k?'selected':''}>${esc(x.n)}</option>`).join('')}</select><div class="lbWho">${[['all','Everyone'],['fr','Friends']].map(([k,n])=>`<button type="button" class="chip ${LB.who===k?'on':''}" data-lbwho="${k}">${n}</button>`).join('')}</div></div>
  ${top.length?`<div class="lbList">${top.map((id,i)=>`<div class="lbRow ${id===ME?'me':''}" data-prof="${esc(id)}"><span class="lbPos p${i+1}">${i<3?['🥇','🥈','🥉'][i]:i+1}</span>${avatar(id,'s',{dot:false})}<span class="lbNm">${nameHTML(id,false)}</span><b class="lbV">${esc(f(b.v(P(id))))}</b></div>`).join('')}</div>${me>=20?`<p class="note">You’re #${me+1} with ${esc(f(b.v(myP())))}.</p>`:me<0?'<p class="note">You’re not on this board yet. Play to get on it!</p>':''}`:'<p class="note">Nobody is on this board yet. Be the first!</p>'}
  ${b.k==='week'?`<p class="note" style="margin-top:6px">Resets every Monday.</p>`:''}`;}
document.addEventListener('change',e=>{if(e.target&&e.target.id==='lbSel'){LB.k=e.target.value;renderLB();}});
document.addEventListener('click',e=>{const w=e.target.closest('[data-lbwho]');if(w){LB.who=w.dataset.lbwho;renderLB();}});

// =============== BOTS: play on your own against the computer (easy / medium / hard) ===============
const BOTN=['Byte','Pixel','Turbo','Nova','Blitz','Echo','Sparky','Comet'];
const isBot=id=>String(id||'').startsWith('bot:');
const botLv=G=>({easy:0,medium:1,hard:2})[G&&G.diff]??1;
const brnd=(a,b)=>a+Math.random()*(b-a);
function asBot(id,fn){const me=ME;ME=id;try{return fn();}finally{ME=me;}}
const botW={};// waits: one timer per game state
function botAfter(G,key,ms){const w=botW[G.id+'|'+key];if(!w){botW[G.id+'|'+key]=Date.now()+ms;return false;}return Date.now()>=w;}
function botGame(type,o){o=o||{};if(type==='gpmp'){openEmbed('gp');return;}const g=GT[type];if(!g||!g.init)return;
 if(type==='chess'){const cb=CHB.find(x=>x[0]===o.d)||CHB[5];const b='bot:'+cb[0];NAMES[b]=cb[1];BOTAV[b]=cb[2];const col=o.col==='w'||o.col==='b'?o.col:(Math.random()<.5?'w':'b');
  const pl=col==='w'?[ME,b]:[b,ME];const id='bot-'+newId();const G={id,type,local:1,diff:cb[0],dl:cb[1]+' ('+cb[3]+')',col:o.col||'r',nb:1,chat:'',host:ME,pm:{[pl[0]]:1,[pl[1]]:2},pl,status:'playing',at:Date.now(),t0:Date.now()};
  G.st=g.init(pl,G);G.talk=[];GAMES[id]=G;botTickOn();openGame(id);onGames();setTimeout(()=>chSay(G,'hi'),700);return;}
 const d=['easy','medium','hard'].includes(o.d)?o.d:'medium';const lo=Math.max(type==='kart'||type==='type'?0:1,(g.min||2)-1),hi=Math.min(7,(g.max||2)-1);
 const n=type==='kart'?0:Math.max(lo,Math.min(hi,+o.n||Math.min(hi,Math.max(lo,3))));
 const id='bot-'+newId();const bots=shuffle(BOTN).slice(0,n).map(nm=>{const b='bot:'+nm.toLowerCase();NAMES[b]=nm+' Bot';return b;});
 let pl=[ME,...bots];if(type==='c4'&&Math.random()<.5)pl=[bots[0],ME];
 const G={id,type,local:1,diff:d,nb:type==='kart'?Math.max(1,Math.min(7,+o.n||5)):n,chat:'',host:ME,pm:Object.fromEntries(pl.map((p,i)=>[p,i+1])),pl,status:'playing',at:Date.now(),t0:Date.now()};
 if(type==='kart')G.opt={bots:G.nb};
 G.st=g.init(pl,G);GAMES[id]=G;botTickOn();openGame(id);onGames();}
PK.botGame=botGame;
let botT=0;function botTickOn(){if(!botT)botT=setInterval(botTick,200);}
function botTick(){let any=0;for(const G of Object.values(GAMES)){if(!G.local||G.status!=='playing')continue;any=1;try{if(BOT[G.type])BOT[G.type](G);}catch(e){console.error(e);}}if(!any){clearInterval(botT);botT=0;}}
const BOT={};

// ---- Connect 4 ----
function c4Drop(b,c,p){for(let r=5;r>=0;r--){const i=r*7+c;if(b[i]==='.')return [b.slice(0,i)+p+b.slice(i+1),i];}return null;}
function c4Eval(b,me,op){let s=0;for(let r=0;r<6;r++)if(b[r*7+3]===me)s+=3;
 const W=(a,bb,c,d)=>{let m=0,o=0;for(const i of [a,bb,c,d]){if(b[i]===me)m++;else if(b[i]===op)o++;}if(m&&o)return 0;if(m===3)return 6;if(m===2)return 2;if(o===3)return -5;if(o===2)return -1;return 0;};
 for(let r=0;r<6;r++)for(let c=0;c<7;c++){const i=r*7+c;if(c<4)s+=W(i,i+1,i+2,i+3);if(r<3)s+=W(i,i+7,i+14,i+21);if(r<3&&c<4)s+=W(i,i+8,i+16,i+24);if(r<3&&c>2)s+=W(i,i+6,i+12,i+18);}return s;}
function c4Neg(b,depth,al,be,me,op){let best=-1e9,any=false;for(const c of [3,2,4,1,5,0,6]){const d=c4Drop(b,c,me);if(!d)continue;any=true;let s;
  if(GT.c4.line(d[0],d[1]))s=100000+depth;else if(depth===0)s=c4Eval(d[0],me,op);else s=-c4Neg(d[0],depth-1,-be,-al,op,me);if(s>best)best=s;if(best>al)al=best;if(al>=be)break;}return any?best:0;}
function c4Pick(b,me,op,lv){const cols=[0,1,2,3,4,5,6].filter(c=>b[c]==='.');const win=p=>cols.find(c=>{const d=c4Drop(b,c,p);return d&&GT.c4.line(d[0],d[1]);});
 const w=win(me),l=win(op);
 if(lv===0){if(w!=null&&Math.random()<.6)return w;if(l!=null&&Math.random()<.45)return l;const wt=cols.flatMap(c=>Array(4-Math.abs(3-c)).fill(c));return pick(wt);}
 if(w!=null)return w;if(l!=null)return l;
 if(lv===1){const safe=cols.filter(c=>{const d=c4Drop(b,c,me);const e=c4Drop(d[0],c,op);return !(e&&GT.c4.line(e[0],e[1]));});const pool=safe.length?safe:cols;let bs=-1e9,bc=pool[0];for(const c of pool){const s=c4Eval(c4Drop(b,c,me)[0],me,op)+Math.random()*4;if(s>bs){bs=s;bc=c;}}return bc;}
 let bs=-1e9,bc=cols[0];for(const c of [3,2,4,1,5,0,6]){if(!cols.includes(c))continue;const d=c4Drop(b,c,me);const s=-c4Neg(d[0],5,-1e9,1e9,op,me)+Math.random();if(s>bs){bs=s;bc=c;}}return bc;}
BOT.c4=G=>{const st=G.st;if(!isBot(st.t))return;const lv=botLv(G);if(!botAfter(G,'c4'+st.mv,[900,750,600][lv]+Math.random()*700))return;
 const pl=plOf(G),me=pl[0]===st.t?'r':'y',op=me==='r'?'y':'r';const col=c4Pick(st.b,me,op,lv);asBot(st.t,()=>GT.c4.move(G,col));};

// ---- Battleship ----
const BOTL={};
function bsPick(sh,lv){const un=[...Array(100).keys()].filter(i=>!sh[i]);const hits=un.length?Object.keys(sh).filter(k=>sh[k]==='h').map(Number):[];
 const nb=i=>[i-10,i+10,i%10?i-1:-1,i%10<9?i+1:-1].filter(x=>x>=0&&x<100&&!sh[x]);
 if(lv===0){if(hits.length&&Math.random()<.55){const c=hits.flatMap(nb);if(c.length)return pick(c);}return pick(un);}
 if(lv===1){if(hits.length){let c=[];for(const h of hits)for(const d of [1,10]){if(hits.includes(h+d)||hits.includes(h-d)){let a=h;while(sh[a]==='h'&&(d===1?a%10>0:a>=10))a-=d;if(!sh[a]&&(d!==1||Math.floor(a/10)===Math.floor(h/10)))c.push(a);let z=h;while(sh[z]==='h'&&(d===1?z%10<9:z<90))z+=d;if(!sh[z]&&(d!==1||Math.floor(z/10)===Math.floor(h/10)))c.push(z);}}
   if(!c.length)c=hits.flatMap(nb);if(c.length)return pick(c);}const par=un.filter(i=>(Math.floor(i/10)+i)%2===0);return pick(par.length?par:un);}
 // hard: count every way the remaining ships could still fit
 const sunk=Object.keys(sh).filter(k=>sh[k]==='s').map(Number);const seen=new Set(),sizes=BSZ.slice();
 for(const s of sunk){if(seen.has(s))continue;let comp=[s],q=[s];seen.add(s);while(q.length){const x=q.pop();for(const y of [x-10,x+10,x%10?x-1:-1,x%10<9?x+1:-1])if(y>=0&&y<100&&sh[y]==='s'&&!seen.has(y)){seen.add(y);comp.push(y);q.push(y);}}const j=sizes.indexOf(comp.length);if(j>=0)sizes.splice(j,1);}
 const W=new Float64Array(100);
 for(const n of sizes)for(let r=0;r<10;r++)for(let c=0;c<10;c++)for(const h of [1,0]){if(h?c+n>10:r+n>10)continue;let ok=true,hc=0;const cells=[];for(let k=0;k<n;k++){const i=h?r*10+c+k:(r+k)*10+c;const v=sh[i];if(v==='m'||v==='s'){ok=false;break;}if(v==='h')hc++;cells.push(i);}
  if(!ok||(hits.length&&!hc))continue;const w=hits.length?1+hc*25:1;for(const i of cells)if(!sh[i])W[i]+=w;}
 let best=-1,bi=[];for(const i of un){if(W[i]>best){best=W[i];bi=[i];}else if(W[i]===best)bi.push(i);}return pick(bi.length?bi:un);}
BOT.bs=G=>{const st=G.st,pl=plOf(G),bot=pl.find(isBot),hu=pl.find(x=>!isBot(x));if(!BOTL[G.id])BOTL[G.id]=bsRandom();const lv=botLv(G);
 if(st.ph==='place'){if(!(st.rd||{})[bot]&&botAfter(G,'bsp',1500))gwrite(G.id,{st:{rd:{[bot]:true}}});return;}
 if(st.ph!=='fire')return;const atB=(st.sh||{})[bot]||{};const pend=Object.keys(atB).filter(k=>atB[k]==='p');
 if(pend.length){if(!botAfter(G,'bsa'+pend[0]+':'+Object.keys(atB).length,400))return;const ships=BOTL[G.id],i=+pend[0],res={};const ship=ships.find(s=>s.includes(i));
  if(!ship)res[i]='m';else{const hitNow=new Set(Object.keys(atB).filter(k=>atB[k]==='h'||atB[k]==='s').map(Number));hitNow.add(i);if(ship.every(x=>hitNow.has(x)))ship.forEach(x=>res[x]='s');else res[i]='h';}
  const after={...atB,...res};const sunk=ships.filter(s=>s.every(x=>after[x]==='s')).length;
  if(sunk>=ships.length)gfinish(G,[hu],nm1(hu)+' sank '+nm1(bot)+"'s whole fleet",{st:{sh:{[bot]:res}}});else gwrite(G.id,{st:{sh:{[bot]:res},t:bot}});return;}
 if(st.t!==bot)return;const atH=(st.sh||{})[hu]||{};if(Object.values(atH).includes('p'))return;
 if(!botAfter(G,'bsf'+Object.keys(atH).length,[1200,950,750][lv]+Math.random()*600))return;gwrite(G.id,{st:{sh:{[hu]:{[bsPick(atH,lv)]:'p'}}}});};

// ---- Wild Cards ----
function wcBestCol(h,skip,lv){const n={r:0,g:0,b:0,y:0};h.forEach((c,i)=>{if(i!==skip&&c[0]!=='w')n[c[0]]++;});if(lv===0)return pick('rgby'.split(''));return Object.keys(n).sort((a,b)=>n[b]-n[a]||Math.random()-.5)[0];}
BOT.wild=G=>{const st=G.st,b=st.o[st.i];if(!isBot(b))return;const lv=botLv(G);if(!botAfter(G,'w'+st.n+(st.drew?'d':''),[1300,1050,850][lv]+Math.random()*700))return;const h=st.h[b];
 if(st.drew){const i=h.length-1;if(WC.ok(h[i],st)&&(lv>0||Math.random()<.8))asBot(b,()=>GT.wild.play(G,i,wcBestCol(h,i,lv)));else asBot(b,()=>GT.wild.pass(G));return;}
 const ok=h.map((c,i)=>[c,i]).filter(([c])=>WC.ok(c,st));if(!ok.length){asBot(b,()=>GT.wild.draw(G));return;}
 let ch;if(lv===0)ch=pick(ok);else{const nx=st.o[GT.wild.next(st)],nc=(st.h[nx]||[]).length,mine=h.length,cnt=wcBestCol(h,-1,1);
  const score=([c])=>{const v=WC.val(c);let s=0;if(c[0]==='w')s-=lv===2&&mine>2?8:4;else{if(c[0]===cnt)s+=3;if(/\d/.test(v))s+=2;}
   if(lv===2){if(nc<=2&&(v==='d'||v==='w4'||v==='s'||(v==='v'&&st.o.length===2)))s+=12;if(mine<=2&&c[0]==='w')s+=6;if(/\d/.test(v))s+=(+v)/10;}return s+Math.random();};
  ch=ok.sort((a,b)=>score(b)-score(a))[0];}
 asBot(b,()=>GT.wild.play(G,ch[1],wcBestCol(h,ch[1],lv)));};

// ---- Draw & Guess ----
const DEMO={apple:'🍎',banana:'🍌',pizza:'🍕',burger:'🍔',cake:'🎂',donut:'🍩','ice cream':'🍦',cookie:'🍪',cat:'🐱',dog:'🐶',fish:'🐟',bird:'🐦',snake:'🐍',spider:'🕷️',rabbit:'🐰',horse:'🐴',elephant:'🐘',giraffe:'🦒',lion:'🦁',penguin:'🐧',octopus:'🐙',shark:'🦈',whale:'🐳',butterfly:'🦋',bee:'🐝',house:'🏠',castle:'🏰',tent:'⛺',rocket:'🚀',plane:'✈️',car:'🚗',bus:'🚌',train:'🚆',bicycle:'🚲',boat:'⛵',helicopter:'🚁',tractor:'🚜',sun:'☀️',moon:'🌙',star:'⭐',rainbow:'🌈',cloud:'☁️',lightning:'⚡',snowman:'⛄',tree:'🌳',flower:'🌸',cactus:'🌵',mushroom:'🍄',volcano:'🌋',island:'🏝️',mountain:'⛰️',beach:'🏖️',guitar:'🎸',drum:'🥁',piano:'🎹',trumpet:'🎺',camera:'📷',phone:'📱',laptop:'💻',robot:'🤖',alien:'👽',ghost:'👻',dragon:'🐉',unicorn:'🦄',crown:'👑',sword:'🗡️',shield:'🛡️',key:'🔑',lock:'🔒',clock:'⏰',umbrella:'☂️',glasses:'👓',hat:'🎩',shoe:'👟',sock:'🧦',shirt:'👕',backpack:'🎒',balloon:'🎈',kite:'🪁',candle:'🕯️',gift:'🎁',ladder:'🪜',hammer:'🔨',scissors:'✂️',toothbrush:'🪥',football:'⚽',basketball:'🏀',tennis:'🎾',trophy:'🏆',medal:'🏅',skateboard:'🛹',chair:'🪑',bed:'🛏️',bathtub:'🛁',door:'🚪',window:'🪟',mailbox:'📫',anchor:'⚓',compass:'🧭',map:'🗺️',ninja:'🥷',wizard:'🧙',king:'🤴',queen:'👸',astronaut:'🧑‍🚀',doctor:'🧑‍⚕️',chef:'🧑‍🍳',firefighter:'🧑‍🚒',teacher:'🧑‍🏫','hot dog':'🌭','fire truck':'🚒','light bulb':'💡','traffic light':'🚦','roller coaster':'🎢','soccer ball':'⚽'};
const dgPlan={};
BOT.draw=G=>{const st=G.st,dr=GT.draw.drawer(st),lv=botLv(G),now=Date.now();
 if(isBot(dr)){
  if(st.ph==='pick'){if(botAfter(G,'dp'+st.r,1800)){let w=(st.ch||[]).find(x=>DEMO[x]);if(!w)w=pick(Object.keys(DEMO));gwrite(G.id,{st:{ph:'draw',w,t0:Date.now(),ch:[],be:DEMO[w],bd:[68000,50000,34000][lv]}});}return;}
  if(st.ph==='draw'){const gu=Object.keys((st.g||{})[st.r]||{}).length;if(now-st.t0>DT||gu>=st.o.length-1){if(botAfter(G,'de'+st.r,1200))GT.draw.advance(G);}}
  else if(st.ph==='reveal'&&now-(st.rt||0)>4500)GT.draw.advance(G);}
 else if(st.ph==='reveal'&&GV!==G.id&&now-(st.rt||0)>4500)GT.draw.advance(G);
 if(st.ph!=='draw')return;
 for(const b of st.o){if(!isBot(b)||b===dr||((st.g||{})[st.r]||{})[b])continue;const k=G.id+':'+st.r+':'+b;
  let p=dgPlan[k];if(!p){const human=!isBot(dr);const ok=Math.random()<(human?[.45,.7,.9]:[.65,.85,.97])[lv];const at=st.t0+1000*(human?[brnd(40,74),brnd(24,60),brnd(12,42)]:[brnd(35,68),brnd(22,50),brnd(14,36)])[lv];
   p=dgPlan[k]={ok,at,wr:[st.t0+brnd(6000,DT*.6),st.t0+brnd(10000,DT*.8)].filter(()=>Math.random()<[.8,.6,.35][lv])};}
  if(p.wr.length&&now>=p.wr[0]){p.wr.shift();const L=st.w.length;const cand=DWORDS.filter(x=>x!==st.w&&Math.abs(x.length-L)<=2),wrong=pick(cand.length?cand:DWORDS);gwrite(G.id,{st:{cm:{[newId()]:{r:st.r,by:b,t:wrong,at:now}}}});}
  if(p.ok&&now>=p.at&&now-st.t0<DT){const sec=(now-st.t0)/1000;const pts=Math.max(20,Math.round(120-sec*1.2));gwrite(G.id,{st:{g:{[st.r]:{[b]:now}},pts:{[b]:{[st.r]:pts}}}});}}};

// ---- Imposter ----
const ICL={pizza:'cheese slice oven italian pepperoni crust',sushi:'rice fish japan seaweed chopsticks raw',pancakes:'syrup breakfast flip stack butter fluffy',tacos:'shell mexico salsa crunchy beef tuesday',spaghetti:'noodles meatballs sauce italian fork long',burger:'bun patty cheese fries grill ketchup',curry:'spicy rice india sauce naan yellow','ice cream':'cone cold scoop vanilla summer melt',popcorn:'movie butter pop corn salty kernel',salad:'lettuce green healthy bowl dressing tomato',
 penguin:'ice waddle tuxedo antarctica swim bird',giraffe:'neck tall spots africa leaves long',dolphin:'ocean smart flipper swim splash clicks',kangaroo:'jump pouch australia hop baby tail',owl:'night hoot wise feathers eyes tree',tiger:'stripes orange jungle roar cat claws',octopus:'tentacles ink eight ocean arms squishy',panda:'bamboo china black white bear cuddly',camel:'hump desert sand water ride tall',squirrel:'nuts tail tree acorn park fluffy',
 beach:'sand waves sun towel sea shells',airport:'plane gate luggage passport flight runway',library:'books quiet read shelves borrow study',hospital:'doctor nurse sick bed ambulance medicine',zoo:'animals cages lion visit keeper monkeys',cinema:'movie screen popcorn seats tickets dark',school:'teacher class homework lessons desk bell',desert:'sand hot cactus dry camel dunes',museum:'history art exhibits old statues tour',supermarket:'shopping trolley food aisles checkout groceries',
 football:'goal kick ball pitch striker keeper',cricket:'bat wicket bowler runs innings stumps',tennis:'racket net serve court wimbledon ace',golf:'club hole green putt tee caddie',swimming:'pool water goggles lanes dive stroke',basketball:'hoop dunk court dribble nba basket',boxing:'gloves punch ring knockout round fight',skiing:'snow slope poles mountain winter lift',surfing:'waves board ocean beach ride wetsuit',cycling:'bike pedal helmet wheels race tour',
 doctor:'hospital patients medicine stethoscope sick nurse',pilot:'plane fly cockpit sky captain airport',chef:'kitchen cook food knife restaurant recipe',teacher:'school class lessons homework students board',firefighter:'fire hose truck rescue ladder helmet',farmer:'crops tractor cows field harvest barn',astronaut:'space rocket moon stars nasa helmet','police officer':'crime badge siren arrest patrol uniform',dentist:'teeth drill brush smile checkup chair',artist:'paint brush canvas draw gallery colour',
 fridge:'cold food milk kitchen freezer magnets',sofa:'sit comfy cushions lounge couch relax',toothbrush:'teeth bristles paste bathroom clean morning',pillow:'bed sleep soft head fluffy case',television:'screen remote shows channels watch news',lamp:'light bulb desk switch glow shade',oven:'bake hot kitchen cake roast timer',mirror:'reflection glass face bathroom look wall',bathtub:'bath water bubbles soak bathroom tap','washing machine':'clothes laundry spin soap wet clean'};
const IGEN={Food:'tasty dinner yummy eat hungry snack',Animals:'wild cute fur zoo legs nature',Places:'visit building trip people outside busy',Sports:'team win play match fitness score',Jobs:'work uniform boss busy career skills','At home':'room house everyday family inside useful'};
const impCl=w=>(ICL[w]||'').split(' ').filter(Boolean),igen=c=>(IGEN[c]||'').split(' ');
function impMatch(c,w){c=normW(c);if(!c)return 0;if(impCl(w).some(x=>normW(x)===c)||c.includes(normW(w)))return 3;if(c.length>=4&&impCl(w).some(x=>x.length>=4&&normW(x).slice(0,4)===c.slice(0,4)))return 1;return 0;}
function impGuess(st,self,lv){const said=Object.entries(st.cl||{}).filter(([p])=>p!==self).flatMap(([,v])=>Object.values(v||{}));const cands=ICATS[st.cat];
 if(lv===0||!said.length)return pick(cands);const sc=cands.map(w=>[w,said.reduce((a,c)=>a+impMatch(c,w),0)+Math.random()*(lv===1?1.5:.3)]);sc.sort((a,b)=>b[1]-a[1]);return sc[0][0];}
const impUsed=st=>new Set(Object.values(st.cl||{}).flatMap(v=>Object.values(v||{})).map(normW));
BOT.imp=G=>{const st=G.st,lv=botLv(G);
 if(st.ph==='clue'){const b=st.o[st.i];if(!isBot(b)||!botAfter(G,'ic'+st.rnd+':'+st.i,brnd(1800,3600)))return;const used=impUsed(st);let pool;
  if(b===st.imp){pool=lv===0||(st.rnd===0&&lv===1)?igen(st.cat):impCl(impGuess(st,b,lv));if(lv===2&&st.rnd===0&&!Object.keys(st.cl||{}).length)pool=igen(st.cat);}
  else pool=lv===0&&Math.random()<.35?igen(st.cat):impCl(st.w);
  let c=pick(pool.filter(x=>!used.has(normW(x))&&!normW(x).includes(normW(st.w)))||[]);if(!c)c=pick(igen(st.cat).filter(x=>!used.has(normW(x))))||'hmm';
  let ni=st.i+1,rn=st.rnd,ph='clue';if(ni>=st.o.length){ni=0;rn++;if(rn>=2)ph='vote';}gwrite(G.id,{st:{cl:{[b]:{[st.rnd]:c}},i:ni,rnd:rn,ph}});return;}
 if(st.ph==='vote'){for(const b of st.o){if(!isBot(b)||(st.v||{})[b])continue;if(!botAfter(G,'iv'+b,brnd(1500,5000)))continue;const others=st.o.filter(x=>x!==b);let t;
   if(b===st.imp){const votes=Object.values(st.v||{}).filter(x=>x!==b);t=lv>0&&votes.length?pick(votes):pick(others);}
   else{const noise=[3,1.2,.4][lv];const sus=p=>{const cs=Object.values((st.cl||{})[p]||{});return -cs.reduce((a,c)=>a+impMatch(c,st.w)-(igen(st.cat).some(g=>normW(g)===normW(c))?1:0),0)/Math.max(1,cs.length)+Math.random()*noise;};
    t=others.map(p=>[p,sus(p)]).sort((a,c)=>c[1]-a[1])[0][0];}
   gwrite(G.id,{st:{v:{[b]:t}}});}return;}
 if(st.ph==='guess'&&isBot(st.imp)&&botAfter(G,'ig',brnd(2500,4500))){const w=lv===0?pick(ICATS[st.cat]):Math.random()<[0,.7,.95][lv]?impGuess(st,st.imp,lv):pick(ICATS[st.cat]);const ok=normW(w)===normW(st.w);
  gfinish(G,ok?[st.imp]:st.o.filter(x=>x!==st.imp),ok?'The imposter '+nm1(st.imp)+' was caught but guessed the word ('+st.w+') and won!':'The crew caught '+nm1(st.imp)+' and the word was safe ('+st.w+')',{st:{gs:w}});}};

// ---- Type Race ----
const trSpeed={};
BOT.type=G=>{const st=G.st,now=Date.now(),lv=botLv(G);if(now<st.start)return;const pl=plOf(G);
 for(const b of pl.filter(isBot)){const p=(st.p||{})[b]||{};if(p.done)continue;const k=G.id+b;const wpm=trSpeed[k]||(trSpeed[k]=[brnd(20,32),brnd(36,52),brnd(60,85)][lv]);const ms=now-st.start;const c=Math.min(st.txt.length,Math.floor(ms/60000*wpm*5*brnd(.9,1.1)));
  if(c>=st.txt.length){gwrite(G.id,{st:{p:{[b]:{c,done:ms,wpm:Math.round(st.txt.length/5/(ms/60000))}}}});}else if(c>(p.c||0)&&botAfter(G,'tr'+b+Math.floor(now/400),0))gwrite(G.id,{st:{p:{[b]:{c}}}});}
 if(GV!==G.id){const all=pl.every(p=>((st.p||{})[p]||{}).done);if(all||now-st.start>150000){const fin=pl.filter(p=>((st.p||{})[p]||{}).done).sort((a,b)=>st.p[a].done-st.p[b].done);gfinish(G,fin.slice(0,1),fin.length?'Type Race: '+fin.map(p=>nm1(p)+' '+st.p[p].wpm+' wpm').join(', '):'Nobody finished the Type Race');}}};

// ---- Lava Words ----
const lvPlan={},lvCache={};
BOT.lava=G=>{const st=G.st,t=st.o[st.i],left=st.dl-Date.now(),lv=botLv(G);loadDict();
 if(left<=0){if(isBot(t)||GV!==G.id||left<-1500)GT.lava.boom(G,t);return;}
 if(!isBot(t))return;const k=G.id+':'+st.n;const tot=lvTime(st.n);
 const p=lvPlan[k]||(lvPlan[k]={ok:Math.random()<[.7,.88,.97][lv],at:Date.now()+Math.min(tot-700,[brnd(3500,8500),brnd(2000,5500),brnd(900,2800)][lv])});
 if(!p.ok||Date.now()<p.at||!DICT)return;const pr=st.pr;let L=lvCache[pr];if(!L){L=[];for(const w of DICT)if(w.length>=3&&w.length<=12&&w.includes(pr)&&/^[a-z]+$/.test(w))L.push(w);lvCache[pr]=L;}
 const fr=L.filter(w=>!(st.used||{})[w]);if(!fr.length){p.ok=false;return;}const w=lv===0?fr.sort((a,b)=>a.length-b.length)[Math.floor(Math.random()*Math.min(fr.length,40))]:pick(fr);
 asBot(t,()=>GT.lava.submit(G,w,{value:'',select(){}}));};

// ---- Tag ----
function tagBotsInit(G){const pl=plOf(G);pl.forEach((id,i)=>{if(!isBot(id))return;const a=i/pl.length*Math.PI*2;const o={x:700+Math.cos(a)*420,y:450+Math.sin(a)*300,itMs:0,dir:0,th:0};tagCollide(o);o.rx=o.x;o.ry=o.y;live.peers[id]=o;});}
function tagBots(G,dt){const st=G.st,now=Date.now(),on=now>=st.start&&now<st.start+st.dur,lv=botLv(G);const pl=plOf(G);if(!Object.keys(live.peers).length)tagBotsInit(G);
 const pos=id=>id===ME?live.me:live.peers[id];
 for(const b of pl){if(!isBot(b))continue;const p=live.peers[b];if(!p)continue;
  if(on){const it=st.it===b,sp=it?[230,290,335][lv]:[250,288,312][lv];p.th-=dt;
   if(p.th<=0){p.th=[.28,.16,.08][lv];let tgt=null;if(it){let bd=1e9;for(const o of pl){if(o===b)continue;const q=pos(o);if(!q)continue;const d=Math.hypot(q.x-p.x,q.y-p.y);if(d<bd){bd=d;tgt=q;}}}
    const thr=it?null:pos(st.it);let best=-1e9,bdir=p.dir;
    for(let k=0;k<16;k++){const a=k/16*Math.PI*2,L=sp*.35;const q={x:p.x+Math.cos(a)*L,y:p.y+Math.sin(a)*L};tagCollide(q);const mv=Math.hypot(q.x-p.x,q.y-p.y);let s;
     if(it)s=tgt?-Math.hypot(tgt.x-q.x,tgt.y-q.y):0;else if(thr){const d=Math.hypot(thr.x-q.x,thr.y-q.y);s=d-.3*Math.hypot(q.x-TAG.W/2,q.y-TAG.H/2)*(d<350?1:.2);if(d>600)s=-Math.abs(a-p.dir)*20+Math.random()*30;}else s=Math.random();
     if(mv<L*.45)s-=400;if(s>best){best=s;bdir=a;}}
    p.dir=bdir+(Math.random()-.5)*[.9,.4,.12][lv];}
   p.x+=Math.cos(p.dir)*sp*dt;p.y+=Math.sin(p.dir)*sp*dt;tagCollide(p);if(it)p.itMs+=dt*1000;
   if(it&&now-st.tagAt>2000+[700,300,0][lv]){for(const o of pl){if(o===b)continue;const q=pos(o);if(q&&Math.hypot(q.x-p.x,q.y-p.y)<TAG.R*2.1){gwrite(G.id,{st:{it:o,tagAt:now}});if(o===ME)toast(nm1(b)+" tagged you! You're it");break;}}}}
  if(now>=st.start+st.dur&&(st.itT||{})[b]==null&&!p.sent){p.sent=true;gwrite(G.id,{st:{itT:{[b]:Math.round(p.itMs)}}});}}}
BOT.tag=G=>{const st=G.st;if(GV!==G.id&&Date.now()>st.start+st.dur+3000){const pl=plOf(G),it=st.itT||{};const sc=pl.filter(p=>it[p]!=null).sort((a,b)=>it[a]-it[b]);gfinish(G,sc.slice(0,1),'Tag: '+(sc.length?sc.map(p=>nm1(p)+' '+(it[p]/1000).toFixed(1)+'s as it').join(', '):'nobody finished'));}};

// ---- Chess: a real engine (alpha-beta search) that runs in the background so the page never freezes ----
function CHE(){
 const V=[0,100,320,330,500,900,0];
 const T={1:[0,0,0,0,0,0,0,0,50,50,50,50,50,50,50,50,10,10,20,30,30,20,10,10,5,5,10,25,25,10,5,5,0,0,0,20,20,0,0,0,5,-5,-10,0,0,-10,-5,5,5,10,10,-20,-20,10,10,5,0,0,0,0,0,0,0,0],
 2:[-50,-40,-30,-30,-30,-30,-40,-50,-40,-20,0,0,0,0,-20,-40,-30,0,10,15,15,10,0,-30,-30,5,15,20,20,15,5,-30,-30,0,15,20,20,15,0,-30,-30,5,10,15,15,10,5,-30,-40,-20,0,5,5,0,-20,-40,-50,-40,-30,-30,-30,-30,-40,-50],
 3:[-20,-10,-10,-10,-10,-10,-10,-20,-10,0,0,0,0,0,0,-10,-10,0,5,10,10,5,0,-10,-10,5,5,10,10,5,5,-10,-10,0,10,10,10,10,0,-10,-10,10,10,10,10,10,10,-10,-10,5,0,0,0,0,5,-10,-20,-10,-10,-10,-10,-10,-10,-20],
 4:[0,0,0,0,0,0,0,0,5,10,10,10,10,10,10,5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,0,0,0,5,5,0,0,0],
 5:[-20,-10,-10,-5,-5,-10,-10,-20,-10,0,0,0,0,0,0,-10,-10,0,5,5,5,5,0,-10,-5,0,5,5,5,5,0,-5,0,0,5,5,5,5,0,-5,-10,5,5,5,5,5,0,-10,-10,0,5,0,0,0,0,-10,-20,-10,-10,-5,-5,-10,-10,-20],
 6:[-30,-40,-40,-50,-50,-40,-40,-30,-30,-40,-40,-50,-50,-40,-40,-30,-30,-40,-40,-50,-50,-40,-40,-30,-30,-40,-40,-50,-50,-40,-40,-30,-20,-30,-30,-40,-40,-30,-30,-20,-10,-20,-20,-20,-20,-20,-20,-10,20,20,0,0,0,0,20,20,20,30,10,0,0,10,30,20],
 7:[-50,-40,-30,-20,-20,-30,-40,-50,-30,-20,-10,0,0,-10,-20,-30,-30,-10,20,30,30,20,-10,-30,-30,-10,30,40,40,30,-10,-30,-30,-10,30,40,40,30,-10,-30,-30,-10,20,30,30,20,-10,-30,-30,-30,0,0,0,0,-30,-30,-50,-30,-30,-30,-30,-30,-30,-50]};
 const PC={P:1,N:2,B:3,R:4,Q:5,K:6};const NJ=[[1,2],[2,1],[-1,2],[-2,1],[1,-2],[2,-1],[-1,-2],[-2,-1]],KJ=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
 const NT=[],KT=[];for(let s=0;s<64;s++){const r=s>>3,c=s&7;NT[s]=NJ.map(([a,b])=>[r+a,c+b]).filter(([a,b])=>a>=0&&a<8&&b>=0&&b<8).map(([a,b])=>a*8+b);KT[s]=KJ.map(([a,b])=>[r+a,c+b]).filter(([a,b])=>a>=0&&a<8&&b>=0&&b<8).map(([a,b])=>a*8+b);}
 const DB=[[1,1],[1,-1],[-1,1],[-1,-1]],DR=[[1,0],[-1,0],[0,1],[0,-1]];
 let bd=new Int8Array(64),side=1,cas=0,ep=-1,kp=[0,0],nodes=0,stopAt=0,stop=false;const und=[];
 const ki=s=>s>0?0:1;
 function attacked(sq,by){const r=sq>>3,c=sq&7;for(const t of NT[sq])if(bd[t]===2*by)return true;for(const t of KT[sq])if(bd[t]===6*by)return true;
  const pr=r+by;if(pr>=0&&pr<8){if(c>0&&bd[pr*8+c-1]===by)return true;if(c<7&&bd[pr*8+c+1]===by)return true;}
  for(const [dr,dc] of DB){let rr=r+dr,cc=c+dc;while(rr>=0&&rr<8&&cc>=0&&cc<8){const p=bd[rr*8+cc];if(p){if(p===3*by||p===5*by)return true;break;}rr+=dr;cc+=dc;}}
  for(const [dr,dc] of DR){let rr=r+dr,cc=c+dc;while(rr>=0&&rr<8&&cc>=0&&cc<8){const p=bd[rr*8+cc];if(p){if(p===4*by||p===5*by)return true;break;}rr+=dr;cc+=dc;}}return false;}
 const inChk=sd=>attacked(kp[ki(sd)],-sd);
 function gen(caps){const out=[],sd=side;const add=(f,t,fl)=>out.push(f|t<<6|fl<<12);
  for(let f=0;f<64;f++){const p=bd[f]*sd;if(p<=0)continue;const r=f>>3,c=f&7;
   if(p===1){const d=sd===1?-8:8,r1=r+(sd===1?-1:1),last=sd===1?0:7,start=sd===1?6:1;const t=f+d;
    if(r1>=0&&r1<8){if(!bd[t]&&(!caps||r1===last)){add(f,t,r1===last?1:0);if(!caps&&r===start&&!bd[t+d])add(f,t+d,5);}
     for(const dc of [-1,1]){const cc=c+dc;if(cc<0||cc>7)continue;const x=r1*8+cc;if(bd[x]*sd<0)add(f,x,r1===last?1:0);else if(x===ep)add(f,x,2);}}}
   else if(p===2||p===6){for(const t of (p===2?NT:KT)[f]){const q=bd[t]*sd;if(q>0)continue;if(caps&&!q)continue;add(f,t,0);}
    if(p===6&&!caps){const home=sd===1?60:4;if(f===home){const kb=sd===1?1:4,qb=sd===1?2:8;
     if(cas&kb&&!bd[f+1]&&!bd[f+2]&&bd[f+3]===4*sd&&!attacked(f,-sd)&&!attacked(f+1,-sd))add(f,f+2,3);
     if(cas&qb&&!bd[f-1]&&!bd[f-2]&&!bd[f-3]&&bd[f-4]===4*sd&&!attacked(f,-sd)&&!attacked(f-1,-sd))add(f,f-2,4);}}}
   else{const D=p===3?DB:p===4?DR:[...DB,...DR];for(const [dr,dc] of D){let rr=r+dr,cc=c+dc;while(rr>=0&&rr<8&&cc>=0&&cc<8){const t=rr*8+cc,q=bd[t]*sd;if(q>0)break;if(!caps||q<0)add(f,t,0);if(q)break;rr+=dr;cc+=dc;}}}}
  return out;}
 function make(m){const f=m&63,t=m>>6&63,fl=m>>12;const p=bd[f];let cap=bd[t],cs=t;
  if(fl===2){cs=t+(p>0?8:-8);cap=bd[cs];bd[cs]=0;}und.push([m,cap,cs,cas,ep]);bd[t]=fl===1?5*Math.sign(p):p;bd[f]=0;
  if(fl===3){bd[f+1]=bd[f+3];bd[f+3]=0;}else if(fl===4){bd[f-1]=bd[f-4];bd[f-4]=0;}
  if(p===6){cas&=~3;kp[0]=t;}else if(p===-6){cas&=~12;kp[1]=t;}
  if(f===63||t===63)cas&=~1;if(f===56||t===56)cas&=~2;if(f===7||t===7)cas&=~4;if(f===0||t===0)cas&=~8;
  ep=fl===5?(f+t)>>1:-1;side=-side;}
 function unmake(){const [m,cap,cs,c0,e0]=und.pop();const f=m&63,t=m>>6&63,fl=m>>12;side=-side;let p=bd[t];if(fl===1)p=side;bd[f]=p;bd[t]=0;bd[cs]=cap;
  if(fl===3){bd[f+3]=bd[f+1];bd[f+1]=0;}else if(fl===4){bd[f-4]=bd[f-1];bd[f-1]=0;}if(p===6)kp[0]=f;else if(p===-6)kp[1]=f;cas=c0;ep=e0;}
 function evaluate(){let s=0,mat=[0,0],q=0;for(let i=0;i<64;i++){const p=bd[i];if(!p)continue;const a=Math.abs(p);if(a===5)q++;if(a!==6&&a!==1)mat[p>0?0:1]+=V[a];}
  const eg=q===0||mat[0]+mat[1]<2600;
  for(let i=0;i<64;i++){const p=bd[i];if(!p)continue;const a=Math.abs(p),tb=T[a===6&&eg?7:a];if(p>0)s+=V[a]+tb[i];else s-=V[a]+tb[i^56];}
  // in a won ending, push the lone king to the edge and walk our king over
  const lone=mat[1]===0&&!bd.some(x=>x===-1)?1:mat[0]===0&&!bd.some(x=>x===1)?-1:0;
  if(lone&&Math.abs(s)>300){const L=kp[ki(-lone)],W=kp[ki(lone)];const cd=Math.max(3-(L>>3),(L>>3)-4)+Math.max(3-(L&7),(L&7)-4);const kd=Math.abs((L>>3)-(W>>3))+Math.abs((L&7)-(W&7));s+=lone*(cd*12+(14-kd)*6);}
  return s*side;}
 const MV=m=>{const t=m>>6&63,f=m&63;const v=Math.abs(bd[t]);return (v?V[v]*10-V[Math.abs(bd[f])]:0)+((m>>12)===1?8000:0);};
 const MATE=100000;let killer=[];
 function qs(a,b,ply){nodes++;const sp=evaluate();if(sp>=b)return b;if(sp>a)a=sp;if(ply>30)return a;const ms=gen(true).sort((x,y)=>MV(y)-MV(x));
  for(const m of ms){make(m);if(inChk(-side)){unmake();continue;}const sc=-qs(-b,-a,ply+1);unmake();if(sc>=b)return b;if(sc>a)a=sc;}return a;}
 function search(d,a,b,ply,useQ){if((++nodes&1023)===0&&Date.now()>stopAt)stop=true;if(stop)return 0;
  const chk=inChk(side);if(chk&&ply<14)d++;if(d<=0)return useQ?qs(a,b,ply):evaluate();
  const ms=gen(false),k=killer[ply];ms.sort((x,y)=>(MV(y)+(y===k?500:0))-(MV(x)+(x===k?500:0)));let legal=0,best=-MATE*2;
  for(const m of ms){make(m);if(inChk(-side)){unmake();continue;}legal++;const sc=-search(d-1,-b,-a,ply+1,useQ);unmake();if(stop)return 0;
   if(sc>best)best=sc;if(sc>a)a=sc;if(a>=b){if(!bd[m>>6&63])killer[ply]=m;break;}}
  if(!legal)return chk?-MATE+ply:0;return best;}
 function load(S){bd=new Int8Array(64);for(let i=0;i<64;i++){const ch=S.b[i];if(ch==='.')continue;const v=PC[ch.toUpperCase()];bd[i]=ch===ch.toUpperCase()?v:-v;if(ch==='K')kp[0]=i;if(ch==='k')kp[1]=i;}
  side=S.t==='w'?1:-1;cas=(S.c.includes('K')?1:0)|(S.c.includes('Q')?2:0)|(S.c.includes('k')?4:0)|(S.c.includes('q')?8:0);ep=S.ep==null?-1:S.ep;und.length=0;killer=[];}
 function best(S,o){load(S);nodes=0;stop=false;const t0=Date.now();stopAt=t0+(o.ms||1000);
  const root=gen(false).filter(m=>{make(m);const ok=!inChk(-side);unmake();return ok;});if(!root.length)return null;
  if(o.bl&&Math.random()<o.bl){const m=root[Math.floor(Math.random()*root.length)];return {f:m&63,t:m>>6&63};}
  let scores=root.map(()=>0),done=0;
  for(let d=1;d<=(o.d||3);d++){const sc=[];let a=-MATE*2;const order=root.map((m,i)=>i).sort((x,y)=>scores[y]-scores[x]);
   for(const i of order){make(root[i]);const v=-search(d-1,o.nz?-MATE*2:-MATE*2,o.nz?MATE*2:-a,1,!!o.q);unmake();if(stop)break;sc[i]=v;if(v>a)a=v;}
   if(stop)break;scores=root.map((m,i)=>sc[i]);done=d;if(Date.now()-t0>(o.ms||1000)*.55)break;}
  let bi=0,bv=-1e9;root.forEach((m,i)=>{const g=o.nz?(Math.random()+Math.random()+Math.random()-1.5)*o.nz*1.4:0;const v=scores[i]+(Math.abs(scores[i])>MATE-200?0:g);if(v>bv){bv=v;bi=i;}});
  const m=root[bi];return {f:m&63,t:m>>6&63,depth:done,nodes,sc:done?scores[bi]:null};}
 return {best};}
let chW=null,chWF=false,chEng=null;const chAsk={},chAsk2={};
function chThink(S,o,cb){if(!chW&&!chWF){try{chW=new Worker(URL.createObjectURL(new Blob(['const E=('+CHE.toString()+')();onmessage=e=>postMessage({id:e.data.id,r:E.best(e.data.S,e.data.o)});'],{type:'text/javascript'})));chW.onmessage=e=>{const f=chAsk[e.data.id];delete chAsk[e.data.id];delete chAsk2[e.data.id];if(f)f[0](e.data.r);};chW.onerror=()=>{chWF=true;chW=null;const P=Object.entries(chAsk);for(const [k,[,S,o]] of P){delete chAsk[k];chThink(S,o,chAsk2[k]);}};}catch(e){chWF=true;}}
 if(chW){const id=newId();chAsk[id]=[cb,S,o];chAsk2[id]=cb;chW.postMessage({id,S:{b:S.b,t:S.t,c:S.c,ep:S.ep},o});return;}
 if(!chEng)chEng=CHE();setTimeout(()=>cb(chEng.best(S,{...o,ms:Math.min(o.ms,900)})),30);}
const chBusy={};
BOT.chess=G=>{const S=G.st,pl=plOf(G),bot=S.t==='w'?pl[0]:pl[1];if(!isBot(bot)||chBusy[G.id])return;const cb=CHB.find(x=>x[0]===G.diff)||CHB[5],o=cb[5];
 const key=G.id+S.b+S.t;chBusy[G.id]=key;const t0=Date.now(),minT=brnd(500,1300)+Math.min(1200,(S.mv||[]).length*25);
 chThink(S,o,r=>{const go=()=>{const g=GAMES[G.id];if(!g||g.status!=='playing'||g.st.b+g.st.t!==S.b+S.t){chBusy[G.id]=0;return;}
   const m=r&&CH.legal(g.st).find(x=>x.f===r.f&&x.t===r.t)||pick(CH.legal(g.st));chBusy[G.id]=0;
   if(r&&r.sc!=null&&r.sc>99000-30&&o.d>=4&&!g._mateSaid){g._mateSaid=1;chSay(g,'mate',{n:Math.ceil((100000-r.sc)/2)});}
   if(m)asBot(bot,()=>chCommit(g,m));};
  const wait=minT-(Date.now()-t0);if(wait>0)setTimeout(go,wait);else go();});};

// ---- Chess bots talk: they react to moves, judge yours, give hints and chat back ----
const PNM={P:'pawn',N:'knight',B:'bishop',R:'rook',Q:'queen',K:'king'},PVL={P:1,N:3,B:3,R:5,Q:9,K:0};
const CHHI={pebble:'Hi! I just learned chess today! 🐣',sprout:'Hello! I hope you like pawns, because I LOVE pawns! 🌱',buttons:'Woof! Let’s play! I’m gonna chase your pieces! 🐶',ziggy:'Heh. Let’s see if you spot my traps… 🦊',
 shelly:'Hello there. Let’s take this nice and slow. 🐢',maya:'Ready for some fireworks? I love an attack! 🎨',archer:'I’ve got my eye on every fork and pin on this board. 🏹',owlbert:'Ah, a new student. Let us begin with a sound opening. 🦉',
 blaze:'No warm-up. Let’s go fast! 🔥',shadow:'Every mistake you make, I will find. 🥷',titan:'I do not crack. Try to break me. 🗿',vex:'Welcome. I have seen a thousand games. Show me yours. 👑'};
const CHL={
 kid:{capT:['Yum! I took your {p} on {sq}! 😋','I got your {p}! 😄'],capL:['Hey! You took my {p} on {sq}! 😢','Nooo, not my {p}!'],chkT:['Check! Your king has to move! 🙈','Check! Did I do that right?'],chkL:['Eek! My king is in check!','Uh oh, check!'],
  blunder:['Ooh… can I take your {p} on {sq}? 👀','Wait, your {p} on {sq} has no friends protecting it!'],blunderMate:['Hmm… I think I can checkmate you now!'],good:['Wow! {p} to {sq} was really smart!'],castle:['I hid my king in the corner!'],trade:['We swapped pieces! 🔁'],promo:['My pawn turned into a queen! 👑'],
  win:['I won?! Yay! 🎉'],lose:['You beat me! You’re really good! 🏆'],draw:['A draw! That’s like a tie, right?'],mate:['I think I see something good…'],
  hiR:['Hi hi! 👋'],nice:['Thanks! 😊'],ngood:['Hehe, thanks!'],gg:['Good game! 😊'],hint:['Maybe move your {p} to {sq}?'],
  tipHang:['Watch out! Your {p} on {sq} could get taken!'],tipCastle:['My teacher says to hide your king by castling!'],tipDev:['Try getting your horsies and bishops out!'],tipGen:['Look at what my pieces can take before you move!']},
 club:{capT:['I’ll take your {p} on {sq}, thanks.','Your {p} on {sq} is mine now.'],capL:['Good spot, you win my {p} on {sq}.','Ouch, I missed that. There goes my {p}.'],chkT:['Check.','Check! Where will your king go?'],chkL:['Check, hmm. I need to be careful.'],
  blunder:['Careful, your {p} on {sq} isn’t protected.','Are you sure? That leaves your {p} on {sq} hanging.'],blunderMate:['That move lets me checkmate you in {n}.'],blunderGen:['Hmm, that move gives me a good chance.'],good:['Nice move! {p} to {sq} was the best move there.','Strong move: {p} to {sq}. I need to think now.'],castle:['Castling. King safety first.'],trade:['Fair trade.','Okay, we swap.'],promo:['Promotion! New queen.'],
  win:['Checkmate! Good game.'],lose:['Well played! You earned that win.'],draw:['A draw. Neither of us could break through.'],mate:['I think I’ve got a checkmate coming…'],
  hiR:['Hi! Good luck.'],nice:['Thanks!'],ngood:['Thanks, but you’re doing well too.'],gg:['Good game!'],hint:['If I were you, I’d play {p} to {sq}.'],
  tipHang:['Your {p} on {sq} is under attack right now.'],tipCastle:['Your king is still in the middle. Think about castling.'],tipDev:['You still have pieces on the back row. Get them into the game.'],tipGen:['Before each move, check what I’m threatening.']},
 master:{capT:['Your {p} on {sq} was undefended.','I take the {p} on {sq}.'],capL:['You may have my {p}. I have a plan.','The {p} on {sq} falls. Interesting.'],chkT:['Check.','Check. Your king is exposed.'],chkL:['A check. It changes nothing.'],
  blunder:['A mistake. Your {p} on {sq} is now lost.','That move drops your {p} on {sq}.'],blunderMate:['That was the decisive error. Mate in {n}.'],blunderGen:['Inaccurate. Your position just got worse.'],good:['Precise. {p} to {sq} was the best move.','Excellent: {p} to {sq}. I am impressed.'],castle:['King safety first.'],trade:['An even exchange.'],promo:['A new queen. The end is near.'],
  win:['Checkmate. Study this game.'],lose:['Remarkable. You have beaten me.'],draw:['A draw. Respectable.'],mate:['I see a forced checkmate in {n}.'],
  hiR:['Greetings.'],nice:['Thank you.'],ngood:['It was adequate.'],gg:['A fine game.'],hint:['The strongest move is {p} to {sq}.'],
  tipHang:['Your {p} on {sq} is attacked and undefended.'],tipCastle:['Your king is unsafe in the centre. Castle.'],tipDev:['Develop your minor pieces before attacking.'],tipGen:['Calculate my best reply before you move.']}};
const chTier=G=>{const i=CHB.findIndex(x=>x[0]===G.diff);return i<4?'kid':i<8?'club':'master';};
const chBotOf=G=>plOf(G).find(isBot);
const chSqN=i=>'abcdefgh'[i&7]+(8-(i>>3));
function chSay(G,cat,v){if(!G.talk)G.talk=[];let txt;if(cat==='hi')txt=CHHI[G.diff]||'Hello!';else{const L=(CHL[chTier(G)]||{})[cat];if(!L)return;txt=pick(L);}
 txt=txt.replace(/\{(\w+)\}/g,(m,k)=>v&&v[k]!=null?v[k]:'');G.talk.push({b:1,txt,at:Date.now()});G.talk=G.talk.slice(-30);chTalkRender(G);}
const chPcAt=(b,i)=>PNM[b[i].toUpperCase()];
// pieces of one side that can be taken for free (attacked and not defended, or attacked by a cheaper piece)
function chHanging(b,side){const out=[],opp=side==='w'?'b':'w';for(let i=0;i<64;i++){const p=b[i];if(p==='.'||CH.side(p)!==side||p.toUpperCase()==='K')continue;if(!CH.attacked(b,i,opp))continue;
  const def=CH.attacked(b.slice(0,i)+(side==='w'?'p':'P')+b.slice(i+1),i,side);if(!def||PVL[p.toUpperCase()]>=5)out.push(i);}return out.sort((x,y)=>PVL[b[y].toUpperCase()]-PVL[b[x].toUpperCase()]);}
const JG={d:3,ms:700,nz:0,bl:0,q:1};
function chAfter(G,S,m,N,nl){const mover=ME,bot=chBotOf(G),byBot=mover===bot,tier=chTier(G),judge=CHB.findIndex(x=>x[0]===G.diff)>=3;
 const cap=S.b[m.t]!=='.'?S.b[m.t]:m.ep?'p':null,cp=cap&&cap.toUpperCase(),chk=CH.inCheck(N),sq=chSqN(m.t);
 if(!nl.length){setTimeout(()=>chSay(G,chk?(byBot?'win':'lose'):'draw'),500);return;}
 if(!N.b.replace(/[.Kk]/g,'')){setTimeout(()=>chSay(G,'draw'),500);return;}
 const say=(c,v)=>setTimeout(()=>chSay(G,c,v),350);const recap=!!(cp&&G._pc&&S.last&&S.last[1]===m.t);G._pc=!!cp;
 if(recap&&!chk){if(Math.random()<.4)say('trade');if(!byBot)G._h1=null;if(byBot&&judge)chThink(N,JG,r=>{if(r&&r.sc!=null)G._h1={k:N.b+N.t,sc:r.sc,f:r.f,t:r.t};});return;}
 if(byBot){if(judge)chThink(N,JG,r=>{if(r&&r.sc!=null)G._h1={k:N.b+N.t,sc:r.sc,f:r.f,t:r.t};});
  if(chk)return say('chkT');if(cp&&PVL[cp]>=3&&Math.random()<.7)return say('capT',{p:PNM[cp],sq});if(m.cs)return say('castle');if(m.pr)return say('promo');return;}
 // you moved: was it a mistake or the best move?
 const h1=G._h1,prevK=S.b+S.t;G._h1=null;
 if(judge&&h1&&h1.k===prevK)chThink(N,JG,r=>{const g=GAMES[G.id];if(!r||r.sc==null||!g||g.status!=='playing')return;const loss=h1.sc+r.sc;
   if(r.sc>99000-30&&h1.sc<90000){chSay(g,'blunderMate',{n:Math.ceil((100000-r.sc)/2)});return;}
   if(loss>=(tier==='kid'?260:170)){const hang=chHanging(N.b,N.t==='w'?'b':'w');const t=N.b[r.t]!=='.'?r.t:hang[0];if(t!=null&&N.b[t]!=='.')chSay(g,'blunder',{p:PNM[N.b[t].toUpperCase()],sq:chSqN(t)});else if(tier!=='kid')chSay(g,'blunderGen');return;}
   if(m.f===h1.f&&m.t===h1.t&&loss<25&&(cp||chk||Math.random()<.35)&&(S.mv||[]).length>6)chSay(g,'good',{p:PNM[N.b[m.t].toUpperCase()],sq});});
 if(cp&&PVL[cp]>=3)return say('capL',{p:PNM[cp],sq});if(chk)return say('chkL');}
function chTip(G){const S=G.st,pl=plOf(G),my=pl[0]===ME?'w':'b';const hang=chHanging(S.b,my);if(hang.length)return ['tipHang',{p:chPcAt(S.b,hang[0]),sq:chSqN(hang[0])}];
 const home=my==='w'?'RNBQKBNR':'rnbqkbnr',row=my==='w'?S.b.slice(56):S.b.slice(0,8),n=(S.mv||[]).length;
 const undev=[1,2,5,6].filter(i=>row[i]===home[i]).length;if(n>=6&&undev>=2)return ['tipDev'];if(n>=14&&row[4]===home[4]&&S.c.includes(my==='w'?'K':'k'))return ['tipCastle'];return ['tipGen'];}
function chTalkRender(G,el){el=el||(GV===G.id?$('#gvBody'):null);const box=el&&el.querySelector('.chtalk');if(!box)return;const bot=chBotOf(G),cb=CHB.find(x=>x[0]===G.diff)||[];
 const msgs=(G.talk||[]).slice(-2);
 box.innerHTML=`<div class="ctLog">${msgs.map((x,i)=>`<div class="ctMsg ${x.b?'bot':'me'} ${i===msgs.length-1?'new':''}">${x.b?`<i>${cb[2]||'🤖'}</i>`:''}<p>${x.b?`<b>${esc(cb[1]||nm1(bot))}</b>`:''}${esc(x.txt)}</p></div>`).join('')||`<div class="ctMsg bot"><i>${cb[2]||'🤖'}</i><p><b>${esc(cb[1]||'')}</b>…</p></div>`}</div>
  ${G.status==='playing'?`<div class="ctChips"><button type="button" data-ct="hiR">👋 Hi</button><button type="button" data-ct="hint">💡 Hint</button><button type="button" data-ct="nice">👏 Nice move</button><button type="button" data-ct="talk">💬 Any tips?</button><button type="button" data-ct="gg">🤝 Good game</button></div>`:''}`;
 const lg=box.querySelector('.ctLog');lg.scrollTop=lg.scrollHeight;
 if(!box._on){box._on=1;box.addEventListener('click',e=>{const b=e.target.closest('[data-ct]');if(!b)return;const g=GAMES[GV];if(!g||!g.local)return;const k=b.dataset.ct;
   const mine={hiR:'Hi! 👋',hint:'Can I have a hint?',nice:'Nice move!',talk:'Any tips for me?',gg:'Good game!'}[k];g.talk.push({b:0,txt:mine,at:Date.now()});chTalkRender(g);
   if(k==='hint'){const S=g.st,pl=plOf(g),my=pl[0]===ME?'w':'b';if(S.t!==my){g.talk.push({b:1,txt:'Wait for your turn, then ask me again!',at:Date.now()});setTimeout(()=>chTalkRender(g),400);return;}
    chThink(S,{d:3,ms:900,nz:0,bl:0,q:1},r=>{if(!r)return;const p=S.b[r.f];chSay(g,'hint',{p:PNM[p.toUpperCase()],sq:chSqN(r.t)});if(GAMES[GV]===g&&g.st.b===S.b){chSel=r.f;GT.chess.update(g,$('#gvBody'));}});return;}
   if(k==='talk'){const [c,v]=chTip(g);setTimeout(()=>chSay(g,c,v),600);return;}
   setTimeout(()=>chSay(g,k),600+Math.random()*600);});}}

// =============== SOLO ARCADE: 2048, Snake, Sky Hop, Minesweeper, Stack ===============
const ARC={gv:'',key:null};
function arcOpen(k,html){GV='solo-'+k;ARC.gv=GV;ARC.key=null;$('#gv').classList.remove('hide');$('#gvName').textContent=GT[k].n;$('#gvPls').innerHTML='';$('#gvQuit').classList.add('hide');gvKey='';setPresence();const el=$('#gvBody');el.innerHTML=`<div class="arc arc-${k}">${html}</div>`;return el.firstElementChild;}
const arcLive=(k,node)=>GV==='solo-'+k&&document.body.contains(node);
function arcBest(k,v,lower){const B=LS.get('arcbest',{});const old=B[k];const isNew=v>0&&(old==null||(lower?v<old:v>old));if(isNew){B[k]=v;LS.set('arcbest',B);}return{best:isNew?v:old,isNew};}
const arcGetBest=k=>LS.get('arcbest',{})[k];
function arcSwipe(el,cb){let sx=null,sy=0;el.addEventListener('pointerdown',e=>{sx=e.clientX;sy=e.clientY;});el.addEventListener('pointerup',e=>{if(sx==null)return;const dx=e.clientX-sx,dy=e.clientY-sy;sx=null;if(Math.max(Math.abs(dx),Math.abs(dy))<22){cb('A');return;}cb(Math.abs(dx)>Math.abs(dy)?(dx>0?'R':'L'):(dy>0?'D':'U'));});}
document.addEventListener('keydown',e=>{if(!ARC.key||GV!==ARC.gv||$('#gv').classList.contains('hide'))return;if(e.target&&/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;const m={ArrowLeft:'L',ArrowRight:'R',ArrowUp:'U',ArrowDown:'D',a:'L',d:'R',w:'U',s:'D',' ':'A',Enter:'A'}[e.key];if(m){e.preventDefault();ARC.key(m);}});
function arcOverlay(wrap,html,onGo){let o=wrap.querySelector('.arcOv');if(!o){o=document.createElement('div');o.className='arcOv';wrap.appendChild(o);}o.innerHTML=html;o.classList.remove('hide');const b=o.querySelector('button');if(b)b.onclick=ev=>{ev.stopPropagation();o.classList.add('hide');onGo();};return o;}
const arcScoreBox=(id,label,v)=>`<div class="arcSc"><small>${label}</small><span id="${id}">${v}</span></div>`;
function arcEnd(k,wrap,score,label,again,lower,fmt){const r=arcBest(k,score,lower);const f=fmt||(x=>x);if(r.isNew&&score>0){confetti(90);ding(true);}
 arcOverlay(wrap,`<div class="arcBig">${r.isNew&&score>0?'🏆 New best!':'Game over'}</div><div class="arcNum">${f(score)}</div><div class="note">${label}${r.best!=null&&!r.isNew?' · Best '+f(r.best):''}</div><button class="btn pri" type="button" style="min-width:180px;min-height:50px;margin-top:10px">Play again</button>`,again);
 const b=$('#arcBest');if(b&&r.best!=null)b.textContent=f(r.best);}

// ---------- 2048 ----------
GT.g2048={n:'2048',d:'Slide the tiles and join matching numbers. Can you reach 2048?',pp:'Solo',solo:1,custom:1,c:'#f59e0b',c2:'#b45309',
 open(){const w=arcOpen('g2048',`<div class="arcTop"><div class="arcTitle">2048</div>${arcScoreBox('g2Sc','Score',0)}${arcScoreBox('arcBest','Best',arcGetBest('g2048')||0)}</div><div class="arcWrap g2wrap"><div class="g2"></div></div><div class="arcBtns"><button class="btn sm" type="button" data-a="undo">↶ Undo</button><button class="btn sm" type="button" data-a="new">New game</button></div><p class="note arcHelp">Swipe, or use the arrow keys.</p>`);
  const S={b:Array(16).fill(0),sc:0,prev:null,won:0};const grid=w.querySelector('.g2'),wrap=w.querySelector('.g2wrap');
  const spawn=()=>{const e=S.b.map((v,i)=>v?-1:i).filter(i=>i>=0);if(!e.length)return -1;const i=e[Math.floor(Math.random()*e.length)];S.b[i]=Math.random()<.9?2:4;return i;};
  const draw=(fresh=[],merged=[])=>{grid.innerHTML=S.b.map((v,i)=>`<div class="g2c">${v?`<div class="g2t v${Math.min(v,4096)} ${fresh.includes(i)?'nw':merged.includes(i)?'mg':''}" style="font-size:${v>=1024?22:v>=128?28:34}px">${v}</div>`:''}</div>`).join('');$('#g2Sc').textContent=S.sc;};
  const lines=d=>{const L=[];for(let a=0;a<4;a++){const l=[];for(let b=0;b<4;b++)l.push(d==='L'?a*4+b:d==='R'?a*4+3-b:d==='U'?b*4+a:(3-b)*4+a);L.push(l);}return L;};
  const canMove=()=>S.b.some((v,i)=>!v||(i%4<3&&S.b[i+1]===v)||(i<12&&S.b[i+4]===v));
  const move=d=>{if(!'LRUD'.includes(d))return;const before=S.b.slice(),sc0=S.sc,merged=[];let moved=false;
   for(const l of lines(d)){const vals=l.map(i=>S.b[i]).filter(Boolean),out=[];for(let j=0;j<vals.length;j++){if(vals[j]===vals[j+1]){out.push(vals[j]*2);S.sc+=vals[j]*2;merged.push(l[out.length-1]);j++;}else out.push(vals[j]);}
    while(out.length<4)out.push(0);l.forEach((i,j)=>{if(S.b[i]!==out[j])moved=true;S.b[i]=out[j];});}
   if(!moved)return;S.prev={b:before,sc:sc0};const f=spawn();draw([f],merged);
   if(!S.won&&S.b.includes(2048)){S.won=1;confetti(150);toast('🎉 You made 2048!','Keep going for a bigger score');}
   if(!canMove())setTimeout(()=>arcEnd('g2048',wrap,S.sc,'points',reset),350);};
  const reset=()=>{S.b.fill(0);S.sc=0;S.prev=null;S.won=0;const a=spawn(),b=spawn();draw([a,b]);};
  arcSwipe(wrap,move);ARC.key=move;
  w.querySelector('.arcBtns').onclick=e=>{const a=e.target.closest('[data-a]');if(!a)return;if(a.dataset.a==='new')reset();else if(S.prev){S.b=S.prev.b;S.sc=S.prev.sc;S.prev=null;draw();}};
  reset();}};

// ---------- SNAKE ----------
GT.snake={n:'Snake',d:'Eat the apples and grow longer. Don’t bite your own tail!',pp:'Solo',solo:1,custom:1,c:'#16a34a',c2:'#14532d',
 open(){const w=arcOpen('snake',`<div class="arcTop"><div class="arcTitle">Snake</div>${arcScoreBox('snSc','Score',0)}${arcScoreBox('arcBest','Best',arcGetBest('snake')||0)}</div><div class="arcWrap"><canvas class="arcCv"></canvas></div><div class="arcPad"><button type="button" data-d="U">▲</button><button type="button" data-d="L">◀</button><button type="button" data-d="D">▼</button><button type="button" data-d="R">▶</button></div><p class="note arcHelp">Swipe, use the arrows, or tap the buttons.</p>`);
  const N=17,cv=w.querySelector('canvas'),wrap=w.querySelector('.arcWrap');let S;
  const free=()=>{for(;;){const p={x:Math.floor(Math.random()*N),y:Math.floor(Math.random()*N)};if(!S.s.some(q=>q.x===p.x&&q.y===p.y))return p;}};
  const reset=()=>{S={s:[{x:5,y:8},{x:4,y:8},{x:3,y:8}],d:{x:1,y:0},q:[],sc:0,run:0,dead:0,acc:0,last:0,gold:null,parts:[]};S.a=free();draw();
   arcOverlay(wrap,`<div class="arcBig">🐍 Snake</div><div class="note">Golden apples are worth 5, but they vanish fast!</div><button class="btn pri" type="button" style="min-width:180px;min-height:50px;margin-top:10px">Start</button>`,()=>{S.run=1;S.last=performance.now();requestAnimationFrame(loop);});};
  const turn=k=>{const v={L:{x:-1,y:0},R:{x:1,y:0},U:{x:0,y:-1},D:{x:0,y:1}}[k];if(!v||!S.run)return;const last=S.q.length?S.q[S.q.length-1]:S.d;if(v.x===-last.x&&v.y===-last.y||v.x===last.x&&v.y===last.y)return;if(S.q.length<2)S.q.push(v);};
  const step=()=>{if(S.q.length)S.d=S.q.shift();const h={x:S.s[0].x+S.d.x,y:S.s[0].y+S.d.y};
   if(h.x<0||h.y<0||h.x>=N||h.y>=N||S.s.slice(0,-1).some(q=>q.x===h.x&&q.y===h.y)){S.dead=1;S.run=0;draw();if(navigator.vibrate)navigator.vibrate(120);setTimeout(()=>arcEnd('snake',wrap,S.sc,'apples eaten',reset),500);return;}
   S.s.unshift(h);let grow=0;
   if(h.x===S.a.x&&h.y===S.a.y){S.sc++;grow=1;burst(h,'#ef4444');S.a=free();ding(false);if(!S.gold&&Math.random()<.18)S.gold={...free(),t:40};}
   if(S.gold&&h.x===S.gold.x&&h.y===S.gold.y){S.sc+=5;grow=3;burst(h,'#facc15');S.gold=null;ding(true);}
   if(S.gold&&--S.gold.t<=0)S.gold=null;S.grow=(S.grow||0)+grow;if(S.grow>0)S.grow--;else S.s.pop();$('#snSc').textContent=S.sc;};
  const burst=(p,c)=>{for(let i=0;i<14;i++){const a=Math.random()*6.28,v=2+Math.random()*4;S.parts.push({x:p.x+.5,y:p.y+.5,vx:Math.cos(a)*v,vy:Math.sin(a)*v,l:1,c});}};
  const loop=t=>{if(!arcLive('snake',cv)||!S.run)return;const dt=Math.min(100,t-S.last);S.last=t;S.acc+=dt;const sp=Math.max(65,135-S.sc*2.2);while(S.acc>=sp&&S.run){S.acc-=sp;step();}
   for(const p of S.parts){p.x+=p.vx*dt/1000;p.y+=p.vy*dt/1000;p.l-=dt/600;}S.parts=S.parts.filter(p=>p.l>0);if(S.run)draw();requestAnimationFrame(loop);};
  const draw=()=>{const d=fitCanvas(cv),c=cv.getContext('2d'),W=cv.width,s=W/N;
   for(let y=0;y<N;y++)for(let x=0;x<N;x++){c.fillStyle=(x+y)%2?'#1f5f2c':'#236b32';c.fillRect(x*s,y*s,s+1,s+1);}
   const fruit=(p,col,hi)=>{const cx=(p.x+.5)*s,cy=(p.y+.5)*s,r=s*.38*(1+.06*Math.sin(performance.now()/150));c.fillStyle='#0003';c.beginPath();c.ellipse(cx,cy+r*.9,r*.8,r*.25,0,0,7);c.fill();c.fillStyle=col;c.beginPath();c.arc(cx,cy,r,0,7);c.fill();c.fillStyle=hi;c.beginPath();c.arc(cx-r*.35,cy-r*.35,r*.28,0,7);c.fill();c.strokeStyle='#5b3a1a';c.lineWidth=2*d;c.beginPath();c.moveTo(cx,cy-r);c.lineTo(cx+r*.2,cy-r*1.35);c.stroke();c.fillStyle='#4ade80';c.beginPath();c.ellipse(cx+r*.45,cy-r*1.15,r*.32,r*.15,-.5,0,7);c.fill();};
   fruit(S.a,'#ef4444','#fca5a5');if(S.gold){c.globalAlpha=S.gold.t<10&&S.gold.t%2?0.4:1;fruit(S.gold,'#facc15','#fef9c3');c.globalAlpha=1;}
   const n=S.s.length;S.s.slice().reverse().forEach((q,ri)=>{const i=n-1-ri,f=1-i/Math.max(n,8)*.5;c.fillStyle=S.dead?`hsl(0,60%,${45*f+10}%)`:`hsl(${200-i*3},85%,${55*f+5}%)`;const pad=s*(.08+.1*(i/n));c.beginPath();c.roundRect(q.x*s+pad,q.y*s+pad,s-2*pad,s-2*pad,s*.3);c.fill();});
   const h=S.s[0],hx=(h.x+.5)*s,hy=(h.y+.5)*s,ex=S.d.y?s*.2:0,ey=S.d.x?s*.2:0,fx=S.d.x*s*.15,fy=S.d.y*s*.15;
   for(const sg of[-1,1]){c.fillStyle='#fff';c.beginPath();c.arc(hx+ex*sg+fx,hy+ey*sg+fy,s*.14,0,7);c.fill();c.fillStyle='#111';c.beginPath();c.arc(hx+ex*sg+fx*1.4,hy+ey*sg+fy*1.4,s*.07,0,7);c.fill();}
   for(const p of S.parts){c.globalAlpha=Math.max(0,p.l);c.fillStyle=p.c;c.beginPath();c.arc(p.x*s,p.y*s,s*.1,0,7);c.fill();}c.globalAlpha=1;};
  arcSwipe(cv,k=>k!=='A'&&turn(k));ARC.key=turn;w.querySelector('.arcPad').onclick=e=>{const b=e.target.closest('[data-d]');if(b)turn(b.dataset.d);};
  reset();}};

// ---------- SKY HOP ----------
GT.hop={n:'Sky Hop',d:'Tap to flap through the gaps. One touch and it’s over!',pp:'Solo',solo:1,custom:1,c:'#38bdf8',c2:'#1d4ed8',
 open(){const w=arcOpen('hop',`<div class="arcTop"><div class="arcTitle">Sky Hop</div>${arcScoreBox('arcBest','Best',arcGetBest('hop')||0)}</div><div class="arcWrap"><canvas class="arcCv tall"></canvas></div><p class="note arcHelp">Tap the screen, or press Space, to flap.</p>`);
  const cv=w.querySelector('canvas'),wrap=w.querySelector('.arcWrap'),VW=360,VH=520,GR=470;let S;
  const reset=()=>{S={y:240,vy:0,p:[],t:0,sc:0,run:0,dead:0,spawn:0,last:0,cl:[0,120,260].map((x,i)=>({x,y:60+i*45,s:.6+i*.2}))};draw(0);
   arcOverlay(wrap,`<div class="arcBig">🐤 Sky Hop</div><div class="note">Tap to flap. Fly through the gaps!</div><button class="btn pri" type="button" style="min-width:180px;min-height:50px;margin-top:10px">Start</button>`,()=>{S.run=1;S.last=performance.now();flap();requestAnimationFrame(loop);});};
  const flap=()=>{if(!S.run||S.dead)return;S.vy=-410;};
  const die=()=>{if(S.dead)return;S.dead=1;if(navigator.vibrate)navigator.vibrate(150);ding(false);};
  const loop=t=>{if(!arcLive('hop',cv))return;const dt=Math.min(.04,(t-S.last)/1000);S.last=t;S.t+=dt;const sp=150+Math.min(70,S.sc*2.5);
   S.vy+=1450*dt;S.y+=S.vy*dt;
   if(!S.dead){S.spawn-=dt;if(S.spawn<=0){S.spawn=1.5;const gap=Math.max(118,150-S.sc*1.2),top=70+Math.random()*(GR-gap-140);S.p.push({x:VW+40,top,gap,done:0});}
    for(const p of S.p){p.x-=sp*dt;if(!p.done&&p.x+30<90){p.done=1;S.sc++;ding(true);}
     if(90+15>p.x&&90-15<p.x+60&&(S.y-14<p.top||S.y+14>p.top+p.gap))die();}
    S.p=S.p.filter(p=>p.x>-80);for(const c of S.cl){c.x-=sp*.25*c.s*dt;if(c.x<-120)c.x=VW+40;}
    if(S.y<-20){S.y=-20;S.vy=0;}}
   if(S.y>GR-14){S.y=GR-14;die();draw(sp);setTimeout(()=>arcEnd('hop',wrap,S.sc,'gaps cleared',reset),450);return;}
   draw(sp);requestAnimationFrame(loop);};
  const draw=sp=>{const d=fitCanvas(cv),c=cv.getContext('2d'),k=cv.width/VW;c.setTransform(k,0,0,k,0,0);
   const g=c.createLinearGradient(0,0,0,GR);g.addColorStop(0,'#4cc3ff');g.addColorStop(1,'#bfeaff');c.fillStyle=g;c.fillRect(0,0,VW,VH);
   c.fillStyle='#fff9';for(const cl of S.cl){const x=cl.x,y=cl.y,s=cl.s*30;c.beginPath();c.arc(x,y,s,0,7);c.arc(x+s,y-s*.4,s*1.1,0,7);c.arc(x+s*2,y,s*.9,0,7);c.fill();}
   const off=(S.t*sp*.4)%120;c.fillStyle='#8fd0ee';for(let i=-1;i<5;i++){const x=i*120-off;c.fillRect(x+10,GR-90,30,90);c.fillRect(x+45,GR-130,28,130);c.fillRect(x+78,GR-70,34,70);}
   for(const p of S.p){const pg=c.createLinearGradient(p.x,0,p.x+60,0);pg.addColorStop(0,'#16a34a');pg.addColorStop(.4,'#4ade80');pg.addColorStop(1,'#15803d');c.fillStyle=pg;
    c.fillRect(p.x,0,60,p.top);c.fillRect(p.x,p.top+p.gap,60,GR-p.top-p.gap);c.fillRect(p.x-5,p.top-24,70,24);c.fillRect(p.x-5,p.top+p.gap,70,24);c.strokeStyle='#14532d';c.lineWidth=2;c.strokeRect(p.x-5,p.top-24,70,24);c.strokeRect(p.x-5,p.top+p.gap,70,24);}
   c.fillStyle='#d6b36a';c.fillRect(0,GR,VW,VH-GR);c.fillStyle='#65a30d';c.fillRect(0,GR,VW,14);c.fillStyle='#4d7c0f';const go=(S.t*sp)%24;for(let x=-go;x<VW;x+=24){c.beginPath();c.moveTo(x,GR+14);c.lineTo(x+12,GR+14);c.lineTo(x+6,GR+4);c.fill();}
   c.save();c.translate(90,S.y);c.rotate(Math.max(-.5,Math.min(1.3,S.vy/600)));c.fillStyle='#facc15';c.beginPath();c.ellipse(0,0,17,14,0,0,7);c.fill();c.strokeStyle='#a16207';c.lineWidth=2;c.stroke();
   c.fillStyle='#fde68a';c.beginPath();c.ellipse(-5,Math.sin(S.t*28)*4+3,9,6,-.3,0,7);c.fill();c.stroke();c.fillStyle='#fff';c.beginPath();c.arc(7,-5,5.5,0,7);c.fill();c.fillStyle='#111';c.beginPath();c.arc(8.5,-5,2.6,0,7);c.fill();
   c.fillStyle='#f97316';c.beginPath();c.moveTo(13,0);c.lineTo(24,3);c.lineTo(13,7);c.fill();c.restore();
   if(S.run||S.dead){c.font='900 54px '+getComputedStyle(document.body).getPropertyValue('--hd');c.textAlign='center';c.lineWidth=7;c.strokeStyle='#0008';c.strokeText(S.sc,VW/2,80);c.fillStyle='#fff';c.fillText(S.sc,VW/2,80);}
   c.setTransform(1,0,0,1,0,0);};
  cv.addEventListener('pointerdown',e=>{e.preventDefault();flap();});ARC.key=k=>{if(k==='A'||k==='U')flap();};reset();}};

// ---------- MINESWEEPER ----------
const MS_LV={easy:{w:9,h:9,m:10,n:'Easy'},med:{w:12,h:12,m:24,n:'Medium'},hard:{w:12,h:16,m:40,n:'Hard'}};
GT.mines={n:'Minesweeper',d:'Clear the field without hitting a mine. The numbers are your clues.',pp:'Solo',solo:1,custom:1,c:'#64748b',c2:'#1e293b',
 open(){const lv=LS.get('mslv','easy');const w=arcOpen('mines',`<div class="arcTop"><div class="arcTitle">Mines</div>${arcScoreBox('msLeft','💣 Left',0)}${arcScoreBox('msTime','⏱ Time',0)}</div><div class="arcBtns"><select class="field" id="msLv" style="max-width:140px">${Object.entries(MS_LV).map(([k,v])=>`<option value="${k}" ${k===lv?'selected':''}>${v.n}</option>`).join('')}</select><button class="btn sm" type="button" id="msFlag">🚩 Flag mode: off</button><button class="btn sm" type="button" id="msNew">😀 New</button></div><div class="arcWrap msWrap"><div class="ms"></div></div><p class="note arcHelp">Tap to dig. Long-press, right-click or turn on flag mode to place a flag. Best: <b id="arcBest">–</b></p>`);
  const grid=w.querySelector('.ms'),wrap=w.querySelector('.msWrap');let S,flagMode=false;
  const fmt=s=>s>=60?Math.floor(s/60)+':'+String(s%60).padStart(2,'0'):s+'s';
  const showBest=()=>{const b=arcGetBest('mines-'+S.lv);$('#arcBest').textContent=b!=null?fmt(b):'–';};
  const nb=i=>{const x=i%S.w,y=Math.floor(i/S.w),o=[];for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){if(!dx&&!dy)continue;const X=x+dx,Y=y+dy;if(X>=0&&Y>=0&&X<S.w&&Y<S.h)o.push(Y*S.w+X);}return o;};
  const reset=()=>{const L=MS_LV[$('#msLv').value]||MS_LV.easy;clearInterval(S&&S.tm);S={lv:$('#msLv').value,w:L.w,h:L.h,m:L.m,mine:[],open:[],flag:[],n:[],start:0,over:0,tm:0};const T=L.w*L.h;S.mine=Array(T).fill(0);S.open=Array(T).fill(0);S.flag=Array(T).fill(0);
   grid.style.gridTemplateColumns=`repeat(${L.w},1fr)`;grid.innerHTML=Array.from({length:T},(_,i)=>`<button type="button" class="msc" data-i="${i}"></button>`).join('');$('#msNew').textContent='😀 New';upd();showBest();const o=wrap.querySelector('.arcOv');if(o)o.classList.add('hide');};
  const place=first=>{const safe=new Set([first,...nb(first)]);let k=0;while(k<S.m){const i=Math.floor(Math.random()*S.w*S.h);if(S.mine[i]||safe.has(i))continue;S.mine[i]=1;k++;}S.n=S.mine.map((_,i)=>nb(i).filter(j=>S.mine[j]).length);S.start=Date.now();S.tm=setInterval(()=>{if(!arcLive('mines',grid)){clearInterval(S.tm);return;}upd();},500);};
  const upd=()=>{$('#msLeft').textContent=S.m-S.flag.filter(Boolean).length;$('#msTime').textContent=fmt(S.start?Math.floor(((S.over||Date.now())-S.start)/1000):0);};
  const cell=i=>grid.children[i];
  const paint=i=>{const c=cell(i);if(S.open[i]){c.className='msc op'+(S.mine[i]?' boom':'');c.textContent=S.mine[i]?'💣':S.n[i]||'';c.dataset.n=S.n[i];}else{c.className='msc'+(S.flag[i]?' fl':'');c.textContent=S.flag[i]?'🚩':'';}};
  const dig=i=>{if(S.over||S.flag[i])return;if(!S.start)place(i);if(S.open[i]){const f=nb(i).filter(j=>S.flag[j]).length;if(f===S.n[i])nb(i).forEach(j=>{if(!S.open[j]&&!S.flag[j])dig(j);});return;}
   if(S.mine[i]){S.open[i]=1;paint(i);lose();return;}const st=[i];while(st.length){const j=st.pop();if(S.open[j]||S.flag[j])continue;S.open[j]=1;paint(j);if(!S.n[j])st.push(...nb(j).filter(q=>!S.open[q]));}
   if(S.open.filter(Boolean).length===S.w*S.h-S.m)win();};
  const flag=i=>{if(S.over||S.open[i])return;S.flag[i]^=1;paint(i);upd();if(navigator.vibrate)navigator.vibrate(25);};
  const lose=()=>{S.over=Date.now();clearInterval(S.tm);S.mine.forEach((m,i)=>{if(m&&!S.flag[i]){S.open[i]=1;paint(i);}else if(!m&&S.flag[i])cell(i).classList.add('wrong');});$('#msNew').textContent='😵 New';ding(false);if(navigator.vibrate)navigator.vibrate(200);
   setTimeout(()=>arcOverlay(wrap,`<div class="arcBig">💥 Boom!</div><div class="note">You hit a mine.</div><button class="btn pri" type="button" style="min-width:180px;min-height:50px;margin-top:10px">Try again</button>`,reset),700);};
  const win=()=>{S.over=Date.now();clearInterval(S.tm);upd();S.mine.forEach((m,i)=>{if(m){S.flag[i]=1;paint(i);}});$('#msNew').textContent='😎 New';const secs=Math.max(1,Math.round((S.over-S.start)/1000));
   const r=arcBest('mines-'+S.lv,secs,true);showBest();confetti(r.isNew?150:60);ding(true);arcOverlay(wrap,`<div class="arcBig">${r.isNew?'🏆 New best!':'😎 Cleared!'}</div><div class="arcNum">${fmt(secs)}</div><div class="note">${MS_LV[S.lv].n}${r.isNew?'':' · Best '+fmt(r.best)}</div><button class="btn pri" type="button" style="min-width:180px;min-height:50px;margin-top:10px">Play again</button>`,reset);};
  let lp=0,lpFired=false;
  grid.addEventListener('pointerdown',e=>{const b=e.target.closest('.msc');if(!b)return;lpFired=false;clearTimeout(lp);lp=setTimeout(()=>{lpFired=true;flag(+b.dataset.i);},450);});
  ['pointerup','pointerleave','pointercancel'].forEach(ev=>grid.addEventListener(ev,()=>clearTimeout(lp)));
  grid.addEventListener('click',e=>{const b=e.target.closest('.msc');if(!b||lpFired)return;const i=+b.dataset.i;flagMode&&!S.open[i]?flag(i):dig(i);});
  grid.addEventListener('contextmenu',e=>{e.preventDefault();const b=e.target.closest('.msc');if(b&&!lpFired)flag(+b.dataset.i);});
  $('#msFlag').onclick=()=>{flagMode=!flagMode;$('#msFlag').textContent='🚩 Flag mode: '+(flagMode?'on':'off');$('#msFlag').classList.toggle('pri',flagMode);};
  $('#msNew').onclick=reset;$('#msLv').onchange=()=>{LS.set('mslv',$('#msLv').value);reset();};reset();}};

// ---------- STACK ----------
GT.stack={n:'Stack',d:'Tap to drop each sliding block. Miss the edge and it gets smaller. How high can you go?',pp:'Solo',solo:1,custom:1,c:'#ec4899',c2:'#7c3aed',
 open(){const w=arcOpen('stack',`<div class="arcTop"><div class="arcTitle">Stack</div>${arcScoreBox('arcBest','Best',arcGetBest('stack')||0)}</div><div class="arcWrap"><canvas class="arcCv tall"></canvas></div><p class="note arcHelp">Tap, or press Space, to drop. Land perfectly 3 times in a row to grow!</p>`);
  const cv=w.querySelector('canvas'),wrap=w.querySelector('.arcWrap'),VW=360,VH=520,BH=26;let S;
  const reset=()=>{S={b:[{x:90,w:180}],cur:null,dir:1,cam:0,fall:[],run:0,dead:0,combo:0,last:0,flash:0,hue:Math.random()*360};next();draw();
   arcOverlay(wrap,`<div class="arcBig">🧱 Stack</div><div class="note">Drop each block right on top of the last one.</div><button class="btn pri" type="button" style="min-width:180px;min-height:50px;margin-top:10px">Start</button>`,()=>{S.run=1;S.last=performance.now();requestAnimationFrame(loop);});};
  const next=()=>{const top=S.b[S.b.length-1];S.dir=S.b.length%2?1:-1;S.cur={x:S.dir>0?-top.w:VW,w:top.w};};
  const col=i=>`hsl(${(S.hue+i*9)%360},75%,60%)`;
  const drop=()=>{if(!S.run||S.dead)return;const top=S.b[S.b.length-1],c=S.cur,lo=Math.max(top.x,c.x),hi=Math.min(top.x+top.w,c.x+c.w),ov=hi-lo;
   if(ov<=0){S.fall.push({x:c.x,w:c.w,y:S.b.length,vy:0,i:S.b.length});S.dead=1;ding(false);if(navigator.vibrate)navigator.vibrate(150);setTimeout(()=>arcEnd('stack',wrap,S.b.length-1,'blocks stacked',reset),900);return;}
   if(Math.abs(c.x-top.x)<5){S.b.push({x:top.x,w:top.w});S.combo++;S.flash=1;ding(true);if(S.combo>=3){const g=Math.min(12,VW*.6-top.w);if(g>0){S.b[S.b.length-1].w+=g;S.b[S.b.length-1].x-=g/2;}}}
   else{S.combo=0;S.b.push({x:lo,w:ov});const cutX=c.x<lo?c.x:hi,cutW=c.w-ov;S.fall.push({x:cutX,w:cutW,y:S.b.length-1,vy:0,i:S.b.length-1});ding(false);}
   next();};
  const loop=t=>{if(!arcLive('stack',cv))return;const dt=Math.min(.04,(t-S.last)/1000);S.last=t;
   if(!S.dead){const sp=140+Math.min(220,S.b.length*7);S.cur.x+=S.dir*sp*dt;if(S.cur.x>VW-S.cur.w*.2&&S.dir>0)S.dir=-1;if(S.cur.x<-S.cur.w*.8&&S.dir<0)S.dir=1;}
   for(const f of S.fall){f.vy+=900*dt;f.y-=f.vy*dt/BH;}S.fall=S.fall.filter(f=>f.y>S.cam-30);
   const want=Math.max(0,S.b.length-12);S.cam+=(want-S.cam)*Math.min(1,dt*5);S.flash=Math.max(0,S.flash-dt*3);draw();requestAnimationFrame(loop);};
  const draw=()=>{fitCanvas(cv);const c=cv.getContext('2d'),k=cv.width/VW;c.setTransform(k,0,0,k,0,0);
   const g=c.createLinearGradient(0,0,0,VH);g.addColorStop(0,`hsl(${(S.hue+S.b.length*9+180)%360},45%,22%)`);g.addColorStop(1,`hsl(${(S.hue+S.b.length*9+200)%360},55%,12%)`);c.fillStyle=g;c.fillRect(0,0,VW,VH);
   const Y=i=>VH-60-(i-S.cam)*BH;
   const blk=(x,w,i,a=1)=>{const y=Y(i);c.globalAlpha=a;c.fillStyle=col(i);c.fillRect(x,y-BH,w,BH);c.fillStyle='#fff3';c.fillRect(x,y-BH,w,5);c.fillStyle='#0002';c.fillRect(x,y-4,w,4);c.globalAlpha=1;};
   S.b.forEach((b,i)=>{if(Y(i)<VH+BH)blk(b.x,b.w,i);});
   if(S.flash){const t=S.b[S.b.length-1];c.strokeStyle=`rgba(255,255,255,${S.flash})`;c.lineWidth=3;c.strokeRect(t.x-4*S.flash,Y(S.b.length-1)-BH-4*S.flash,t.w+8*S.flash,BH+8*S.flash);}
   if(!S.dead&&S.cur)blk(S.cur.x,S.cur.w,S.b.length);
   for(const f of S.fall)blk(f.x,f.w,f.y,.85);
   c.font='900 54px '+getComputedStyle(document.body).getPropertyValue('--hd');c.textAlign='center';c.fillStyle='#fff';c.fillText(S.b.length-1,VW/2,80);
   if(S.combo>=2&&!S.dead){c.font='800 18px sans-serif';c.fillStyle='#fde047';c.fillText('Perfect ×'+S.combo,VW/2,108);}
   c.setTransform(1,0,0,1,0,0);};
  cv.addEventListener('pointerdown',e=>{e.preventDefault();drop();});ARC.key=k=>{if(k==='A')drop();};reset();}};


PK.renderLB=renderLB;PK.loStop=loStop;

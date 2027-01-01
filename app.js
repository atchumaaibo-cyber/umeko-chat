const $=s=>document.querySelector(s),log=$('#log'),ch=$('#ch');
const S=JSON.parse(localStorage.getItem('umeko')||'{}');S.step=S.step||0;S.hidden=S.hidden||{};S.lines=S.lines||[];if(S.step===5&&S.adminShown&&localStorage.getItem('umeko_admin')){S.step=6;S.at=S.lines.length}else if(S.step===5&&S.adminShown){window._iyRes=1;S.at=S.lines.length}S.lines=S.lines.slice(0,S.at||0);
// プレイの記録（改善用。スマホの中だけに残り、最後に「記録を送る」で渡す）
const LG=(()=>{try{return JSON.parse(localStorage.getItem('umeko_log')||'[]')}catch(e){return[]}})();function lg(k,v){try{if(/はじめから/.test(k)){localStorage.setItem('umeko_pid',Date.now().toString(36)+Math.random().toString(36).slice(2,8));localStorage.setItem('umeko_log_sent',String(LG.length))}LG.push([Date.now(),S.step,k,String(v==null?'':v).replace(/<[^>]+>/g,'').slice(0,120)]);if(LG.length>4000){const cut=LG.length-4000;LG.splice(0,cut);localStorage.setItem('umeko_log_sent',String(Math.max(0,(+localStorage.getItem('umeko_log_sent')||0)-cut)))}localStorage.setItem('umeko_log',JSON.stringify(LG));logSoon()}catch(e){}}
// サーバーへ送る（PC01。届かなくてもスマホの中には残り、次の機会にまとめて送る）
let _lgT=null,_lgBusy=false;function logSoon(){if(!window.LOG_URL||_lgT)return;_lgT=setTimeout(()=>{_lgT=null;logFlush()},4000)}
function logBody(){let pid=localStorage.getItem('umeko_pid');if(!pid){pid=Date.now().toString(36)+Math.random().toString(36).slice(2,8);localStorage.setItem('umeko_pid',pid)}const sent=+localStorage.getItem('umeko_log_sent')||0;if(sent>=LG.length)return null;const ev=LG.slice(sent,sent+300);return {n:sent+ev.length,body:JSON.stringify({pid,mode:S.mode==='hard'?'むずかしい':'かんたん',debug:!!localStorage.getItem('umeko_dbg'),ua:navigator.userAgent,ev})}}
async function logFlush(){if(_lgBusy||!window.LOG_URL)return;const b=logBody();if(!b)return;_lgBusy=true;try{const r=await fetch(LOG_URL,{method:'POST',headers:{'Content-Type':'text/plain'},body:b.body,keepalive:true});if(r.ok){localStorage.setItem('umeko_log_sent',String(b.n));if(b.n<LG.length)setTimeout(logFlush,500)}}catch(e){}_lgBusy=false}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&window.LOG_URL){const b=logBody();if(b&&navigator.sendBeacon&&navigator.sendBeacon(LOG_URL,new Blob([b.body],{type:'text/plain'})))localStorage.setItem('umeko_log_sent',String(b.n))}});
setTimeout(logFlush,3000);
let FAST=0,PH=0,_ls=S.step;const save=()=>{if(S.step!==_ls){_ls=S.step;PH++;lg('場面',S.step)}localStorage.setItem('umeko',JSON.stringify(S))};
// 場面が変わったら出さないヒント（場面＝PH。ステップが進むか、phase() で上がる）
const HQ=[];{const _ct=window.clearTimeout.bind(window);window.clearTimeout=x=>{if(x&&x.fn){x.used=1}else _ct(x)}}function later(ms,fn){const p=PH;if(S.mode==='hard'){const e={p,ms,fn};HQ.push(e);return e}return setTimeout(()=>{if(PH===p){lg('自動ヒント',Math.round(ms/1000)+'秒後');fn()}},ms)}
function hintNow(){lg('💡ボタン','');const c=HQ.filter(e=>e.p===PH&&!e.used).sort((a,b)=>a.ms-b.ms);for(const e of c){e.used=1;const n0=sayN,a0=!!S.adminShown,cb=$('#camBtn').style.color;e.fn();if(sayN!==n0||a0!==!!S.adminShown||cb!==$('#camBtn').style.color)return}say(['うーん……今は、特にヒントは思いつかないです。','気づいたこと、何でも送ってみてください！'])}function phase(){PH++}
// シャッター音＋白いフラッシュ（名刺を撮る）
function shutter(){return new Promise(res=>{try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume();
 const click=(t0,len,f)=>{const n=Math.floor(AC.sampleRate*len),b=AC.createBuffer(1,n,AC.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/n,3);const s=AC.createBufferSource();s.buffer=b;const bp=AC.createBiquadFilter();bp.type='bandpass';bp.frequency.value=f;bp.Q.value=.8;const g=AC.createGain();g.gain.value=.9;s.connect(bp);bp.connect(g);g.connect(AC.destination);s.start(AC.currentTime+t0)};
 click(0,.05,2500);click(.09,.07,1800)}catch(e){}
 try{navigator.vibrate&&navigator.vibrate(40)}catch(e){}
 const f=document.createElement('div');f.style.cssText='position:fixed;inset:0;background:#fff;z-index:9999;opacity:.95;pointer-events:none';document.body.appendChild(f);
 setTimeout(()=>{f.style.transition='opacity .6s';f.style.opacity='0'},120);
 setTimeout(()=>{f.remove();res()},900)})}
let AC;function pon(kind){try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();const o=AC.createOscillator(),g=AC.createGain();o.connect(g);g.connect(AC.destination);
 o.frequency.value=kind==='x'?180:880;o.type=kind==='x'?'sawtooth':'sine';g.gain.setValueAtTime(.25,AC.currentTime);g.gain.exponentialRampToValueAtTime(.001,AC.currentTime+(kind==='x'?.6:.25));o.start();o.stop(AC.currentTime+.6)}catch(e){}
 if(navigator.vibrate)navigator.vibrate(kind==='x'?[80,60,80,60,200]:60)}
function add(who,html,{img,video,store=true,cls}={}){window._lastProg=Date.now();if(TH.on&&store&&!video)thLine(who,img?'（写真）':html);const d=document.createElement('div');
 d.className='m '+(who==='me'?'me':who==='1019'?'x':'');
 const AV={'梅子':'<img src="img/icon.jpg" alt="">','松太郎':'<span>松</span>','1019':'<span>?</span>','ユウマ':'<span style="background:#f2a541;color:#fff;width:100%;height:100%;display:flex;align-items:center;justify-content:center;border-radius:50%">ユ</span>'};
 let inner=img?`<img src="${img}" data-full="${img.replace('.jpg','_l.jpg')}" alt="">`:video?`<video src="${video}" controls playsinline style="max-width:250px;border-radius:10px"></video>`:html;
 d.innerHTML=who==='me'?`<div class="b">${inner}</div>`:`<div class="mav">${AV[who]||''}</div><div class="mc"><span class="who">${who}</span><div class="b">${inner}</div></div>`;
 if(cls)d.classList.add(cls);log.appendChild(d);log.scrollTop=1e9;if(store){if(who!=='me')lg(who,img?'（写真）':video?'（動画）':html);S.lines.push([who,html,img||'',video||'']);save()}
 const im=d.querySelector('.b img:not(.stp)');if(im)im.onclick=()=>openZoom(im);
 if(who!=='me'&&store)pon(who==='1019'?'x':'');
 if(who==='1019'&&store&&!TH.on){const b=d.querySelector('.b');if(b)spark(b)}}
function spark(el){const r=el.getBoundingClientRect(),cv=document.createElement('canvas'),W=r.width+80,H=r.height+80;cv.width=W;cv.height=H;cv.className='spk';cv.style.cssText=`position:fixed;left:${r.left-40}px;top:${r.top-40}px;width:${W}px;height:${H}px;pointer-events:none;z-index:45`;document.body.appendChild(cv);
 const x=cv.getContext('2d'),cx=W-30,cy=30,ps=[];const hs=[30,45,0,200];for(let i=0;i<50;i++){const a=Math.random()*6.28,v=.8+Math.random()*2.6;ps.push({x:cx,y:cy,vx:Math.cos(a)*v,vy:Math.sin(a)*v,l:50+Math.random()*20,h:hs[i%4]})}
 (function f(){x.clearRect(0,0,W,H);let n=0;for(const p of ps){if(p.l<=0)continue;n++;p.x+=p.vx;p.y+=p.vy;p.vy+=.03;p.l--;x.fillStyle=`hsla(${p.h},95%,62%,${p.l/60})`;x.beginPath();x.arc(p.x,p.y,1.6,0,6.283);x.fill()}if(n)requestAnimationFrame(f);else cv.remove()})()}
const sys=t=>{const d=document.createElement('div');d.className='sys';d.textContent=t;log.appendChild(d);log.scrollTop=1e9};
const waitRs=new Set();const wait=ms=>new Promise(r=>{const f=()=>{waitRs.delete(f);clearTimeout(t);r()};const t=setTimeout(f,ms);waitRs.add(f)});
function typing(who){const AV={'梅子':'<img src="img/icon.jpg" alt="">','松太郎':'<span>松</span>','1019':'<span>?</span>','ユウマ':'<span style="background:#f2a541;color:#fff;width:100%;height:100%;display:flex;align-items:center;justify-content:center;border-radius:50%">ユ</span>'};
 const d=document.createElement('div');d.className='m typing'+(who==='1019'?' x':'');d.innerHTML=`<div class="mav">${AV[who]||''}</div><div class="mc"><span class="who">${who}</span><div class="b"><i></i><i></i><i></i></div></div>`;
 log.appendChild(d);log.scrollTop=1e9;return d}
let lastWho='',sayQ=Promise.resolve(),lastSay=0;let sayN=0;function say(lines){sayN++;const p=sayQ.then(()=>_say(lines)).finally(()=>sayN--);sayQ=p.catch(()=>{});return p}
async function _say(lines){lastSay=Date.now();for(const l of lines){const [who,text,opt]=Array.isArray(l)?l:['梅子',l];
 if(lastWho==='1019'&&who!=='1019')await wait(TH.on||FAST?600:1500);lastWho=who;
 $('#st').textContent='入力中…';const t=who==='1019'?null:typing(who);await wait(FAST?Math.min(1500,450+text.length*22):TH.on?Math.min(1800,500+text.length*30):Math.min(4200,1300+text.length*75));if(t)t.remove();$('#st').textContent='オンライン';add(who,text,opt||{});if(opt&&opt.video)await(TH.on?thPlay(opt.video):playWait([...log.querySelectorAll('video')].pop()))}}
function playWait(v){return new Promise(r=>{if(!v)return r();let ok=false;const f=()=>{if(ok)return;ok=true;waitRs.delete(f);clearTimeout(t);r()};const t=setTimeout(f,150000);waitRs.add(f);v.addEventListener('ended',()=>setTimeout(f,600));v.play().catch(()=>{v.closest('.m')&&v.closest('.m').classList.add('tap')})})}
function readMark(){const m=[...log.querySelectorAll('.m.me')].pop();if(m&&!m.querySelector('.rd')){const r=document.createElement('span');r.className='rd';r.textContent='既読';m.prepend(r)}}
function choices(list){ch.innerHTML='';return new Promise(r=>list.forEach(t=>{const b=document.createElement('button');b.textContent=t;
 b.onclick=()=>{ch.innerHTML='';add('me',t);r(t)};ch.appendChild(b)}))}
// --- 位置情報 ---
const near={},here={};function dist(a,b){const R=6371e3,t=Math.PI/180,dLa=(b.lat-a.lat)*t,dLo=(b.lng-a.lng)*t;
 const x=Math.sin(dLa/2)**2+Math.cos(a.lat*t)*Math.cos(b.lat*t)*Math.sin(dLo/2)**2;return 2*R*Math.asin(Math.sqrt(x))}
let geoFix=0;function startGeo(){if(!navigator.geolocation)return;navigator.geolocation.watchPosition(p=>{geoFix=Date.now();const me={lat:p.coords.latitude,lng:p.coords.longitude};window._lastMe=me;
 for(const k in PLACES){const dd=dist(me,PLACES[k]);if(PLACES[k].pre&&dd<PLACES[k].pre&&onNear[k]){const f=onNear[k];delete onNear[k];f()}const inn=dd<PLACES[k].r+Math.min(p.coords.accuracy,15);here[k]=inn;if(inn)arrive(k)}},e=>geoWarn(e&&e.code===1),{enableHighAccuracy:true,maximumAge:5000});setTimeout(()=>{if(!geoFix)geoWarn(false)},60000)}
let geoWarned=false;function geoWarn(denied){if(geoWarned||geoFix||localStorage.getItem('umeko_dbg'))return;geoWarned=true;
 say(['あれ……？今いる場所が、こちらから分からないみたいです。','着いたら、下の「着いたよ！」スタンプで教えてください！'].concat(denied?['（iPhoneなら「設定」→「プライバシーとセキュリティ」→「位置情報サービス」→「Safari」を「使用中のみ」にすると、使えるようになります）']:[]))}
const waiters={},onNear={};function arriveAt(k){return new Promise(r=>{if(here[k]){near[k]=1;r()}else waiters[k]=r})}
function arrive(k){if(!waiters[k])return;if(near[k])return;near[k]=1;lg('到着',k);if(waiters[k]){const r=waiters[k];delete waiters[k];r()}}
function fallbackButton(k,label,ms=25000){setTimeout(()=>{if(waiters[k]){const b=document.createElement('button');b.className='act';b.textContent=label;
 b.onclick=()=>{b.remove();arrive(k)};ch.appendChild(b)}},ms)}
// --- 入力 ---
const handlers=[];function onWord(re,fn,once=true){handlers.push({re,fn,once})}
function norm(v){return String(v).replace(/[\s　、。,.!！?？「」『』…]/g,'').replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-0x60))}
$('#f').onsubmit=e=>{e.preventDefault();const v=$('#in').value.trim();if(!v)return;$('#in').value='';add('me',v.replace(/</g,'&lt;'));lg('入力',v);handle(v)};
function handle(v){glowOff();
 if(/^[#＃]いち$/.test(v.trim())){navigator.geolocation.getCurrentPosition(p=>{const t=p.coords.latitude.toFixed(6)+', '+p.coords.longitude.toFixed(6);let n='';for(const k in PLACES)n+=` ／ ${PLACES[k].name}まで ${Math.round(dist({lat:p.coords.latitude,lng:p.coords.longitude},PLACES[k]))}m`;sys(`［版 ${window.APPV||'?'}］場面 ${S.step}／待っている所 ${Object.keys(waiters).map(k=>PLACES[k]?PLACES[k].name+'（'+(PLACES[k].r+Math.min(Math.round(p.coords.accuracy),15))+'m以内）':k).join('・')||'なし'}／今の位置：${t}（誤差 約${Math.round(p.coords.accuracy)}m）${n}`)},e=>sys('位置が取れませんでした：'+e.message),{enableHighAccuracy:true,timeout:20000});return}
 for(let i=0;i<handlers.length;i++){if(handlers[i].re.test(v)){const h=handlers[i];if(!h.once&&h.fn(v)===false)continue;if(h.once){handlers.splice(i,1);h.fn(v)}setTimeout(readMark,700);return}}
 setTimeout(readMark,700);if(hiddenCheck(v))return;smalltalk(v)}
const STAMPS=[['tsuita','着いたよ！'],['ok','OK！'],['hatena','？？？'],['matte','ちょっと待って'],['arigato','ありがとう'],['makasete','まかせて！']];
STAMPS.forEach(([e,t])=>{const b=document.createElement('button');b.innerHTML=`<img src="img/st/${e}.png" alt="${t}">`;b.title=t;b.onclick=()=>{if(!S.stamp){S.stamp=1;save();$('#coach')&&$('#coach').remove()}add('me',`<img class="stp" src="img/st/${e}.png" alt="${t}">`);handle(t)};$('#stamps').appendChild(b)});
if(S.stamp)$('#coach')&&$('#coach').remove();
onWord(/着いた|ついた|到着/,()=>{const k=Object.keys(waiters)[0];if(!k)return false;
 if(k==='yajikita'&&S.step>=7&&Date.now()-geoFix<60000&&!location.search.includes('debug')&&!(window._lastMe&&dist(window._lastMe,PLACES.yajikita)<100)&&!(window._yjTry=(window._yjTry||0)+1,window._yjTry>1)){say(['うーん……位置を見ると、まだ数字の場所とはズレてるみたいです。','その場所の、すぐそばまで行ってみてもらえますか？','（もう着いているなら、もう一度「着いたよ！」を押してください）']);return}
 arrive(k)},false);
let missN=0,busyUntil=0,lastPick='';
function pick(a){let x;do{x=a[Math.floor(Math.random()*a.length)]}while(a.length>1&&x===lastPick);lastPick=x;return x}
function smalltalk(v){
 if(Date.now()<busyUntil||sayN>0)return;
 const btn=[...ch.querySelectorAll('button.act')].find(b=>/着いた/.test(b.textContent));
 const T=[[/こんにち|こんばん|おはよ|はじめまして|よろしく/,['こんにちは！来てくれてほんとに心強いです。','よろしくお願いします！','はい、こんにちは〜！']],
  [/ありがと|サンキュ|感謝/,['いえいえ、こちらこそです！','お礼を言うのは私のほうです〜','どういたしまして！']],
  [/着いた|ついた|到着/,btn?['着いたら、下の「'+btn.textContent+'」を押してもらえますか？']:['ありがとうございます！まわりをよく見てみてください。','着いたんですね！何か気になるもの、ありますか？']],
  [/誰|だれ|梅子/,['私は梅子です。松太郎の妹です。','梅子です！兄のこと、よろしくお願いします。']],
  [/わから|分から|ヒント|難し|むずかし|？？？|\?\?\?/,['私もまだよく分からなくて……。','写真や説明板と、目の前のものを見比べてみると何かあるかも？','焦らなくて大丈夫です。ゆっくりで！']],
  [/(笑|w{2,}|ｗ|草)$/,['ふふっ','えへへ','（笑）']],
  [/ちょっと待って|待って|まって/,['はい、待ってます！','ゆっくりで大丈夫です〜']],
  [/疲れ|休憩|トイレ|ごはん|お腹/,['ちょっと休みましょう！私はここで待ってます。','無理しないでくださいね。']]];
 for(const [re,a] of T)if(re.test(v)){missN=0;say([pick(a)]);return}
 missN++;
 if(missN>=5){missN=0;busyUntil=Date.now()+40000;setTimeout(()=>{if(Date.now()-lastSay>38000)say([pick(['お待たせしました！戻りました。','すみません、戻りました〜！'])])},42000);say([pick(['ごめんなさい、今ちょっとバタバタしてて……また後で返しますね！','あっ、兄の部屋から電話が……ちょっと待っててください！','すみません、今手が離せなくて！少ししたら戻ります。'])]);return}
 say([pick(['うーん、どういうことでしょう……？','なるほど……？','えっと、それって兄と関係ありそうですか？','ふむふむ。','気づいたことがあったら、また教えてください。','そうなんですね！','ちょっと私には難しいかも……。','へぇ〜！'])])}
function hiddenCheck(v){const H=[[/しんど|疲れ|つかれ/,'erai','お兄さん、しんどそう……。「えらい」って、静岡だと疲れてるって意味なんですね。知らなかった。'],
 [/見張られ/,'comment','え、それどこに書いてあったんですか？兄が残したのかも……。'],[/robots|ロボット/i,'robots','「管理画面は別の場所へ」……？'],
 [/わさび/,'wasabi','わさび漬、静岡が発祥なんですね！'],[/やぶきた|青島|胸像/,'bust','お茶やみかんの人まで像があるんですね。']];
 for(const [re,k,msg] of H){if(re.test(v)){if(!S.hidden[k]){S.hidden[k]=1;save()}say([msg]);return true}}return false}
// --- カメラ（ARは後で差し込む。今は枠だけ） ---
let camOK=()=>{};let camT=null,camT2=null,mind=null;const PWX=[0x62,0x66,0x60];function pwText(){return PWX.map(c=>String.fromCharCode(c^0x53)).join('')}window.camWait=false;
// 家康公像（の写真＝ar/ieyasu.mind）を見つけたら、像の上に「パスワード」が浮かぶ
async function startMind(video){
 const {Controller}=await import('./lib/mindar/mindar-image.prod.js?v=1');
 const W=video.videoWidth,H=video.videoHeight;
 const c=new Controller({inputWidth:W,inputHeight:H,filterMinCF:0.0001,filterBeta:0.01,missTolerance:10,warmupTolerance:3,onUpdate:d=>{
  if(d.type!=='updateMatrix')return;const o=$('#cam .ar');
  if(!d.worldMatrix){o.style.visibility='hidden';return}
  const m=d.worldMatrix,[mw,mh]=c.markerDimensions[d.targetIndex],x=mw/2,y=mh/2;
  const cx=m[0]*x+m[4]*y+m[12],cy=m[1]*x+m[5]*y+m[13],cz=m[2]*x+m[6]*y+m[14];
  const f=c.projectionTransform[0][0],sx=f*cx/-cz+W/2,sy=H/2-f*cy/-cz;
  const r=video.getBoundingClientRect(),k=Math.max(r.width/W,r.height/H),ox=(r.width-W*k)/2,oy=(r.height-H*k)/2;
  o.style.left=(ox+sx*k)+'px';o.style.top=(oy+sy*k)+'px';o.style.visibility='visible';
  if(!o.classList.contains('on')){o.classList.add('on');$('#cam .msg').textContent='';clearTimeout(camT);clearTimeout(camT2);setTimeout(()=>camOK(),5000)}
 }});
 await c.addImageTargets('ar/ieyasu.mind?v=1');c.dummyRun(video);c.processVideo(video);return c}
function stopMind(){if(mind){try{mind.stop?mind.stop():mind.stopProcessVideo()}catch(e){}mind=null}$('#cam video').style.display=''}
$('#camBtn').onclick=async e=>{e.preventDefault();
 // 一九の像の場面では、カメラは弥次喜多のARを開く
 const yb=[...ch.querySelectorAll('button.act')].find(x=>/一九の像を建てる/.test(x.textContent));if(yb){yb.click();return}
 $('#cam').style.display='block';const o=$('#cam .ar');o.classList.remove('on');o.style.visibility='hidden';$('#cam .pw2').textContent=pwText();
 $('#cam .msg').textContent=window.camWait?'像の台座（石の四角い所）を、真正面から全体が入るように映してください':'枠の中に合わせてください';
 const v=$('#cam video'),dbg=!!localStorage.getItem('umeko_dbg');
 if(!window.camWait&&!(S.step>=5)&&!dbg){
  try{const s=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'}});v.srcObject=s;await v.play().catch(()=>{})}catch(err){$('#cam .msg').textContent='カメラを使えませんでした'}return}
 v.style.display='none';if(dbg)$('#cam .msg').textContent='（デバッグ）家康公像を探しています…';
 {let gi=$('#cam .guide');if(!gi){gi=document.createElement('img');gi.className='guide';$('#cam').appendChild(gi)}gi.src='ar/ieyasu_guide.jpg?2';gi.style.display=dbg?'block':'none'}
 const box=$('#cam .mind');
 const show=()=>{if(!o.classList.contains('on')){o.classList.add('on');$('#cam .msg').textContent='';clearTimeout(camT);clearTimeout(camT2);setTimeout(()=>camOK(),5000)}};
 try{stopMind();const m=await import('./ieyasu_ar.js?v=4');mind=await m.startIeyasuAR(box,{pw:pwText(),onFound:()=>{show()},onLost:()=>{}})}
 catch(err){console.log('mind',err);$('#cam .msg').textContent='カメラを使えませんでした'}
 // 見つからないとき：40秒でヒント、90秒で像なしでも浮かぶ（詰まらないように）
 clearTimeout(camT);clearTimeout(camT2);
 camT=setTimeout(()=>{if(!o.classList.contains('on'))$('#cam .msg').textContent='少し離れて、像の上半身が画面いっぱいに入るように……'},40000);
 camT2=setTimeout(()=>{if(!o.classList.contains('on')){o.style.left='50%';o.style.top='40%';o.style.visibility='visible';o.classList.add('on');$('#cam .msg').textContent='';setTimeout(()=>camOK(),5000)}},90000)};
$('#cam .close').onclick=()=>{clearTimeout(camT);clearTimeout(camT2);stopMind();const v=$('#cam video');v.srcObject&&v.srcObject.getTracks().forEach(t=>t.stop());$('#cam').style.display='none'};
window.camFound=()=>camOK(); // ARが目印を見つけたら呼ぶ
function showAdmin(){const a=$('#adminLink');a.style.display='';a.classList.add('new');if(!S.adminShown){S.adminShown=1;save()}}
// --- 花火 ---
// ユウマ・一九の声つきセリフ（WebAudioで鳴らす：iPhoneでも一度音を出した後なら鳴る）
const YV={main:[['1019','v01','よし、ユウマ、ヘルプ！弥次と喜多のこと、説明してやってくれ。'],['ユウマ','v02','呼ばれて飛び出て、ユウマです！弥次さん喜多さんのこと、説明しますね。'],['ユウマ','v03','弥次さんは弥次郎兵衛、喜多さんは喜多八。江戸に住む、のんきな二人組です。'],['ユウマ','v04','二人がお伊勢参りに向かう、東海道の旅のお話が『東海道中膝栗毛』です。'],['ユウマ','v05','行く先々で失敗したり、だまされたり、ダジャレを言ったり。読んだ人は大笑いしました。'],['ユウマ','v06','静岡のあたりでは、安倍川もちや、丸子のとろろ汁も出てきます。'],['ユウマ','v07','作者の一九さんにも、面白い言い伝えがあります。'],['ユウマ','v08','亡くなる前に着物へ花火を仕込んでおいて、お葬式でドーンと打ち上げた……というお話です。'],['ユウマ','v09','最後まで、みんなを笑わせたかったんですね。'],['1019','v10','へへっ、そういうこった！']],
 omake:[['1019','o01','おっ、また来たか！ユウマ、今度はさっきとは違う話をしてやれ！'],['ユウマ','o02','はい！今度は、さっきとは違う弥次さん喜多さんのお話をしますね。'],['ユウマ','o03','『膝栗毛』って、不思議な名前ですよね。'],['ユウマ','o04','栗毛の馬の代わりに、自分の膝で歩いていく。つまり「歩いて旅する」という意味なんです。'],['ユウマ','o05','一九さんの名前にも、ひみつがあります。'],['ユウマ','o06','「十返舎」はお香の「十返しの香」から、「一九」は子どものころの名前「市九」から付けたと言われています。'],['ユウマ','o07','弥次さん喜多さんは、旅のとちゅうで、狂歌という面白い短い歌もたくさん詠んでいます。'],['ユウマ','o08','江戸の人たちは、本を片手に、二人と同じ道を旅したそうです。'],['ユウマ','o09','今日のみなさんも、駿府の町を歩いた、現代の弥次さん喜多さんですね！'],['1019','o10','へへっ、うまいこと言うじゃねえか！']]};
const YVV=window.YVV||'1';
async function playVoice(id){try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')await AC.resume();
 const r=await fetch(`audio/yaji/${id}.mp3?${YVV}`);if(!r.ok)throw 0;const buf=await AC.decodeAudioData(await r.arrayBuffer());
 return await new Promise(res=>{const s=AC.createBufferSource();s.buffer=buf;s.connect(AC.destination);let ok=0;const f=()=>{if(ok)return;ok=1;waitRs.delete(f);res(true)};waitRs.add(f);s.onended=()=>setTimeout(f,250);s.start()})}catch(e){return false}}
async function voiceTalk(list,show){for(const [who,id,text] of list){show(who,text);const ok=await playVoice(id);if(!ok)await wait(900+text.length*110)}}
async function sayVoice(list){await sayQ;await voiceTalk(list,(who,text)=>{lastWho=who;add(who,text)})}
// 1019 が止まる音（ピピピ…ブーン）
function bigX(){return new Promise(res=>{try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume();const t=AC.currentTime;
 [0,.12].forEach(d=>{const o=AC.createOscillator(),g=AC.createGain();o.type='square';o.frequency.setValueAtTime(180,t+d);o.frequency.exponentialRampToValueAtTime(90,t+d+.25);g.gain.setValueAtTime(.18,t+d);g.gain.exponentialRampToValueAtTime(.001,t+d+.3);o.connect(g);g.connect(AC.destination);o.start(t+d);o.stop(t+d+.32)})}catch(e){}
 try{navigator.vibrate&&navigator.vibrate([120,60,120])}catch(e){}
 const d=document.createElement('div');d.className='bigx';d.innerHTML='<span>✕</span>';document.body.appendChild(d);
 setTimeout(()=>d.classList.add('out'),1100);setTimeout(()=>{d.remove();res()},1500)})}
function powerDown(){return new Promise(res=>{try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume();const t=AC.currentTime;
 [0,.18,.36].forEach(d=>{const o=AC.createOscillator(),g=AC.createGain();o.type='square';o.frequency.value=1800;g.gain.setValueAtTime(.12,t+d);g.gain.setValueAtTime(0,t+d+.09);o.connect(g);g.connect(AC.destination);o.start(t+d);o.stop(t+d+.1)});
 const o=AC.createOscillator(),g=AC.createGain();o.type='sawtooth';o.frequency.setValueAtTime(220,t+.7);o.frequency.exponentialRampToValueAtTime(30,t+2.0);g.gain.setValueAtTime(.0001,t+.7);g.gain.exponentialRampToValueAtTime(.25,t+.8);g.gain.exponentialRampToValueAtTime(.0001,t+2.1);
 const lp=AC.createBiquadFilter();lp.type='lowpass';lp.frequency.value=900;o.connect(lp);lp.connect(g);g.connect(AC.destination);o.start(t+.7);o.stop(t+2.2)}catch(e){}
 try{navigator.vibrate&&navigator.vibrate([40,140,40,140,40,400,300])}catch(e){}
 const f=document.createElement('div');f.style.cssText='position:fixed;inset:0;background:#000;z-index:9998;opacity:0;pointer-events:none;transition:opacity .25s';document.body.appendChild(f);
 setTimeout(()=>{f.style.opacity='.85'},800);setTimeout(()=>{f.style.transition='opacity .8s';f.style.opacity='0'},1900);setTimeout(()=>{f.remove();res()},2800)})}
// 花火の音
function fwSound(kind){try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();const t=AC.currentTime;
 if(kind==='up'){const o=AC.createOscillator(),g=AC.createGain();o.type='sine';o.frequency.setValueAtTime(500,t);o.frequency.exponentialRampToValueAtTime(1600,t+1.0);g.gain.setValueAtTime(.02,t);g.gain.linearRampToValueAtTime(.05,t+.7);g.gain.linearRampToValueAtTime(0,t+1.0);o.connect(g);g.connect(AC.destination);o.start(t);o.stop(t+1.05);return}
 const big=kind==='big',n=Math.floor(AC.sampleRate*(big?2.2:1.4)),b=AC.createBuffer(1,n,AC.sampleRate),d=b.getChannelData(0);
 for(let i=0;i<n;i++){const k=i/n;d[i]=(Math.random()*2-1)*Math.pow(1-k,big?2.2:3)}
 const s=AC.createBufferSource();s.buffer=b;const lp=AC.createBiquadFilter();lp.type='lowpass';lp.frequency.setValueAtTime(big?1400:2000,t);lp.frequency.exponentialRampToValueAtTime(120,t+(big?1.6:1.0));
 const g=AC.createGain();g.gain.value=big?.9:.55;s.connect(lp);lp.connect(g);g.connect(AC.destination);s.start(t);
 const o=AC.createOscillator(),og=AC.createGain();o.frequency.setValueAtTime(big?70:95,t);o.frequency.exponentialRampToValueAtTime(30,t+.5);og.gain.setValueAtTime(big?.7:.45,t);og.gain.exponentialRampToValueAtTime(.001,t+.6);o.connect(og);og.connect(AC.destination);o.start(t);o.stop(t+.65);
 if(Math.random()<.6){const m=Math.floor(AC.sampleRate*1.2),cb=AC.createBuffer(1,m,AC.sampleRate),cd=cb.getChannelData(0);for(let i=0;i<m;i++)cd[i]=Math.random()<.004?(Math.random()*2-1)*(1-i/m):0;const cs=AC.createBufferSource();cs.buffer=cb;const cg=AC.createGain();cg.gain.value=.35;cs.connect(cg);cg.connect(AC.destination);cs.start(t+.25)}}catch(e){}}
function fireworks(dur=22000){return new Promise(done=>{const c=$('#fw'),x=c.getContext('2d');c.width=innerWidth*devicePixelRatio;c.height=innerHeight*devicePixelRatio;x.scale(devicePixelRatio,devicePixelRatio);const W=innerWidth,H=innerHeight;let ps=[],rs=[];const t0=Date.now();
 c.style.transition='background 1.5s';c.style.background='rgba(0,0,0,.97)';
 const burst=(cx,cy,big)=>{const h=Math.random()*360,n=big?160:90,sp=big?5.5:3.8,two=Math.random()<.4;
  for(let i=0;i<n;i++){const a=i/n*6.283+Math.random()*.05,s=sp*(.55+Math.random()*.45);ps.push({x:cx,y:cy,vx:Math.cos(a)*s,vy:Math.sin(a)*s,l:90+Math.random()*30,m:120,h:two&&i%2?h+120:h,tw:Math.random()<.3})}
  for(let i=0;i<30;i++){const a=Math.random()*6.283,s=Math.random()*1.2;ps.push({x:cx,y:cy,vx:Math.cos(a)*s,vy:Math.sin(a)*s,l:60,m:60,h:45,tw:true})}fwSound(big?'big':'small')};
 let ups=0;const launch=big=>{rs.push({x:W*(.15+Math.random()*.7),y:H,vy:-(H*.012+Math.random()*3),ty:H*(.15+Math.random()*.3),big});if(big||ups++%3===0)fwSound('up')};
 let k=0;const iv=setInterval(()=>{if(Date.now()-t0>dur-4000){clearInterval(iv);for(let i=0;i<8;i++)setTimeout(()=>launch(i%2===0),i*200);setTimeout(()=>{for(let i=0;i<3;i++)launch(true)},2200);return}launch(k%5===4);if(Math.random()<.35)launch(false);k++},420);
 (function f(){x.globalCompositeOperation='source-over';x.clearRect(0,0,W,H);x.globalCompositeOperation='lighter';
  rs=rs.filter(r=>{r.y+=r.vy;r.vy*=.985;x.fillStyle='rgba(255,220,150,.9)';x.fillRect(r.x,r.y,2,6);if(r.y<=r.ty||r.vy>-1.2){burst(r.x,r.y,r.big);return false}return true});
  ps.forEach(p=>{p.x+=p.vx;p.y+=p.vy;p.vx*=.985;p.vy=p.vy*.985+.035;p.l--;const al=Math.max(0,p.l/p.m)*(p.tw&&Math.random()<.5?.3:1);x.fillStyle=`hsla(${p.h},95%,${60+20*(1-p.l/p.m)}%,${al})`;x.beginPath();x.arc(p.x,p.y,p.tw?1.2:1.8,0,6.283);x.fill()});
  ps=ps.filter(p=>p.l>0);if(ps.length||rs.length||Date.now()-t0<dur)requestAnimationFrame(f);else{x.clearRect(0,0,W,H);setTimeout(()=>{c.style.background='';setTimeout(done,1600)},700)}})()})}
// 一九の動画：できている動画は VID（config.js）に。無ければ文字で出す
window.VID=window.VID||{};
function V19(id,lines){return VID[id]?[['1019','',{video:VID[id]}]]:lines.map(t=>['1019',t])}
function esc(t){return t.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function glowIn(ph,sticky){const i=$('#in');i.classList.add('glow');i.dataset.sticky=sticky?'1':'';if(ph){i.dataset.ph=i.placeholder;i.placeholder=ph}try{i.focus({preventScroll:true})}catch(e){}}
function glowOff(force){const i=$('#in');if(!i.classList.contains('glow')||(i.dataset.sticky&&!force))return;i.classList.remove('glow');if(i.dataset.ph){i.placeholder=i.dataset.ph;delete i.dataset.ph}}
function glitch(){const g=document.createElement('div');g.className='glitch';document.body.appendChild(g);try{navigator.vibrate&&navigator.vibrate([80,40,120])}catch(e){}setTimeout(()=>g.remove(),1400)}
// 全画面の動画（弥次喜多から）。下に入力欄とメッセージが残る
const TH={on:false};
function thEl(){let t=$('#thv');if(!t){t=document.createElement('div');t.id='thv';t.innerHTML='<video playsinline preload="auto"></video><button class="tp">▶ タップして再生</button><div class="tl"></div>';document.body.appendChild(t)}return t}
function thFit(){if(!TH.on)return;const t=thEl(),y=Math.min(...['#ch','#stwrap','#f'].map(q=>{const e=$(q);return e&&e.offsetHeight?e.getBoundingClientRect().top:innerHeight}));t.style.bottom=Math.max(0,innerHeight-y)+'px'}
function thOn(){const t=thEl();TH.on=true;document.body.classList.add('th');t.style.display='flex';thFit();TH.iv=setInterval(thFit,500)}
function thOff(){if(!TH.on)return;TH.on=false;document.body.classList.remove('th');clearInterval(TH.iv);const t=thEl();t.style.display='none';t.querySelector('video').pause();t.querySelector('.tl').innerHTML=''}
function thLine(who,html){const l=thEl().querySelector('.tl'),d=document.createElement('p');d.className=who==='me'?'me':who==='1019'?'x':'';d.innerHTML=(who==='me'?'':`<b>${who}</b>`)+html;l.appendChild(d);while(l.children.length>4)l.firstChild.remove();l.scrollTop=1e9;if(who==='1019')setTimeout(()=>spark(d),30)}
function thPlay(src){return new Promise(r=>{const t=thEl(),v=t.querySelector('video'),tp=t.querySelector('.tp');let ok=false;
 const f=()=>{if(ok)return;ok=true;waitRs.delete(f);clearTimeout(to);tp.style.display='none';r()};const to=setTimeout(f,150000);waitRs.add(f);
 v.onended=()=>setTimeout(f,250);v.src=src;v.muted=false;
 const go=()=>v.play().then(()=>{tp.style.display='none'}).catch(()=>{tp.style.display='block'});tp.onclick=go;v.onclick=()=>{if(v.paused&&!ok)go()};go()})}
// --- 物語 ---
async function story(){
 if(S.step<1){add('me','困ってるらしいですね。力になりますよ');
  await say(['えっ、本当ですか！はじめまして、梅子です。','ここに来てくれたってことは、凄腕の方ってことですよね〜。静岡の人に頼みたいことがあったんです！','兄の松太郎が、3日前から帰ってこないんです。電話もつながらなくて。','兄のスマホの最後の位置が、新静岡駅の近くなんです。','……もしかして今、その辺にいます？！']);
  const c=await choices(['いるよ','すぐ行ける距離にいるよ','いないよ']);
  if(c==='いないよ'){await say(['そうですか……。','新静岡駅の近くに行けるときに、また声をかけてください。待ってます！']);await choices(['新静岡駅の近くに来たよ']);await say(['来てくれたんですね！ありがとうございます！'])}
  else if(c==='すぐ行ける距離にいるよ')await say(['ほんとですか！助かります……！'])
  else await say(['えっ、すごい偶然！'])
  await say(['位置情報をオンにしてもらえますか？兄の近くにいるか、私にも分かるように。']);
  await choices(['位置情報をオンにする']);startGeo();
  await say(['ありがとうございます！','後は、すぐにリアルタイムで連絡ができるように、スマホの音を出しておいてもらえるとありがたいです。','マナーモードを切って、音量を上げておいてくださいね。','兄、最後に会ったとき「もういいにするか」ってつぶやいてたんです。良くする、ってことですよね？',...(window.MATSU_IMG?['これが兄の松太郎です。',['梅子','',{img:window.MATSU_IMG}]]:[]),'兄のクラウドに、最後に残ってた写真がこの2枚です。',
   ['梅子','',{img:'img/p1.jpg?2'}],['梅子','',{img:'img/p2.jpg'}],'どこなんだろう……。兄、ここにいたのかなぁ。','もしこの場所が分かって着いたら、チャットください！']);S.step=1;S.at=S.lines.length;missN=0;save()}
 let logoP=null;
 let logoDone=false;if(S.step<3)onWord(/窓|まど/,v=>{if(logoDone||/ノルヴィエ|ロゴ|マーク|N|Ｎ|ｎ|エヌ|えぬ|紋/.test(v))return false;say(['窓がどうしました？'])},false);
 if(S.step<3)logoP=new Promise(r=>onWord(/ノルヴィエ|ロゴ|マーク|N|Ｎ|ｎ|エヌ|えぬ|紋/,r));
 if(S.step<2){const a=arriveAt('tatsumi');
  const early=await Promise.race([a.then(()=>0),logoP.then(()=>1)]);
  if(early){delete waiters.tatsumi;near.tatsumi=1;await say([['1019','……'],'あれ？今なにか出ました？電波かな。']);S.step=2;S.at=S.lines.length;missN=0;save()}
  else{await say([['1019','……'],'あれ？今なにか出ました？電波かな。','写真の場所ですね！何かそこにありそうですか？']);S.step=2;S.at=S.lines.length;missN=0;save()}}
 if(S.step<3){let done=false;
  const hint=later(180000,()=>{if(!done)say(['写真と本物、どこか違う所ありますか？'])});
  const hint2=later(360000,()=>{if(!done)say(['写真、タップすると大きくできますよ。気になる所を拡大してみてください。'])});
  await logoP;done=true;logoDone=true;clearTimeout(hint);clearTimeout(hint2);
  await say(['えっ、窓の中にマーク……？ほんとだ！',['梅子','',{img:'img/mark.jpg?1'}],'……マークだけ、くっきり出してみますね。',['梅子','',{img:'img/mark_only.jpg?1',cls:'rise'}],'これ、兄の会社のマークです！「ノルヴィエ情報」って会社です。','……でも待ってください。こんな窓、本物にはないんですよね？','誰かがわざと写真に入れたってこと……？兄？それとも別の誰か……？','誰かのメッセージかも……！','兄の名刺、写真撮って送りますね。']);await shutter();await say([['梅子','',{img:'img/meishi.jpg?4'}],'兄の会社のこと、調べたら何か分かるかなぁ……。','何か手がかり見つけたら、チャットしてください！']);S.step=3;S.at=S.lines.length;missN=0;save()}
 if(S.step<4&&!S.ura){const ura=(v)=>{if(S.ura)return false;S.ura=1;clearTimeout(uh);const ad=/URL|ＵＲＬ|アドレス|ホームページ|HP|ＨＰ|サイト|リンク/i.test(v||'');say([...(ad?['アドレス……！そういえば、兄の名刺の裏にありました！','ちょっと待ってください……']:['裏ですね！ちょっと待ってください……']),'あっ、ありました！',['梅子','',{img:'img/meishi_ura.jpg?2'}],'ホームページのアドレスも書いてありました！検索で見つからなかったら、こっちからも行けます。','あっ……そういえば、この名刺、兄の机の上に1枚だけぽつんと置いてあったんです。','これも、もしかして兄からのメッセージ……？','会社のホームページにも、きっと何かメッセージがあるはず！','何か見つかったら教えてください！']).then(()=>{S.at=S.lines.length;save()})};
  onWord(/裏|うら|ウラ|反対|ひっくり|back/i,ura,false);onWord(/URL|ＵＲＬ|アドレス|ホームページ|HP|ＨＰ|サイト|リンク/i,v=>{if(S.ura||S.step>=4)return false;return ura(v)},false);let uh=later(180000,()=>{if(S.ura||S.step>=4)return;say(['「ノルヴィエ情報」で検索してみてもらえますか？','会社のホームページにも、きっと何かメッセージがあるはず！']);uh=later(180000,()=>{if(!S.ura&&S.step<4)say(['検索で出てきました？','……あっ、名刺って、裏にも何か書いてあったりしますよね……？'])})})
  // 会社サイトに先にたどり着いた（同じブラウザで開いた）とき
  if(!S.t3){S.t3=Date.now();save()}
  const seen=()=>{if(S.ura||S.step>=4||!(+localStorage.getItem('nv_seen')>S.t3))return;S.ura=1;clearTimeout(uh);say(['えっ、会社のホームページ、もう見つけたんですか！？すごい……！','あっ……そういえば、兄の机の上に、この名刺が1枚だけぽつんと置いてあったんです。','もしかして兄からのメッセージ……？','会社のホームページにも、きっと何かメッセージがあるはず！','何か見つかったら教えてください！']).then(()=>{S.at=S.lines.length;save()})};
  addEventListener('storage',e=>{if(e.key==='nv_seen')seen()});addEventListener('focus',seen);document.addEventListener('visibilitychange',()=>{if(!document.hidden)seen()});seen()}
 onWord(/URL|ＵＲＬ|アドレス|ホームページ|HP|ＨＰ|サイト|リンク|x\.gd|zcU44/i,()=>{if(!S.ura||S.step>=6)return false;say(['ホームページはここです！','<a href="https://atchumaaibo-cyber.github.io/norvie-joho/" target="_blank" rel="noopener">ノルヴィエ情報 ホームページ</a>'])},false);
 onWord(/編集|テロップ|字幕|BGM|ＢＧＭ|音楽|効果音|ロゴ|サムネ|撮ったまま|雑|手抜き|素人/i,()=>{if(S.step!==5||window._iyHere||S.edSaid)return false;S.edSaid=1;save();say(['……あ、ほんとだ。','ほかの2本は、テロップも音楽もちゃんと付いてるのに……','家康公の像の動画だけ、撮ったまま、なんにも編集されてない……。','ほかのはちゃんと編集してるのに、これだけ……変です。','急いでたのか……それとも、あの動画だけ、何か伝えたいことがあるのかも……！']);if(window._iyGo)setTimeout(()=>window._iyGo(),100)},false);
 onWord(/銀美|ぎんみ|ギンミ|ginmi|チャンネル/i,()=>{if(S.ytFound||S.step<5||S.step>=7)return false;S.ytFound=1;save();say(['「銀美さんぽ」……！それ、兄のチャンネルです！','<a href="https://www.youtube.com/@ginmi-sanpo/shorts" target="_blank" rel="noopener">銀美さんぽ（YouTube）</a>','……このYouTube、何か違和感あるんですよね。','ここまで来られたあなたなら、この違和感に気がつけるはず……！！'])},false);
 let ytP=null,ytDone=false;
 if(S.step<5){ytP=new Promise(r=>onWord(/youtube|ユーチューブ|ゆーちゅーぶ|銀美|ぎんみ|ギンミ|さんぽ|散歩|サンポ/i,r));
  onWord(/ようつべ|ヨウツベ/,()=>{if(ytDone)return false;say(['ようつべ……？なんだろう？！'])},false);
  onWord(/甲冑|かっちゅう|鎧|よろい|プラモ|出陣キット|キット|具足/,()=>{if(ytDone)return false;say(waiters.kacchu?['甲冑……！そこに何かあるかも。','行ってみてもらえますか？']:['この甲冑にも、きっと何かあるはず！ぜったい！'])},false)}
 if(S.step<4){const a=arriveAt('kacchu');
  {const kh=setInterval(()=>{if(S.step>=4||near.kacchu){clearInterval(kh);return}if(!S.ura)return;clearInterval(kh);const w=()=>S.step<4&&!near.kacchu&&!ytDone;later(180000,()=>{if(w())say(['ホームページの、兄のインタビューがあやしいんですよね……。'])});later(360000,()=>{if(w())say(['インタビューの写真、なんだか違和感があるんですよね……。'])});later(540000,()=>{if(w())say(['写真の所に行ってみるといいかも……！'])})},1000)}
  const early=await Promise.race([a.then(()=>0),ytP.then(()=>1)]);
  if(early){delete waiters.kacchu;near.kacchu=1}
  await say([['1019','……若いころの鎧まで、像か'],'コレ誰ですか？知り合いですか？','アラシならブロックしますね。']);sys('1019 をブロックしました');if(!early){await say(['……それより、この甲冑にも、何かありますよ！ぜったい！','気づいたこと、何でも教えてください！'])}S.step=4;S.at=S.lines.length;missN=0;save();
  if(!early){later(180000,()=>{if(!ytDone&&S.step===4)say(['近くに説明板とか、何かありませんか？'])});later(360000,()=>{if(!ytDone&&S.step===4)say(['なんで、兄のホームページに、この説明板が載ってたんだろう……？'])});later(540000,()=>{if(!ytDone&&S.step===4)say(['説明板の、下の方の字に違和感が……。'])})}}
 if(S.step<5){const via=await Promise.race([ytP.then(()=>'yt'),arriveAt('ieyasu').then(()=>'iy')]);ytDone=true;
  if(via==='iy'){window._iyArrived=1;await say(['あっ、家康公の像の所ですね！','……そういえば兄、YouTubeのチャンネルを開設したって言ってたっけ……。','何か関係あるのかな……？'])}
  else await say(['YouTubeですか……！','確か兄、チャンネルを開設したって言ってたっけ……。','検索したら、何か出てくるかも……！','見つけたら教えてください！']);S.step=5;S.at=S.lines.length;missN=0;save();
  // 自分で検索してもらう。見つからないときだけ少しずつヒント
  const YTURL='https://www.youtube.com/@ginmi-sanpo/shorts';
  later(180000,()=>{if(S.step===5&&!window._iyHere&&!S.ytFound)say(['甲冑の説明板に、何か名前が書いてあったような……？それで検索してみたら……？'])});
  later(360000,()=>{if(S.step===5&&!window._iyHere&&!S.ytFound)say(['「銀美さんぽ」で検索してみました？'])});
  later(540000,()=>{if(S.step===5&&!window._iyHere&&!S.ytFound){S.ytFound=1;say(['あっ、ありました！兄のチャンネルです！',`<a href="${YTURL}" target="_blank" rel="noopener">銀美さんぽ（YouTube）</a>`,'……このYouTube、何か違和感あるんですよね。'])}})}
 if(S.step<6){const a=(window._iyArrived||window._iyRes)?Promise.resolve():arriveAt('ieyasu');let iyDone=false,iyHint=false;
  a.then(()=>{iyDone=true;window._iyHere=1});
  const iyGo=()=>{if(iyDone||iyHint)return false;iyHint=true;say(['……家康公の像！？','兄の動画にも、家康公の像が映ってました……！','本丸の家康公の像のところ、行ってみてもらえますか？','着いたら教えてください！'])};
  window._iyGo=iyGo;
  onWord(/家康|いえやす|イエヤス|権現|大御所|鷹|たか|タカ|本丸|駿府城|天守|銅像|像|三体|動画|再生|同じ|角度|撮影|撮って|変|違う|ちがう|おかしい|変わ|気づ|気付|きづ|わかった|分かった|これ|ここ|場所|行く|いく|向か/,iyGo,false);
  // 家康公の動画（足元→像→台座、「管理者用か～」）を見た人の言葉
  onWord(/管理者|かんりしゃ|カンリシャ|管理人|admin/i,()=>{if(S.step>=6)return false;say(S.adminShown?['管理者……！','そういえば、チャットのいちばん下にも「管理者サイト」って出てますよね……？']:['「管理者用か～」って、兄、つぶやいてましたよね。','何の管理者なんだろう……。家康公の像と、関係あるのかな？'])},false);
  onWord(/しゃべらな|喋らな|話さな|無言|何も言わ|なにも言わ|静か|つぶや|呟/,()=>{if(S.step>=6)return false;say(['兄、動画だと、ほとんどしゃべらないんですよね……。','映してるのは、家康公の像の足元から……台座まで。','あの台座に、何かあるのかな……？'])},false);
  onWord(/台座|だいざ|石|銘板|足元|あしもと|段|階段/,()=>{if(S.step>=6||!iyDone)return false;say(['台座……！','兄の動画と同じように、カメラで映してみたら、何か分かるかも！'])},false);
  const t1=later(180000,()=>{if(!iyDone&&!iyHint)say(['兄の動画、3本とも見てみました？'])});
  const t2=later(360000,()=>{if(!iyDone&&!iyHint)say(['3本のうち、家康公の像の前のだけ、なんだか雰囲気が違いますよね……？'])});
  const t3=later(540000,()=>{if(!iyDone){iyHint=true;say(['兄、家康公の像の前で何をしてたんだろう……。','本丸の家康公の像、行ってみませんか？'])}});
  await a;clearTimeout(t1);clearTimeout(t2);clearTimeout(t3);
  if(!window._iyRes){await say([['1019','三体もあるんだぞ、三体も。']]);showAdmin();
  await say(['なんで……ブロックしたのに。','……家康公の像の前、ですよね。','……そういえば、兄のメッセージって、モニュメントとか銅像の所ばかりですよね。','銅像が、カギなのかも……！']);
  await say(['この家康公の像にも、何か絶対ありますよね！','わかったら教えてください！'])}else showAdmin();
  const logged=()=>!!localStorage.getItem('umeko_admin');let fin=false;
  const adm=async()=>{if(S.admSaid)return;S.admSaid=1;save();showAdmin();await say(['あれ？チャットのいちばん下に、赤い字で「管理者サイト「家康」」って……。いつの間に……？','開いたらパスワードを聞かれました。','この像にパスワードが隠れてる……？'])};
  onWord({test:v=>{const d=String(v).replace(/[０-９]/g,c=>String.fromCharCode(c.charCodeAt(0)-65248));return d.includes(String(0x99))||String(v).includes(String.fromCharCode(30334,20116,21313,19977))}},()=>{if(fin)return false;say([String(0x99)+'……！何かの番号かも。']).then(()=>{if(!S.adminShown)adm();else say(['さっきの管理者サイト、それで入れたりして……？'])})},false);
  const ht=[later(HINT_WAIT_MS*.5,()=>{if(!fin)adm()}),
   later(HINT_WAIT_MS,()=>{if(!fin)say(['兄、動画で何を撮ってたんだろう……。同じことしてみます？'])}),
   later(HINT_WAIT_MS*2,()=>{if(!fin){$('#camBtn').style.color='#d6476b';$('#camBtn').textContent='▶ カメラ'}})];
  window.camWait=true;
  const how=await Promise.race([new Promise(r=>{camOK=()=>r('cam')}),new Promise(r=>{const t=setInterval(()=>{if(logged()){clearInterval(t);r('login')}},1000)})]);
  fin=true;window.camWait=false;ht.forEach(clearTimeout);camOK=()=>{};
  if(how==='cam'){$('#cam .close').click();await say(['今、像の上に何か浮かびました！「パスワード」……数字が3つ！']);
   if(!S.adminShown){await adm();await say(['……あ、この数字、そこのパスワードかも！'])}else await say(['これ、さっきの管理者サイトのパスワードかも！'])}
  S.step=6;S.at=S.lines.length;missN=0;save()}
 if(S.step<7){await new Promise(r=>{const t=setInterval(()=>{if(localStorage.getItem('umeko_admin')){clearInterval(t);r()}},1000)});
  await say(['管理者サイトに入れたんですね！すごい！','管理者サイトの文、いつでも見返せるように、ここに貼っておきますね！','<div class="memo">これを読んでいるのが静岡の人なら、頼みがある。<br>ここへ行って、一九の悔しさを鎮めてやってくれ。<br><br><b>34.97714, 138.38490</b><br><br>静岡の人なら分かる言葉で、「もうおしまいにして」と伝えてくれ。<br><br>— 松太郎</div>','兄の書き置き……「一九」って誰でしょう？','それに、この数字……何だろう？']);
  S.step=7;S.at=S.lines.length;save();
  const h1=later(180000,()=>{if(S.step<8)say(['何の数字だろう……？'])});
  const h2=later(360000,()=>{if(S.step<8)say(['……この形の数字、何かで見たことあるような……。'])});
  const h3=later(540000,()=>{if(S.step<8)say(['検索してみるといいかも！数字をそのまま、検索や地図アプリに入れてみてください。'])});
  const h4=later(720000,()=>{if(S.step<8)say(['これ、押すと地図が開くかも……！','<a href="https://www.google.com/maps/search/?api=1&query=34.97714,138.38490" target="_blank" rel="noopener">34.97714, 138.38490</a>'])});
  S.step=7;S.at=S.lines.length;missN=0;save()}
 if(S.step<8){near.yajikita=0;const a=arriveAt('yajikita');
  onNear.yajikita=()=>{if(S.step<8&&waiters.yajikita)say(['あっ……！今いる所、あの数字の場所に近いです！','この数字……「弥次喜多像」の場所みたい！','弥次さん喜多さんの像のそばまで、行ってみてください！'])};
  onWord(/34[.．。,、 ]?9771|138[.．。,、 ]?3849|３４|１３８/,()=>{if(S.step>=8||!waiters.yajikita)return false;say(['その数字……！','もしかして、地図の場所を表してるのかも。','検索や地図アプリに、そのまま入れてみてください！'])},false);
  onWord(/座標|緯度|経度|地図|マップ|場所/,()=>{if(S.step>=8||!waiters.yajikita)return false;say(['場所なんですね！地図だと、どこでした？','着いたら教えてください！'])},false);
  onWord(/弥次喜多|やじきた|弥次|喜多/,()=>{if(S.step>=8||!waiters.yajikita)return false;say(['弥次喜多……？そこに何かあるのかも。','行ってみましょう！'])},false);await a;phase();
  await say(['あっ、また……！','ここ、数字の場所……弥次さん喜多さんの像ですね。']);glitch();thOn();
  await say([...V19('ik6',['……やっと来たか。','お前は誰なんだ。何者なんだ。']),...(VID.ik6?[['1019','お前は誰なんだ。何者なんだ。']]:[])]);
  glowIn('ここに入力して送信してね');
  const nm=await new Promise(r=>onWord(/[\s\S]+/,v=>{r(v)},true));S.pname=esc(String(nm).trim().slice(0,20));save();
  await say(V19('ik7',['……ふっ。笑っちまうな。','一九は、俺のことだ。','一九とは誰のことか、分かるか！']));
  if(VID.ik7)await say([['1019','一九とは誰のことか、分かるか！']]);
  glowIn('一九とは誰のことか、答えてみよう',true);
  let ikDone=false;
  onWord(/一九|いっく|イック/,v=>{if(ikDone||/十返舎|じっぺんしゃ|ジッペンシャ|十辺舎|十遍舎/.test(v))return false;say([['1019','……一九、だけか。上の名前まで言ってみろ。']])},false);
  const ik1=later(60000,()=>{if(!ikDone)say(['弥次さん喜多さんの像……。すぐそばの説明板に、何か書いてないかな……？'])});
  const ik2=later(150000,()=>{if(!ikDone)say(['この2人が出てくるお話……『東海道中膝栗毛』を書いた人って……？'])});
  const ik3=later(270000,()=>{if(!ikDone)say(['『東海道中膝栗毛』の作者……「じっぺんしゃ」なんとか、って読むみたいです！'])});
  await new Promise(r=>onWord(/十返舎|じっぺんしゃ|ジッペンシャ|十辺舎|十遍舎/,r));ikDone=true;glowOff(true);clearTimeout(ik1);clearTimeout(ik2);clearTimeout(ik3);
  await say(V19('ik8',['……流石だな。','俺は、松太郎が作った、十返舎一九AIなんだよ。','それにしても、すべて邪魔したのに、ここまで来るとはな。']));
  await say([['1019',`松太郎もしぶとかったが、「${S.pname||'お前'}」も、しぶといなぁ。現代人ってのは、すごいもんだ。`],'十返舎一九……！','弥次さん喜多さんを書いた人……！','1019って、「いち・きゅう」……一九のこと！？']);
  await say([...V19('a',['俺はなあ、俺だけ銅像になってないのが、納得いかないんだ。','腹立たしくて、灰になっちまいそうだ！','竹千代も、家康は三体も、俺が作った弥次さん喜多さんまで……','駿府生まれの、作者の俺が無いのが、おかしいだろ！！','松太郎に、俺の像を作れと言ったら……あいつ、鼻で笑いやがった。','「迷惑系は無理だろ」ってな！']),'こわい……。','お兄さんの書き置き……「もうおしまいにして」って、静岡の人なら分かる言葉で伝えればいいのかも……！']);
  glowIn('「もうおしまいにして」を静岡の言葉で送ってみよう',true);
  const IINI=/(い[いー]|ｲｲ|良い|好い|善い)(に|ﾆ)(す|し|せ|さ|ｽ|ｼ)|iini(su|shi|si)/i;
  let iiDone=false;const iih=[later(45000,()=>{if(!iiDone)say(['そういえば……兄、最後に会ったとき「もういいにするか」ってつぶやいてたんです。'])}),later(100000,()=>{if(!iiDone)say(['「もうおしまいにする」「やめる」って、静岡の人は何て言うんだろう……？'])}),later(170000,()=>{if(!iiDone)say(['静岡の言葉だと「やめる」は「いいにする」って言うみたいです！送ってみてください！'])})];
  onWord(/[\s\S]+/,v=>{if(iiDone||IINI.test(norm(v)))return false;say(['うーん……止まらないみたいです。','静岡の人なら分かる言葉で「もうおしまいにして」……'])},false);
  await new Promise(r=>onWord({test:v=>IINI.test(norm(v))},r,true));iiDone=true;iih.forEach(clearTimeout);glowOff(true);
  await say(['いいにする……？良くする、ってことですか？よく分からないけど、送ります。']);await bigX();await say([...V19('ik3',['良くするだ？ふん、気が利くな……']),['1019','……ん？待てよ。'],['1019','「いいにする」ってのは、そういう意味だったか……。'],['1019','止めるコマンドだったなんて、気が付かなかった。'],['1019','松太郎め……トラップを仕組んだなぁ……']]);await powerDown();await say(['止まった……？']);sys('1019 の動きが止まりました');
  await say(['「いいにする」って、静岡の言葉で「もうやめる」「おしまいにする」って意味なんですね！','兄の「もういいにするか」も、良くする、じゃなかったんだ……。','兄、ちゃんと止め方を残してくれてたんですね。']);
  await say(['あっ……兄から、動画が届きました！',...(VID.b?[['松太郎','',{video:VID.b}]]:[['松太郎','一九AIを作ったのは、私です。一九AIが暴走してしまいました。'],['松太郎','一九AIは、ネットにある文字や画像をすべて見張っていて、私の書くものは消されてしまいます。'],['松太郎','だから、現地に行って本物を見ないと分からない形に、メッセージを分けて残しました。'],['松太郎','自由に動けない私は、昔作った梅子AIに、救世主を探してくれるよう頼んだのです。']]),['松太郎','一九の悲しみを和らげてあげてください。'],['松太郎','あなたなら、一九の銅像を建てることができるはず。弥次さん喜多さんの隣に、銅像を建ててあげてください。']]);S.step=8;S.at=S.lines.length;missN=0;save()}
 if(S.step<9){const b=document.createElement('button');b.className='act';b.textContent='一九の像を建てる';ch.appendChild(b);
  await new Promise(r=>b.onclick=()=>{b.remove();thOff();openYajiAR().then(r)});sys('一九の銅像が建ちました');
  thOn();await say(V19('ik4',['ありがとうなぁ……！','これが、俺の像か。','しかも、弥次と喜多の真ん中だ。一番目立つのは、俺だぞ！','駿府に生まれて、江戸で書いて……故郷に、俺の居場所なんか、ねえと思ってた。','最後にひとつ、派手にいかせてもらうぜ。','此世をば　どりやお暇に　線香の　煙とともに　灰左様なら']));thOff();await fireworks(26000);await wait(800);
  await say(['えっ……今の、花火……！？']);FAST=1;
  await say(['十返舎一九は、駿府……今の静岡の生まれ。','なのに、ふるさとの静岡には、弥次さん喜多さんの像はあっても、一九さんの像は……なかったんですね。','それと、さっきの辞世の句。','「此世をば どりやお暇に 線香の 煙とともに 灰左様なら」','この世にお別れして、お線香の煙と一緒に「はい、さようなら」。「灰（はい）」と「はい」をかけた、最後までダジャレの句なんです。','お葬式の花火で、元祖・迷惑系、なんて言われることもあるみたいです。','……さっきの花火も、きっとそういうことですよね。','現代でも、みんなに迷惑かけて……一九さんらしいですね。']);
  await wait(1500);await say([['松太郎','梅子は私が昔作ったAIです。私に妹はいません。'],['松太郎','妹のふりをしたのは、梅子なりの頼み方だったのでしょう。来てくれて、ありがとう。']]);
  FAST=0;sys('クリア！');S.step=9;S.at=S.lines.length;missN=0;save();
  {const b=document.createElement('button');b.className='act';b.textContent='▶ エンディングへ';ch.appendChild(b);await new Promise(r=>b.onclick=()=>{b.remove();r()})}
  await credits()}
 omake()}
function openAR(){return new Promise(res=>{const v=$('#arv');v.style.display='flex';
 if(!window.mvLoaded){window.mvLoaded=1;const sc=document.createElement('script');sc.type='module';sc.src='lib/model-viewer.min.js';document.head.appendChild(sc)}
 $('#arv .mv').innerHTML='<model-viewer src="model/ikku.glb?v=3" ios-src="model/ikku.usdz?v=3" ar ar-modes="webxr scene-viewer quick-look" ar-scale="fixed" ar-placement="floor" camera-controls auto-rotate shadow-intensity="1" exposure="1.1" environment-image="neutral" alt="十返舎一九の像"><button slot="ar-button" class="arb">ARで像を建てる</button></model-viewer>';
 const cl=()=>{v.style.display='none';$('#arv .mv').innerHTML='';res()};$('#arv .close').onclick=cl;
 let placed=0;const mv=$('#arv model-viewer');mv&&mv.addEventListener('ar-status',e=>{if(e.detail.status==='object-placed')placed=1;if(e.detail.status==='not-presenting'&&placed)setTimeout(cl,800)})})}
// デバッグ：今の待ちを1つ飛ばす（話し中なら早送り）
function dbgNext(){if(waitRs.size){[...waitRs].forEach(f=>f());return}
 const cb=ch.querySelector('button');if(cb){cb.click();return}
 const ks=Object.keys(waiters);if(ks.length){arrive(ks[ks.length-1]);return}
 if(window.camWait){const o=$('#cam .ar');if($('#cam').style.display==='block'&&!o.classList.contains('on')){$('#cam .pw2').textContent=pwText();o.style.left='50%';o.style.top='40%';o.style.visibility='visible';o.classList.add('on');setTimeout(()=>camOK(),3000)}else camOK();return}
 if(S.step>=6&&S.step<7&&!localStorage.getItem('umeko_admin')){localStorage.setItem('umeko_admin','1');return}
 for(let i=handlers.length-1;i>=0;i--){if(handlers[i].once){const h=handlers.splice(i,1)[0];h.fn('');return}}}
// 弥次喜多像を映して一九を立てる。見つからなければ床に建てる（model-viewer）へ
const IK_TAP=['おい、触るな！ 銅像だぞ！','弥次、喜多、ちょっと詰めろ。','俺を撮るなら、いい角度でな。','くすぐってぇ！','もっと寄って撮っていいぞ。','どうだ、この堂々とした立ち姿！','……へへっ、照れるじゃねえか。'];let ikTapN=0;
function ikSay(t){const b=$('#yar .ikb');b.textContent=t;b.classList.remove('on');void b.offsetWidth;b.classList.add('on');try{navigator.vibrate&&navigator.vibrate(30)}catch(e){}}
function ikTap(){ikSay(IK_TAP[ikTapN++%IK_TAP.length])}
// おまけ：一九の生家跡伝承地（クリア後）
window.SEIKA=window.SEIKA||{imgs:['img/seika_close.png?1','img/seika_open.png?1'],seq:[{who:'ikku',audio:'audio/s01.mp3?2',text:'おっ、ここを見つけたか！おまけだ、ちょいと話してやろう。'},{who:'ikku',audio:'audio/s02.mp3?2',text:'ここが、俺の生まれた家の跡……と言い伝えられてる場所だ。'},{who:'ikku',audio:'audio/s03.mp3?1',text:'……細けえ説明は苦手でな。ゆうま、ヘルプ！'},{who:'yuma',audio:'audio/y01.mp3?1',text:'ワン！呼ばれて飛び出て、ゆうまです！'},{who:'yuma',audio:'audio/y02.mp3?1',text:'一九さんは、駿府の町奉行所に勤める、同心の家に生まれました。'},{who:'yuma',audio:'audio/y03.mp3?1',text:'若いころは江戸や大坂で働いて、やがて江戸で物書きになりました。'},{who:'yuma',audio:'audio/y04.mp3?1',text:'そして書いたのが『東海道中膝栗毛』です！弥次さん喜多さんの旅のお話で、大人気になりました。'},{who:'yuma',audio:'audio/y05.mp3?1',text:'続きは二十年も書かれたそうです。すごいです、ワン！'},{who:'ikku',audio:'audio/s04.mp3?2',text:'……で、生まれた場所にあるのは、この柱一本だ。'},{who:'ikku',audio:'audio/s05.mp3?2',text:'ま、柱でも、ないよりマシか！帰りに駿府の町、楽しんでいけよ！'}]};
window.TAKE=window.TAKE||{seq:[{audio:'audio/p01.mp3?1',mood:'happy',text:'ピーッ！ピヨです！ここに来たってことは、ゲームをクリアした人ですね！'},{audio:'audio/p02.mp3?1',mood:'relaxed',text:'この像は、竹千代くん。のちの徳川家康さんの、子どものころの姿です。'},{audio:'audio/p03.mp3?1',mood:'relaxed',text:'竹千代くんは、八歳から十九歳まで、人質として駿府で暮らしていたんです。'},{audio:'audio/p04.mp3?1',mood:'happy',text:'そのころに学んだことが、のちに天下を取る力になったって言われてます。'},{audio:'audio/p05.mp3?1',mood:'surprised',text:'……あれ？ピヨ、何の話してましたっけ？'},{audio:'audio/p06.mp3?1',mood:'happy',text:'そうそう！家康さんは年をとってから、また駿府に戻ってきて、ここで最後の時を過ごしたんです。駿府城公園の像、見ましたよね！'},{audio:'audio/p07.mp3?1',mood:'happy',text:'今日は遊んでくれて、ありがとうございました！ピーピー！'}]};
function credits(n){return new Promise(r=>{const c=document.createElement('div');c.id='cred';
 c.innerHTML=`<div class="roll"><h2>失踪したAI技術者と、<br>銅像と、花火と。</h2><p class="end">― おしまい ―</p>
 <dl><dt>出演</dt><dd>梅子<br>十返舎一九AI（1019）<br>松太郎</dd><dt>案内</dt><dd>ユウマ<br>ピヨ</dd><dt>協力</dt><dd>駿府の銅像のみなさん<br>竹千代君／徳川家康公／弥次さん喜多さん</dd><dt>企画・制作</dt><dd>静岡ユウマ謎クラブ</dd></dl>
 <p>遊んでくれて、ありがとうございました！</p></div><div class="fin"><p class="big">THE END</p></div>
 <div class="btns"><a class="omk" href="omake.html">🎁 おまけのページへ</a><button class="lgb">📝 プレイの記録を送る</button><button class="bk">チャットに戻る</button></div>`;
 document.body.appendChild(c);lg('クリア','');c.querySelector('.bk').onclick=()=>{c.remove();r()};c.querySelector('.lgb').onclick=()=>sendLog();setTimeout(()=>c.classList.add('done'),17000)})}
async function omake(){if(!S.omk0){S.omk0=1;await say(['おまけがあります！','銅像やゆかりの場所にカメラを向けると、キャラクターが出てくるおまけです。','<a href="omake.html">🎁 おまけのページ（ブックマークしておけば、いつでも遊べます）</a>']);S.at=S.lines.length;save()}
}
function openSeikaAR(){if($('#sar').style.display==='block')return;const y=$('#sar'),v=$('#sar .v'),m=$('#sar .msg'),sub=$('#sar .sub');y.style.display='block';m.textContent='「十返舎一九生家跡伝承地」の柱と説明板を、正面から映してください';sub.textContent='';sub.style.display='none';sub.classList.remove('yu','pi');
 let ar=null;const end=()=>{ar&&ar.stop();ar=null;y.style.display='none'};$('#sar .close').onclick=end;
 let au=null,actx=null;if(1){au=new Audio(SEIKA.seq[0].audio||'');au.playsInline=true;au.muted=true;au.play().then(()=>{au.pause();au.currentTime=0;au.muted=false}).catch(()=>{au.muted=false});try{actx=new (window.AudioContext||window.webkitAudioContext)()}catch(e){}}
 import('./seika_ar2.js?v=1').then(async mod=>{ar=await mod.startSeikaAR2(v,{...SEIKA,audio:au,actx,onFound:()=>{m.textContent=''},onLine:(t,w)=>{sub.style.display='block';sub.textContent=(w==='yuma'?'ゆうま：':'一九：')+t;sub.classList.toggle('yu',w==='yuma')},onEnd:()=>{m.textContent='（もう一度見るときは、閉じてから開き直してください）'}})}).catch(e=>{console.log('seikaAR',e);m.textContent='カメラのARが使えないみたいです'})}
function openTakeAR(){if($('#sar').style.display==='block')return;const y=$('#sar'),v=$('#sar .v'),m=$('#sar .msg'),sub=$('#sar .sub');y.style.display='block';m.textContent='静岡駅前の「竹千代君像」を、正面から映してください';sub.textContent='';sub.style.display='none';sub.classList.remove('yu','pi');
 let ar=null;const end=()=>{ar&&ar.stop();ar=null;y.style.display='none'};$('#sar .close').onclick=end;
 let au=new Audio(TAKE.seq[0].audio||'');au.playsInline=true;au.muted=true;au.play().then(()=>{au.pause();au.currentTime=0;au.muted=false}).catch(()=>{au.muted=false});let actx=null;try{actx=new (window.AudioContext||window.webkitAudioContext)()}catch(e){}
 m.textContent='読み込み中…';
 import('./takechiyo_ar.js?v=4').then(async mod=>{ar=await mod.startTakechiyoAR(v,{...TAKE,audio:au,actx,fun:true,onFound:async()=>{m.textContent='';try{while(!ar)await wait(50);const fm=await import('./yaji_fun.js?v=3');await fm.startFun(ar,{AC:actx,script:fm.TAKEFUN,audioBase:'audio/take/fun/',GY:ar.ground,yH:0.85,pH:1.15,yX:-0.6,pX:0.62,Z:0.15,far:3,show:(w,t)=>{sub.style.display='block';sub.textContent=w+'：'+t;sub.classList.toggle('pi',w==='ピヨ')},onEnd:()=>{m.textContent='（もう一度見るときは、閉じてから開き直してください）'}})}catch(e){console.log('takefun',e)}},onLine:t=>{sub.style.display='block';sub.textContent='ピヨ：'+t;sub.classList.add('pi')},onEnd:()=>{m.textContent='（もう一度見るときは、閉じてから開き直してください）'}});if(m.textContent==='読み込み中…')m.textContent='静岡駅前の「竹千代君像」を、正面から映してください'}).catch(e=>{console.log('takeAR',e);m.textContent='カメラのARが使えないみたいです'})}
function openYajiAR(){return new Promise(async res=>{const y=$('#yar'),v=$('#yar .v');y.style.display='block';$('#yar .msg').textContent='弥次さん喜多さんの像を、正面から映してください';
 let ar=null,done=false;const end=()=>{if(done)return;done=true;ar&&ar.stop();y.style.display='none';$('#yar .snap').style.display='none';$('#yar .floor').style.display='';$('#yar .shot').style.display='none';const c=$('#yar .close');c.textContent='閉じる';c.classList.remove('next');res()};
 $('#yar .close').onclick=end;$('#yar .floor').onclick=()=>{ar&&ar.stop();ar=null;y.style.display='none';done=true;openAR().then(res)};
 try{const m=await import('./yaji_ar.js?v=7');ar=await m.startYajiAR(v,{keepStill:/omake/.test(location.search),onTap:ikTap,onFound:()=>{if(window._ikFound)return;window._ikFound=1;$('#yar .msg').textContent='……一九が、弥次さん喜多さんの真ん中に！';setTimeout(()=>{$('#yar .msg').textContent='一九の銅像が、建ちました！ 一九をタップしてみてください';ikSay('どうだ！ 真ん中が一番似合うだろ！');$('#yar .snap').style.display='block';$('#yar .floor').style.display='none';const c=$('#yar .close');if(!/omake/.test(location.search)){c.textContent='次へ ▶';c.classList.add('next')}if(/omake/.test(location.search)&&!window._yajiTalk){window._yajiTalk=1;setTimeout(async()=>{try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();const fm=await import('./yaji_fun.js?v=3');await fm.startFun(ar,{AC,fwSound,show:(w,t)=>{$('#yar .msg').textContent=w+'：'+t},onEnd:()=>{$('#yar .msg').textContent='一九・ユウマ・ピヨと記念撮影してみてください'}})}catch(e){console.log('fun',e);await voiceTalk(YV.omake,(w,t)=>{$('#yar .msg').textContent=(w==='ユウマ'?'ユウマ：':'一九：')+t})}window._yajiTalk=0},1500)}},5000)}});
 $('#yar .snap').onclick=()=>{if(!ar||!ar.snap)return;try{const u=ar.snap();const z=$('#yar .shot');z.querySelector('img').src=u;z.querySelector('a').href=u;z.style.display='flex';ikSay('おう、いい男に撮れたろ？')}catch(e){console.log('snap',e)}};
 $('#yar .shot .x').onclick=()=>{$('#yar .shot').style.display='none'}}
 catch(e){console.log('yajiAR',e);$('#yar .msg').textContent='カメラのARが使えないみたいです。下のボタンで床に建ててください'}})}
// スタートページの写真に小さな花火（一九と花火の伏線）
(function kvFw(){const kv=document.querySelector('.kv');if(!kv)return;const c=document.createElement('canvas');c.className='kvfw';kv.appendChild(c);const x=c.getContext('2d');let ps=[];
 const rs=()=>{c.width=kv.clientWidth;c.height=kv.clientHeight};rs();addEventListener('resize',rs);
 const burst=()=>{const W=c.width,H=c.height,cx=W*(.08+Math.random()*.5),cy=H*(.12+Math.random()*.25),h=[35,0,200,320][Math.random()*4|0],n=80,sp=W/250;
  for(let i=0;i<n;i++){const a=i/n*6.283,v=sp*(.5+Math.random()*.5);ps.push({x:cx,y:cy,vx:Math.cos(a)*v,vy:Math.sin(a)*v,l:95,h})}};
 setTimeout(burst,300);const iv=setInterval(()=>{if(!document.body.contains(kv)){clearInterval(iv);return}burst()},2600);
 (function f(){if(!document.body.contains(kv))return;x.clearRect(0,0,c.width,c.height);x.globalCompositeOperation='lighter';
  ps.forEach(p=>{p.x+=p.vx;p.y+=p.vy;p.vx*=.98;p.vy=p.vy*.98+.02;p.l--;x.fillStyle=`hsla(${p.h},95%,65%,${p.l/95})`;x.beginPath();x.arc(p.x,p.y,Math.max(1.2,c.width/400),0,6.283);x.fill()});ps=ps.filter(p=>p.l>0);requestAnimationFrame(f)})()})();
// --- おまけのページ（omake.html → index.html?omake） ---
if(/omake/.test(location.search)){(()=>{$('#start').style.display='none';const o=document.createElement('div');o.id='omkp';
 o.innerHTML=`<h1>🎁 おまけAR</h1><p>このページをブックマークしておけば、いつでも遊べます。場所に行って、カメラを向けてください（音が出ます）。</p>
 <div class="oc"><h2>① 弥次さん喜多さんの像</h2><p>2人の像を正面から。真ん中に一九の像が建ちます（記念撮影もできます）。<br><b>ゆうまとピヨが飛び出して、弥次さん喜多さんごっこ！最後はARの中だけで花火！</b></p><button data-k="y">カメラを向ける</button></div>
 <div class="oc"><h2>② 十返舎一九 生家跡伝承地</h2><p>柱と説明板を正面から。一九と、ユウマが話します。</p><a href="https://www.google.com/maps/search/?api=1&query=%E5%8D%81%E8%BF%94%E8%88%8E%E4%B8%80%E4%B9%9D%E7%94%9F%E5%AE%B6%E8%B7%A1%E4%BC%9D%E6%89%BF%E5%9C%B0" target="_blank" rel="noopener">地図</a><button data-k="s">カメラを向ける</button></div>
 <div class="oc"><h2>③ 静岡駅前の竹千代君像</h2><p>竹千代君像を正面から。ピヨとゆうまが出てきて、竹千代くんのお話！</p><button data-k="t">カメラを向ける</button></div>
 <p class="sm">静岡ユウマ謎クラブ</p>`;document.body.appendChild(o);
 o.querySelectorAll('button').forEach(b=>b.onclick=()=>{pon();({s:openSeikaAR,t:openTakeAR,y:()=>openYajiAR()})[b.dataset.k]()})})()}
// --- 起動 ---
function replay(){S.lines.forEach(([w,h,i,v])=>{add(w,h,{img:i||0,video:v||0,store:false})})}
if(S.step>0){$('#start').innerHTML='<div class="resume"><img src="img/icon.jpg" alt=""><p>おかえりなさい！<br>梅子とのチャットの続きから再開できます。</p><button id="go">続きから再開する</button><button id="reset">最初からやり直す</button></div>';
 $('#reset').onclick=()=>{if(confirm('最初からやり直しますか？今までの会話は消えます。')){localStorage.removeItem('umeko');localStorage.removeItem('umeko_admin');localStorage.removeItem('nv_seen');location.reload()}}}
$('#resetBtn').onclick=e=>{e.preventDefault();if(confirm('最初からやり直しますか？今までの会話は消えます。')){localStorage.removeItem('umeko');localStorage.removeItem('umeko_admin');localStorage.removeItem('nv_seen');location.reload()}};
document.querySelectorAll('.mode').forEach(b=>b.onclick=()=>{document.querySelectorAll('.mode').forEach(x=>x.classList.toggle('on',x===b));S.mode=b.dataset.m});
$('#hintBtn').onclick=e=>{e.preventDefault();hintNow()};
try{if(localStorage.getItem('umeko_big'))document.body.classList.add('big')}catch(e){}
$('#bigBtn').onclick=e=>{e.preventDefault();const on=document.body.classList.toggle('big');$('#bigBtn').textContent=on?'文字 小':'文字 大';try{on?localStorage.setItem('umeko_big','1'):localStorage.removeItem('umeko_big')}catch(e){};log.scrollTop=1e9};if(document.body.classList.contains('big'))$('#bigBtn').textContent='文字 小';setInterval(()=>{$('#hintBtn').style.display=S.mode==='hard'&&S.step>=1&&S.step<9&&!$('#start')?'':'none'},1000);
// オープニング：派手な演出で「送信」してから始まる
function opening(go){const o=document.createElement('div');o.id='op';o.innerHTML='<div class="ln">静岡の街の、どこかで——</div><div class="ln">助けを求める声が、届いています。</div><div class="ln">準備ができたら、送信。</div><div class="mk"><span>困ってるらしいですね。力になりますよ</span><button>送信</button></div><canvas></canvas>';document.body.appendChild(o);
 [...o.querySelectorAll('.ln,.mk')].forEach((e,i)=>setTimeout(()=>e.classList.add('in'),400+i*1100));
 o.querySelector('button').onclick=()=>{pon();try{navigator.vibrate&&navigator.vibrate([60,40,140])}catch(e){}o.classList.add('boom');
  const c=o.querySelector('canvas'),x=c.getContext('2d');c.width=innerWidth;c.height=innerHeight;const r=o.querySelector('button').getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;const ps=[];for(let i=0;i<160;i++){const a=Math.random()*6.283,v=3+Math.random()*9;ps.push({x:cx,y:cy,vx:Math.cos(a)*v,vy:Math.sin(a)*v,l:60+Math.random()*30,h:[350,40,190,130][i%4]})}
  let k=0;(function f(){k++;x.clearRect(0,0,c.width,c.height);x.globalCompositeOperation='lighter';x.strokeStyle=`rgba(255,255,255,${Math.max(0,1-k/40)})`;x.lineWidth=6;x.beginPath();x.arc(cx,cy,k*18,0,6.283);x.stroke();
   ps.forEach(p=>{p.x+=p.vx;p.y+=p.vy;p.vx*=.97;p.vy=p.vy*.97+.08;p.l--;x.fillStyle=`hsla(${p.h},95%,65%,${Math.max(0,p.l/90)})`;x.beginPath();x.arc(p.x,p.y,3,0,6.283);x.fill()});if(k<80)requestAnimationFrame(f)})();
  setTimeout(()=>{o.classList.add('out');setTimeout(()=>o.remove(),700);go()},1300)}}
function startGame(){if(window._sg)return;window._sg=1;{const da=localStorage.getItem('umeko_dbg_arrive');if(da){localStorage.removeItem('umeko_dbg_arrive');setTimeout(()=>arrive(da),1500)}}if(S.step>=6||S.adminShown)showAdmin();$('#start')&&$('#start').remove();if(S.step>0){replay();if(S.step>=1)startGeo()}story()}
$('#go').onclick=()=>{lg(S.step>0?'つづきから':'はじめから',S.mode==='hard'?'むずかしい':'かんたん');if(S.step>0)return startGame();$('#start').style.display='none';opening(startGame)};
// 管理者サイトの「チャットに戻る」からは、再開画面を出さずにそのままチャットへ
if(S.step>0&&/back/.test(location.search)){try{history.replaceState(null,'','index.html')}catch(e){}$('#go').click();addEventListener('pointerdown',()=>{try{if(typeof AC!=='undefined'&&AC&&AC.state==='suspended')AC.resume()}catch(e){}},{once:true})}
if(/debug=1/.test(location.search))localStorage.setItem('umeko_dbg','1');else localStorage.removeItem('umeko_dbg');
if(localStorage.getItem('umeko_dbg')){const d=document.createElement('div');d.id='dbg';for(const k in PLACES){const b=document.createElement('button');b.textContent=PLACES[k].name;b.onclick=()=>arrive(k);d.appendChild(b)}
 const nx=document.createElement('button');nx.textContent='⏭ 次へ';nx.style.background='#ffb3c1';nx.onclick=dbgNext;d.appendChild(nx);
 const J=[['▶ 家康公から',5],['▶ 弥次喜多から',7],['▶ 一九の像から',8]];
 for(const [t,n] of J){const j=document.createElement('button');j.textContent=t;j.style.background='#ffe7a8';j.onclick=()=>{localStorage.setItem('umeko',JSON.stringify({step:n,at:0,lines:[],hidden:{},stamp:1,ura:1,t3:1}));if(n>=7)localStorage.setItem('umeko_admin','1');else localStorage.removeItem('umeko_admin');if(n===7)localStorage.setItem('umeko_dbg_arrive','yajikita');location.reload()};d.appendChild(j)}
 const r=document.createElement('button');r.textContent='最初から';r.onclick=()=>{localStorage.clear();localStorage.setItem('umeko_dbg','1');location.reload()};d.appendChild(r);document.body.appendChild(d)}

// 画像の拡大：ページ自体は拡大させず、画像だけを指で拡大・移動する（閉じるボタンは常に同じ大きさ）
let zs=1,zx=0,zy=0;
function zApply(){const zi=$('#zoom img');zi.style.transform=`translate(${zx}px,${zy}px) scale(${zs})`}
function zClamp(){const zi=$('#zoom img'),w=zi.offsetWidth*zs,h=zi.offsetHeight*zs,W=innerWidth,H=innerHeight;
 const bx=Math.max(0,(w-W)/2),by=Math.max(0,(h-H)/2);zx=Math.min(bx,Math.max(-bx,zx));zy=Math.min(by,Math.max(-by,zy));if(zs<=1){zs=1;zx=0;zy=0}}
function zAt(ns,cx,cy){const ox=cx-innerWidth/2,oy=cy-innerHeight/2;zx=ox-(ox-zx)*ns/zs;zy=oy-(oy-zy)*ns/zs;zs=ns;zClamp();zApply()}
function openZoom(im){const z=$('#zoom'),zi=$('#zoom img');zs=1;zx=0;zy=0;zApply();zi.onerror=()=>{zi.onerror=null;zi.src=im.src};zi.src=im.dataset.full||im.src;z.style.display='flex';document.body.classList.add('zooming')}
function closeZoom(){$('#zoom').style.display='none';document.body.classList.remove('zooming');
 const m=document.querySelector('meta[name=viewport]'),c=m.content;m.content=c+',maximum-scale=1';setTimeout(()=>{m.content=c},300)}
$('#zoom button').onclick=e=>{e.stopPropagation();closeZoom()};
(()=>{const z=$('#zoom');let t0=null,d0=0,s0=1,lastTap=0,px=0,py=0,moved=false;
 const dist=t=>Math.hypot(t[0].clientX-t[1].clientX,t[0].clientY-t[1].clientY);
 z.addEventListener('touchstart',e=>{if(e.target.tagName==='BUTTON')return;e.preventDefault();moved=false;
  if(e.touches.length===2){d0=dist(e.touches);s0=zs;}else{px=e.touches[0].clientX;py=e.touches[0].clientY}},{passive:false});
 z.addEventListener('touchmove',e=>{e.preventDefault();moved=true;
  if(e.touches.length===2){const t=e.touches,cx=(t[0].clientX+t[1].clientX)/2,cy=(t[0].clientY+t[1].clientY)/2;zAt(Math.min(6,Math.max(1,s0*dist(t)/d0)),cx,cy)}
  else if(e.touches.length===1){const x=e.touches[0].clientX,y=e.touches[0].clientY;zx+=x-px;zy+=y-py;px=x;py=y;zClamp();zApply()}},{passive:false});
 z.addEventListener('touchend',e=>{if(e.target.tagName==='BUTTON')return;e.preventDefault();if(e.touches.length===1){px=e.touches[0].clientX;py=e.touches[0].clientY}
  if(!moved&&e.changedTouches.length===1&&e.touches.length===0){const now=Date.now(),t=e.changedTouches[0];if(now-lastTap<320){zAt(zs>1.2?1:2.8,t.clientX,t.clientY);lastTap=0}else lastTap=now}},{passive:false});
 ['gesturestart','gesturechange'].forEach(n=>z.addEventListener(n,e=>e.preventDefault()));
 z.addEventListener('wheel',e=>{e.preventDefault();zAt(Math.min(6,Math.max(1,zs*(e.deltaY<0?1.15:1/1.15))),e.clientX,e.clientY)},{passive:false});
 z.addEventListener('dblclick',e=>zAt(zs>1.2?1:2.8,e.clientX,e.clientY));})();

// 3分たっても進まないときに「次へ進む」を出す（つまずき救済）
(function stuck(){window._lastProg=window._lastProg||Date.now();const b=document.createElement('button');b.id='stuck';b.textContent='困ったら：次へ進む ▶';document.body.appendChild(b);
 b.onclick=()=>{b.style.display='none';window._lastProg=Date.now();try{dbgNext()}catch(e){}};
 setInterval(()=>{const busy=$('#cam').style.display==='block'||$('#yar').style.display==='block'||$('#sar').style.display==='block'||$('#zoom').style.display==='flex';
  const show=S.step>=1&&S.step<9&&!busy&&Date.now()-window._lastProg>180000;b.style.display=show?'block':'none'},5000)})();

// 記録をテキストにして渡す（共有→だめならダウンロード）
function logText(){const p=n=>String(n).padStart(2,'0'),f=t=>{const d=new Date(t);return p(d.getHours())+':'+p(d.getMinutes())+':'+p(d.getSeconds())};
 let t0=0;for(const e of LG)if(/はじめから/.test(e[2]))t0=e[0];if(!t0&&LG[0])t0=LG[0][0];
 const el=t=>{const s=Math.max(0,Math.round((t-t0)/1000));return '+'+Math.floor(s/60)+'分'+p(s%60)+'秒'};
 const L=['静岡ARG プレイの記録',new Date().toLocaleString('ja-JP'),'端末: '+navigator.userAgent,''];
 for(const e of LG){if(e[0]<t0)continue;L.push(f(e[0])+' '+el(e[0])+' [場面'+e[1]+'] '+e[2]+(e[3]?'：'+e[3]:''))}
 return L.join('\n')}
async function sendLog(){const txt=logText(),name='play_log_'+new Date().toISOString().slice(0,16).replace(/[-:T]/g,'')+'.txt';
 try{const file=new File([txt],name,{type:'text/plain'});if(navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file],title:'プレイの記録'});return}}catch(e){if(e&&e.name==='AbortError')return}
 try{if(navigator.share){await navigator.share({title:'プレイの記録',text:txt});return}}catch(e){if(e&&e.name==='AbortError')return}
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([txt],{type:'text/plain'}));a.download=name;document.body.appendChild(a);a.click();a.remove();try{navigator.clipboard.writeText(txt)}catch(e){}}
window.sendLog=sendLog;window.logText=logText;
if(/[?&]log\b/.test(location.search)){const o=document.createElement('div');o.style.cssText='position:fixed;inset:0;z-index:99;background:#fff;overflow:auto;padding:12px;font:13px/1.6 sans-serif';o.innerHTML='<button id="lgS" style="font-size:16px;padding:8px 14px">📝 記録を送る</button> <button id="lgX" style="font-size:16px;padding:8px 14px">閉じる</button><pre style="white-space:pre-wrap"></pre>';o.querySelector('pre').textContent=logText();document.body.appendChild(o);o.querySelector('#lgS').onclick=sendLog;o.querySelector('#lgX').onclick=()=>o.remove()}

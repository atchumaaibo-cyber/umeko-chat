// おまけ③ 弥次喜多 ふざけ版：一九の像の両側に二足ユウマとピヨが出てきて掛け合い、最後はARの中だけで花火
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {VRMLoaderPlugin,VRMUtils} from './lib/vrm/three-vrm.module.min.js';

const wait=ms=>new Promise(r=>setTimeout(r,ms));

// 台本（あっちOK 2026-12-31 ふざけ版 v3）
export const FUN=[
 {who:'一九',id:'g01',text:'おい！また来たのか！……って、なんだお前ら！',ikku:'shake',mark:['ikku','💢']},
 {who:'ゆうま',id:'g02',text:'はーい！呼ばれてないけど飛び出て、ゆうまだよ！',enter:'yuma',y:'wave',yf:'happy'},
 {who:'ピヨ',id:'g03',text:'ピーッ！ピヨも来ちゃった！駅前の竹千代くんのところから、走ってきたよ！',enter:'piyo',p:'surprised>happy',pm:'hop'},
 {who:'ゆうま',id:'g04',text:'あっ、ピヨ！今日はここで、弥次さん喜多さんごっこしない？',y:'talk',yf:'happy',look:'piyo'},
 {who:'ピヨ',id:'g05',text:'やる！ピヨが喜多さん！ゆうまが弥次さん！',p:'happy',pm:'hop',mark:['piyo','✨']},
 {who:'ゆうま',id:'g06',text:'弥次さん喜多さんはね、五右衛門風呂に下駄をはいたまま入って、お風呂の底をぬいちゃったんだよ！',y:'surprised',yf:'surprised'},
 {who:'ピヨ',id:'g07',text:'お風呂で下駄！？ピヨでも、それはしないよ！',p:'surprised',mark:['piyo','❗']},
 {who:'ゆうま',id:'g08',text:'静岡の丸子では、とろろ汁のお店で、お店の夫婦がけんかを始めて……二人とも食べそこねちゃったんだ。',y:'yareyare'},
 {who:'ピヨ',id:'g09',text:'えー！とろろ汁、食べたかった……ぐすん。',p:'sad',pm:'slump',mark:['piyo','💧']},
 {who:'ゆうま',id:'g10',text:'旅は、思いどおりにいかないものだよね。',y:'shrug'},
 {who:'ピヨ',id:'g11',text:'でも、一九さんの像も建って、今日はお祝いだね！花火、打ち上げちゃおう！',p:'happy',pm:'hop',mark:['piyo','🎆']},
 {who:'ゆうま',id:'g12',text:'ピヨ、ダメだよ！',y:'iyaiya',yf:'angry',mark:['yuma','💢']},
 {who:'ゆうま',id:'g13',text:'公園で、勝手に花火をしちゃいけないんだ。打ち上げ花火には、許可や届け出がいるんだよ。',y:'yareyare'},
 {who:'ピヨ',id:'g14',text:'えっ！そうなの！？',p:'surprised',mark:['piyo','❓']},
 {who:'ゆうま',id:'g15',text:'一九さんのお葬式の花火は、昔の言い伝えのお話。みなさんも、まねしないでくださいね。',y:'talk'},
 {who:'ピヨ',id:'g16',text:'はーい……。花火、見たかったなぁ……。',p:'sad',pm:'slump',mark:['piyo','💧']},
 {who:'ゆうま',id:'g17',text:'……あっ！ARの中なら、だいじょうぶ！',y:'surprised',yf:'happy',mark:['yuma','💡']},
 {who:'ピヨ',id:'g18',text:'ほんと！？じゃあ、ARの中でだけ、花火あげちゃおう！',p:'happy',pm:'hop',mark:['piyo','✨']},
 {who:'ゆうま',id:'g19',text:'たーまやー！',y:'moonwalk',yf:'happy',fw:1,pm:'clap',p:'happy'},
 {who:'ピヨ',id:'g20',text:'ピーピー！最後は、みなさんも一九さんと記念撮影してくださいね！',y:'guitar',yf:'happy',p:'happy',pm:'hop'},
];

export const TAKEFUN=[
 {who:'ピヨ',id:'t01',text:'ピーッ！ピヨだよ！ここは静岡駅前、竹千代くんの像！',enter:'piyo',p:'happy',pm:'hop'},
 {who:'ゆうま',id:'t02',text:'呼ばれてないけど飛び出て、ゆうまだよ！',enter:'yuma',yf:'happy'},
 {who:'ピヨ',id:'t03',text:'ゆうま、ここにも来たの！？',p:'surprised',mark:['piyo','❗']},
 {who:'ゆうま',id:'t04',text:'ピヨだけだと、話が途中でどこかに行っちゃうからね……。',y:'yareyare',look:'piyo'},
 {who:'ピヨ',id:'t05',text:'そんなことないもん！……えっと、何の話だっけ？',p:'angry>relaxed',mark:['piyo','💢']},
 {who:'ゆうま',id:'t06',text:'ほらね。',y:'shrug',look:'piyo'},
 {who:'ゆうま',id:'t07',text:'竹千代くんは、のちの徳川家康さん。八歳から十九歳まで、人質として駿府で暮らしてたんだ。',y:'talk',yf:null},
 {who:'ピヨ',id:'t08',text:'人質……。おうちに帰れなかったんだ……。',p:'sad',pm:'slump',mark:['piyo','💧']},
 {who:'ゆうま',id:'t09',text:'しかもその前、六歳のときには、今川家に向かう途中でだまされて、尾張の織田家に連れていかれちゃったんだよ。',y:'talk',yf:'sad'},
 {who:'ピヨ',id:'t10',text:'えーっ！？竹千代くん、苦労しすぎ！',p:'surprised',mark:['piyo','❗']},
 {who:'ゆうま',id:'t11',text:'でも駿府では、お寺のえらいお坊さんから、勉強を教わったって言われてるんだ。',y:'happy',yf:'happy'},
 {who:'ゆうま',id:'t12',text:'安倍川の河原で、子どもたちの石合戦を見て、「人数の少ない方が勝つ」って言い当てた、っていうお話もあるよ。',y:'surprised',yf:'surprised'},
 {who:'ピヨ',id:'t13',text:'少ない方が！？じゃあ、ピヨとゆうまの二人でも勝てる！？',p:'surprised>happy',pm:'hop',mark:['piyo','✨']},
 {who:'ゆうま',id:'t14',text:'石を投げるのはダメ！ここ、駅前だよ！',y:'iyaiya',yf:'angry',mark:['yuma','💢']},
 {who:'ピヨ',id:'t15',text:'はーい……。',p:'sad',pm:'slump',mark:['piyo','💧']},
 {who:'ゆうま',id:'t16',text:'竹千代くんは、子どものころから鷹が大好きだったんだって。',y:'talk',yf:'happy'},
 {who:'ピヨ',id:'t17',text:'鷹！？ピヨと同じ鳥の仲間だ！',p:'happy',pm:'hop',mark:['piyo','✨']},
 {who:'ゆうま',id:'t18',text:'ピヨは、名前だけでしょ。',y:'shrug',yf:null,look:'piyo'},
 {who:'ゆうま',id:'t19',text:'駿府城公園の家康公の像、手に鷹がとまってたの、気づきましたか？',y:'wave',yf:'happy',look:'front'},
 {who:'ピヨ',id:'t20',text:'最後は、みなさんも竹千代くんと記念に写真を撮ってくださいね！ピーピー！',y:'happy',p:'happy',pm:'hop'},
];

export async function startFun(ar,{AC,show,fwSound,audioBase='audio/yaji/fun/',onEnd,script=FUN,GY=-0.33,yH=0.28,pH=0.36,yX=-0.2,pX=0.21,Z=0.24,far=1.2}){
  const {anchor,frames}=ar;const ik=ar.ik||{};const U=pH/0.36;
  const ld=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);ld.register(p=>new VRMLoaderPlugin(p));
  // --- ユウマ（二足が無ければ四足） ---
  let yg;try{yg=await ld.loadAsync('model/yuma_biped.glb?v=1')}catch(e){yg=await ld.loadAsync('model/yuma.glb?v=2')}
  const yu=yg.scene;yu.updateMatrixWorld(true);const yb=new THREE.Box3().setFromObject(yu,true),ys=yb.getSize(new THREE.Vector3());
  const ysc=yH/ys.y;yu.scale.setScalar(ysc);const yY=GY-yb.min.y*ysc;const yHome=new THREE.Vector3(yX,yY,Z);yu.position.set(-far,yY,Z);yu.rotation.y=0.35;yu.visible=false;
  yu.traverse(o=>{o.frustumCulled=false});anchor.group.add(yu);
  const mix=new THREE.AnimationMixer(yu);const clips={};for(const c of yg.animations)clips[c.name.toLowerCase()]=c;
  const ALIAS={talk:['talk','idle'],wave:['wave','happy'],yareyare:['yareyare','shrug','idle'],shrug:['shrug','yareyare','idle'],iyaiya:['iyaiya','irat','angry','look'],angry:['angry','irat'],surprised:['surprised','jump'],moonwalk:['moonwalk','run','jump'],guitar:['guitar','happy'],idle:['idle'],run:['walk','run','jump'],happy:['happy','jump']};
  let cur=null;
  function act(n,once){const names=ALIAS[n]||[n];let c=null;for(const k of names){if(clips[k]){c=clips[k];break}}if(!c)return;
    const a=mix.clipAction(c);if(cur===a)return;a.reset();a.setLoop(once?THREE.LoopOnce:THREE.LoopRepeat);a.clampWhenFinished=!!once;a.play();if(cur)a.crossFadeFrom(cur,0.25,false);cur=a;
    if(once){const back=()=>{mix.removeEventListener('finished',back);if(cur===a)act('idle')};mix.addEventListener('finished',back)}}
  const morphs=[];yu.traverse(o=>{if(o.morphTargetDictionary)morphs.push(o)});
  const setM=(name,v)=>{for(const o of morphs){const i=o.morphTargetDictionary[name];if(i!==undefined)o.morphTargetInfluences[i]=v}};
  let yFace=null,yFaceWas=false,yTalkWas=false,yMoon=false;
  const YP={happy:{brow_up:0.5,mouth_e:0.8,mouth_smile:1},surprised:{brow_up:1,eye_wide:1,mouth_o:1},angry:{brow_angry:1,eye_narrow:0.9,mouth_frown:1},sad:{brow_sad:0.9,eye_narrow:0.35,mouth_frown:1},irat:{brow_angry:0.8,eye_narrow:0.6,mouth_frown:0.8}};
  // --- ピヨ（VRM） ---
  const pg=await ld.loadAsync('model/piyo.vrm?v=1');const vrm=pg.userData.vrm;VRMUtils.rotateVRM0(vrm);
  const pv=vrm.scene;pv.traverse(o=>{o.frustumCulled=false});const pS=pH/1.6;pv.scale.setScalar(pS);
  const pHome=new THREE.Vector3(pX,GY,Z);pv.position.set(far,GY,Z);pv.rotation.y=-0.35;pv.visible=false;anchor.group.add(pv);
  const H=vrm.humanoid,bone=n=>H.getNormalizedBoneNode(n),E=vrm.expressionManager;
  const la=bone('leftUpperArm'),ra=bone('rightUpperArm'),ll=bone('leftLowerArm'),rl=bone('rightLowerArm');
  let pMood='happy',pMove=null,pMoveT=0;
  // --- 頭の上のマーク ---
  const marks=[];
  function mark(who,em){const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');g.font='96px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(em,64,70);
    const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthTest:false}));sp.scale.setScalar(0.09*U);sp.renderOrder=10;
    const base=who==='ikku'?new THREE.Vector3(0.1,0.32,0.15):who==='yuma'?new THREE.Vector3(yu.position.x+0.07*U,GY+yH+0.05*U,Z):new THREE.Vector3(pv.position.x+0.06*U,GY+pH*1.1,Z);
    sp.position.copy(base);anchor.group.add(sp);marks.push({sp,t0:performance.now(),base})}
  // --- ARの中だけの花火 ---
  const bursts=[];let _dot=null;const dot=()=>{if(_dot)return _dot;const c=document.createElement('canvas');c.width=c.height=32;const g=c.getContext('2d'),gr=g.createRadialGradient(16,16,0,16,16,16);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.35,'rgba(255,255,255,.8)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,32,32);return _dot=new THREE.CanvasTexture(c)};
  function burst(){const n=200,pos=new Float32Array(n*3),vel=[],col=new Float32Array(n*3);const cx=(Math.random()-.5)*0.8,cy=0.22+Math.random()*0.25,cz=-0.1;
    const hue=[0.08,0.0,0.55,0.85,0.15][Math.random()*5|0];const cl=new THREE.Color().setHSL(hue,1,0.62);
    for(let i=0;i<n;i++){pos.set([cx,cy,cz],i*3);const u=Math.random()*2-1,a=Math.random()*6.283,r=Math.sqrt(1-u*u),sp=0.26+Math.random()*0.1;vel.push(new THREE.Vector3(r*Math.cos(a)*sp,u*sp,r*Math.sin(a)*sp*0.4));col.set([cl.r,cl.g,cl.b],i*3)}
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(pos,3));geo.setAttribute('color',new THREE.BufferAttribute(col,3));
    const m=new THREE.PointsMaterial({map:dot(),size:9,sizeAttenuation:false,vertexColors:true,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false});const pts=new THREE.Points(geo,m);pts.renderOrder=11;anchor.group.add(pts);
    bursts.push({pts,vel,t0:performance.now()});try{fwSound&&fwSound(Math.random()<.4?'big':'small')}catch(e){}}
  let fwOn=false;async function fireworks(){fwOn=true;for(let i=0;i<14&&fwOn;i++){burst();await wait(450+Math.random()*450)}}
  // --- 声と口パク ---
  let an=null,abuf=null,talking=null;
  async function voice(id,text){try{if(AC.state==='suspended')await AC.resume();const r=await fetch(audioBase+id+'.mp3?2');if(!r.ok)throw 0;const b=await AC.decodeAudioData(await r.arrayBuffer());
      return await new Promise(res=>{const s=AC.createBufferSource();s.buffer=b;an=AC.createAnalyser();an.fftSize=512;abuf=new Uint8Array(512);s.connect(an);an.connect(AC.destination);s.onended=()=>setTimeout(res,250);s.start()})}
    catch(e){an=null;await wait(900+text.length*110)}}
  // --- 毎フレーム ---
  const clock=new THREE.Clock();let yIn=0,pIn=0,yLook=null;
  frames.push(t=>{const dt=clock.getDelta(),now=performance.now();mix.update(dt);
    // 登場（走ってくる）
    if(yu.visible&&yIn<1){yIn=Math.min(1,yIn+dt/1.1);yu.position.x=-far+(yHome.x+far)*(1-Math.pow(1-yIn,2));if(yIn>=1)act('wave',true)}
    if(pv.visible&&pIn<1){pIn=Math.min(1,pIn+dt/1.1);pv.position.x=far+(pHome.x-far)*(1-Math.pow(1-pIn,2));pv.position.y=GY+Math.abs(Math.sin(now/90))*0.02*U*(1-pIn)}
    if(yLook)yu.rotation.y+=((yLook==='piyo'?1.2:0.35)-yu.rotation.y)*0.08;
    // 口パクの大きさ
    let lv=0;if(an&&talking){an.getByteTimeDomainData(abuf);let q=0;for(const v of abuf){const d=(v-128)/128;q+=d*d}lv=Math.min(1,Math.max(0,(Math.sqrt(q/abuf.length)-0.02)*6))}
    const vs=['a','i','u','e','o'],w=Math.floor(now/120)%5;
    // ユウマの顔
    if(morphs.length){const P=YP[yFace]||null;const keys=new Set();Object.values(YP).forEach(o=>Object.keys(o).forEach(k=>keys.add(k)));
      if(P||yFaceWas){keys.forEach(k=>setM(k,P&&P[k]?P[k]:0));yFaceWas=!!P}
      if(talking==='ゆうま'){vs.forEach((v,i)=>setM('mouth_'+v,i===w?lv:0));setM('mouth_open',0)}else if(yTalkWas){vs.forEach(v=>setM('mouth_'+v,0))}yTalkWas=talking==='ゆうま'}
    if(yMoon){yu.position.x=yHome.x+Math.sin(now/900)*0.06*U}
    // ピヨ
    if(pv.visible){const sp=bone('spine'),hd=bone('head');let lz=-1.2,rz=1.2,lly=0,rly=0,dy=0,sx=0;
      if(pMove==='hop'){const k=(now-pMoveT)/1000;if(k<1.2)dy=Math.abs(Math.sin(k*Math.PI*2.5))*0.035*U*(1-k/1.2);lz=-0.6;rz=0.6}
      if(pMove==='clap'){lz=-0.5;rz=0.5;lly=-1.3+Math.sin(now/110)*0.35;rly=1.3-Math.sin(now/110)*0.35;dy=Math.abs(Math.sin(now/220))*0.015*U}
      if(pMove==='slump'){sx=0.25;lz=-1.35;rz=1.35}
      if(la)la.rotation.z=lz;if(ra)ra.rotation.z=rz+(talking==='ピヨ'&&!pMove?-Math.max(0,Math.sin(now/450))*0.4:0);if(ll)ll.rotation.y=lly;if(rl)rl.rotation.y=rly;
      if(sp){sp.rotation.x=sx+Math.sin(t*0.9)*0.02;sp.rotation.z=Math.sin(t*1.2)*0.03}if(hd){hd.rotation.y=Math.sin(t*0.7)*0.12;hd.rotation.x=sx*0.6}
      if(pIn>=1)pv.position.y=GY+dy;
      if(E){vs.forEach((v,i)=>E.setValue(['aa','ih','ou','ee','oh'][i],talking==='ピヨ'&&i===w?lv*0.9:0));['happy','surprised','sad','angry','relaxed'].forEach(m=>E.setValue(m,m===pMood?0.75:0));E.setValue('blink',pMood==='happy'||(now%4200)>130?0:1)}
      vrm.update(dt)}
    // マーク（ふわっと上がって消える）
    for(let i=marks.length-1;i>=0;i--){const m=marks[i],k=(now-m.t0)/1600;if(k>=1){anchor.group.remove(m.sp);marks.splice(i,1);continue}
      m.sp.position.y=m.base.y+k*0.05*U;m.sp.material.opacity=k<0.15?k/0.15:1-Math.max(0,(k-0.6)/0.4);m.sp.scale.setScalar(0.09*U*(k<0.15?0.5+k/0.3:1))}
    // 花火
    for(let i=bursts.length-1;i>=0;i--){const b=bursts[i],k=(now-b.t0)/1000;if(k>1.8){anchor.group.remove(b.pts);b.pts.geometry.dispose();bursts.splice(i,1);continue}
      const pa=b.pts.geometry.attributes.position;for(let j=0;j<b.vel.length;j++){const v=b.vel[j];pa.array[j*3]+=v.x*dt;pa.array[j*3+1]+=v.y*dt;pa.array[j*3+2]+=v.z*dt;v.multiplyScalar(0.965);v.y-=0.12*dt}
      pa.needsUpdate=true;b.pts.material.opacity=1-Math.max(0,(k-0.9)/0.9)}
  });
  act('idle');
  // --- 台本を流す ---
  ik.still=true;
  for(const L of script){
    if(L.enter==='yuma'){yu.visible=true;act('run')}
    if(L.enter==='piyo'){pv.visible=true}
    if(L.ikku==='shake')ik.shake=1;if(L.who==='一九'||L.who==='ゆうま'){}if(L.ikku==='hop')ik.hop=1;
    if(L.mark)mark(L.mark[0],L.mark[1]);
    if(L.y&&!L.enter){act(L.y,!['talk','moonwalk'].includes(L.y));yMoon=L.y==='moonwalk';if(!yMoon)yu.position.x=yHome.x}
    if(L.yf!==undefined)yFace=L.yf||null;
    if(L.look)yLook=L.look;else if(L.who==='ピヨ')yLook='piyo';else yLook='front';
    if(L.p){const [a,b]=L.p.split('>');pMood=a;if(b)setTimeout(()=>{pMood=b},900)}
    if(L.pm){pMove=L.pm;pMoveT=performance.now();if(L.pm==='hop')setTimeout(()=>{if(pMove==='hop')pMove=null},1300)}else if(pMove!=='clap')pMove=null;
    if(L.fw)fireworks();
    talking=L.who;show(L.who,L.text);await voice(L.id,L.text);talking=null;
    if(L.y==='moonwalk')await wait(2500);
    await wait(250)}
  await wait(3000);fwOn=false;pMove='hop';pMoveT=performance.now();act('wave',true);
  onEnd&&onEnd();
  return {stop(){fwOn=false}};
}

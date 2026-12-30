// 【試作・生きてる感】おまけ：十返舎一九生家跡伝承地の柱を映すと、2Dの一九が出てきて、「ユウマ、ヘルプ！」で3Dのユウマが説明する（MindAR＋three.js）
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {MindARThree} from './lib/mindar/mindar-image-three.prod.js';
const IMW=918,IMH=960;
export async function startSeikaARAlive(container,{imgs,seq,audio,actx,onFound,onLine,onEnd}={}){
  const mind=new MindARThree({container,imageTargetSrc:'ar/seika.mind?v=1',uiScanning:'no',uiLoading:'no',filterMinCF:0.0001,filterBeta:0.001,missTolerance:30});
  const {renderer,scene,camera}=mind;
  scene.add(new THREE.HemisphereLight(0xffffff,0x666666,2.4));const dl=new THREE.DirectionalLight(0xffffff,2);dl.position.set(.5,1,2);scene.add(dl);
  const anchor=mind.addAnchor(0);
  // 一九（2Dの立ち絵）
  const ld=new THREE.TextureLoader();const tx=await Promise.all([...imgs,'img/seika_odoroku.png?1','img/seika_warau.png?1'].map(u=>ld.loadAsync(u)));tx.forEach(t=>t.colorSpace=THREE.SRGBColorSpace);
  const H=0.72,W=H*tx[0].image.width/tx[0].image.height;
  const mat=new THREE.MeshBasicMaterial({map:tx[0],transparent:true,alphaTest:0.05,side:THREE.DoubleSide});
  const pl=new THREE.Mesh(new THREE.PlaneGeometry(W,H),mat);
  const bx=(300-IMW/2)/IMW,by=(IMH/2-IMH)/IMW;pl.position.set(0,H/2,0);
  const ik=new THREE.Group();ik.position.set(bx,by,0.15);ik.visible=false;ik.add(pl);anchor.group.add(ik);
  // 足元の影（ぼかした楕円）
  {const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),gr=g.createRadialGradient(64,64,4,64,64,62);gr.addColorStop(0,'rgba(0,0,0,.55)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(0,0,128,128);
   const sh=new THREE.Mesh(new THREE.PlaneGeometry(W*1.1,W*0.35),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthWrite:false}));sh.rotation.x=-1.25;sh.position.set(0,0.005,0.02);ik.add(sh);ik.userData.sh=sh}
  // まわりの明るさ・色を、カメラの映像から拾う
  const vid=()=>container.querySelector('video');const sc=document.createElement('canvas');sc.width=sc.height=16;const sg=sc.getContext('2d',{willReadFrequently:true});let tint=new THREE.Color(1,1,1),tgt=new THREE.Color(1,1,1),lastS=0;
  function sample(now){if(now-lastS<400)return;lastS=now;const v=vid();if(!v||!v.videoWidth)return;try{sg.drawImage(v,0,0,16,16);const d=sg.getImageData(0,0,16,16).data;let r=0,g=0,b=0;for(let i=0;i<d.length;i+=4){r+=d[i];g+=d[i+1];b+=d[i+2]}const n=d.length/4;r/=n*255;g/=n*255;b/=n*255;const L=(r+g+b)/3,k=Math.min(1.15,Math.max(.55,.45+L*1.1));
    tgt.setRGB(Math.min(1.1,k*(0.85+0.3*r/(L+.01)*0.5)),Math.min(1.1,k*(0.85+0.3*g/(L+.01)*0.5)),Math.min(1.1,k*(0.85+0.3*b/(L+.01)*0.5)))}catch(e){}}
  // ユウマ（3D・口の形状キーつき）
  const g=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync('model/yuma.glb?v=1');
  const yu=g.scene;yu.updateMatrixWorld(true);const bb=new THREE.Box3().setFromObject(yu,true),sz=bb.getSize(new THREE.Vector3());
  const ys=0.36/sz.y;yu.scale.setScalar(ys);yu.position.set(bx+W/2+0.2,by+0.1-bb.min.y*ys,0.12);yu.rotation.y=-0.5;yu.visible=false;anchor.group.add(yu);
  const mix=new THREE.AnimationMixer(yu);const clip=n=>g.animations.find(a=>a.name===n);
  const play=(n,once)=>{const c=clip(n);if(!c)return;mix.stopAllAction();const a=mix.clipAction(c);if(once){a.setLoop(THREE.LoopOnce);a.clampWhenFinished=true}a.reset().play();return a};
  const MOUTH=[],EYES=[];yu.traverse(o=>{if(!o.morphTargetDictionary)return;if('mouth_a' in o.morphTargetDictionary)MOUTH.push(o);if('blink' in o.morphTargetDictionary)EYES.push(o)});
  const steps=MOUTH.length?[1,2,3,4,5].map(k=>MOUTH[0].morphTargetDictionary['mouth_a_step_'+k]).concat([MOUTH[0].morphTargetDictionary.mouth_a]):[];
  function yMouth(v){for(const m of MOUTH){const w=m.morphTargetInfluences;steps.forEach(i=>w[i]=0);if(v>0.02){const f=v*steps.length,i=Math.min(steps.length-1,Math.floor(f));w[steps[i]]=1}}}
  // 声：1本の Audio を使い回す（ボタンで準備済み）
  let an=null,buf=null;const au=audio;
  function hook(){if(an||!au)return;try{const AC=window.AudioContext||window.webkitAudioContext,ac=actx||new AC(),src=ac.createMediaElementSource(au);an=ac.createAnalyser();an.fftSize=512;buf=new Uint8Array(an.fftSize);src.connect(an);an.connect(ac.destination);ac.resume()}catch(e){an=null}}
  let cur=null,segT0=0,lvl=0,shown=false,yuIn=false,yuT0=0,done=false;
  async function run(){hook();
    for(const s of seq){cur=s;onLine&&onLine(s.text,s.who);
      if(s.who==='yuma'&&!yuIn){yuIn=true;yuT0=performance.now();yu.visible=true;play('jump',true);setTimeout(()=>play('idle'),900);await new Promise(r=>setTimeout(r,700))}
      segT0=performance.now();
      if(au&&s.audio){au.src=s.audio;await new Promise(r=>{au.onended=r;au.onerror=r;au.play().catch(r)})}
      else await new Promise(r=>setTimeout(r,Math.max(1800,s.text.length*170)));
      await new Promise(r=>setTimeout(r,350))}
    cur=null;done=true;if(yuIn)play('happy');onEnd&&onEnd()}
  anchor.onTargetFound=()=>{ik.visible=true;pl.visible=true;if(!shown){shown=true;onFound&&onFound();run()}};
  await mind.start();
  const clock=new THREE.Clock(),t0=performance.now();
  renderer.setAnimationLoop(()=>{const dt=clock.getDelta(),now=performance.now(),t=(now-t0)/1000;if(shown)anchor.group.visible=true;
    mix.update(dt);
    if(shown){if(!window._ikT0)window._ikT0=now;const te=(now-window._ikT0)/1000;
      // 登場：柱の陰から横にすっと出てくる（0.9秒）
      const k=Math.min(1,te/0.9),e=1-Math.pow(1-k,3);ik.position.x=bx-0.28*(1-e);mat.opacity=e;mat.transparent=true;
      // 呼吸・体の揺れ・しゃべると少し弾む
      const br=Math.sin(te*2.1),sw=Math.sin(te*0.9);pl.scale.set(1-0.006*br,1+0.012*br+0.02*lvl,1);pl.position.y=H/2*pl.scale.y+0.006*lvl*Math.sin(te*18);pl.rotation.z=0.018*sw+0.03*lvl*Math.sin(te*7);
      // こっちを向く（カメラの方へ少し体をひねる）
      const cp=new THREE.Vector3();camera.getWorldPosition(cp);ik.worldToLocal(cp);const lis=cur&&cur.who==='yuma';pl.rotation.y=Math.max(-.5,Math.min(.5,Math.atan2(cp.x,cp.z)))*0.7+(lis?0.35:0);if(lis)pl.rotation.x=0.04*Math.max(0,Math.sin(te*3));else pl.rotation.x=0;
      // 影は呼吸に合わせて少し伸び縮み
      ik.userData.sh.scale.set(1+0.03*br,1,1);ik.userData.sh.material.opacity=0.9*e;
      sample(now);tint.lerp(tgt,0.08);mat.color.copy(tint)}
    if(yuIn){const k=Math.min(1,(now-yuT0)/500);yu.scale.setScalar(ys*(0.1+0.9*(1-Math.pow(1-k,3))))}
    let open=0;
    if(cur&&cur.audio&&an){an.getByteTimeDomainData(buf);let s=0;for(const v of buf){const d=(v-128)/128;s+=d*d}const r=Math.sqrt(s/buf.length);open=Math.min(1,Math.max(0,(r-0.02)*6))}
    else if(cur){open=(Math.sin(now/70)+1)/2*(Math.floor(now/400)%4?1:0)}
    lvl=open>lvl?open:lvl*0.82;
    const ikk=cur&&cur.who==='ikku',yy=cur&&cur.who==='yuma';
    const si=cur?seq.indexOf(cur):-1,ct=(now-segT0)/1000;
    // 表情：「おっ」と「ユウマ、ヘルプ！」は驚く、最後の「楽しんでいけよ！」と終わった後は笑う、ユウマの「すごいです」でも笑う
    let m=ikk&&lvl>0.25&&tx[1]?tx[1]:tx[0];
    if(si===0&&ct<0.7)m=tx[2];
    if(si===2&&ct>1.6)m=tx[2];
    if(cur&&/楽しんでいけよ/.test(cur.text)&&ct>2.2)m=tx[3];
    if(cur&&cur.who==='yuma'&&/すごい/.test(cur.text)&&ct>1.5)m=tx[3];
    if(done&&(now-segT0)<6000)m=tx[3];if(mat.map!==m){mat.map=m;mat.needsUpdate=true}
    yMouth(yy?lvl:0);
    const bl=(now%3800)<120?1:0;for(const e of EYES)e.morphTargetInfluences[e.morphTargetDictionary.blink]=bl;
    renderer.render(scene,camera)});
  return {stop(){renderer.setAnimationLoop(null);try{au&&au.pause()}catch(e){}try{mind.stop()}catch(e){}container.innerHTML=''}};
}

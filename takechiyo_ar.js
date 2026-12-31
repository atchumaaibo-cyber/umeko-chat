// おまけ：静岡駅前の竹千代君像を映すと、3Dのピヨ（VRM）が出てきて説明する（MindAR＋three.js＋three-vrm）
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {VRMLoaderPlugin,VRMUtils} from './lib/vrm/three-vrm.module.min.js';
import {MindARThree} from './lib/mindar/mindar-image-three.prod.js';
const IMW=332,IMH=900;   // 読み取り写真の大きさ（2026-12-30 現地で撮った正面）
export async function startTakechiyoAR(container,{seq,audio,actx,onFound,onLine,onEnd,fun}={}){
  const mind=new MindARThree({container,imageTargetSrc:'ar/takechiyo.mind?v=2',uiScanning:'no',uiLoading:'no',filterMinCF:0.0001,filterBeta:0.001,missTolerance:30});
  const {renderer,scene,camera}=mind;
  scene.add(new THREE.HemisphereLight(0xffffff,0x888888,2.2));const dl=new THREE.DirectionalLight(0xffffff,1.8);dl.position.set(.5,1,2);scene.add(dl);
  const anchor=mind.addAnchor(0);
  const ld=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);ld.register(p=>new VRMLoaderPlugin(p));
  const g=await ld.loadAsync('model/piyo.vrm?v=1');const vrm=g.userData.vrm;VRMUtils.rotateVRM0(vrm);
  const pv=vrm.scene;pv.traverse(o=>{o.frustumCulled=false});
  // 身長160cm。像（台座込み）の写真の高さ≒1.6m とみて、写真の高さの約0.75倍
  const Hh=1.25,s=Hh/1.6;pv.scale.setScalar(s);
  const by=(IMH/2-IMH*0.73)/IMW;pv.position.set(0.62,by,0.15);pv.rotation.y=-0.4;pv.visible=false;if(!fun)anchor.group.add(pv);const frames=[];
  const H=vrm.humanoid,bone=n=>H.getNormalizedBoneNode(n),E=vrm.expressionManager;
  // 腕を下ろす（Tポーズ解除）
  const la=bone('leftUpperArm'),ra=bone('rightUpperArm');if(la)la.rotation.z=-1.2;if(ra)ra.rotation.z=1.2;
  let an=null,buf=null;const au=audio;
  function hook(){if(an||!au)return;try{const AC=window.AudioContext||window.webkitAudioContext,ac=actx||new AC(),src=ac.createMediaElementSource(au);an=ac.createAnalyser();an.fftSize=512;buf=new Uint8Array(an.fftSize);src.connect(an);an.connect(ac.destination);ac.resume()}catch(e){an=null}}
  let cur=null,shown=false,t0=0,lvl=0,mood='happy';
  async function run(){hook();
    for(const s of seq){cur=s;mood=s.mood||'happy';onLine&&onLine(s.text,'piyo');
      if(au&&s.audio){au.src=s.audio;await new Promise(r=>{au.onended=r;au.onerror=r;au.play().catch(r)})}
      else await new Promise(r=>setTimeout(r,Math.max(1800,s.text.length*170)));
      await new Promise(r=>setTimeout(r,300))}
    cur=null;mood='happy';onEnd&&onEnd()}
  anchor.onTargetFound=()=>{pv.visible=true;if(!shown){shown=true;t0=performance.now();onFound&&onFound();if(!fun)run()}};
  await mind.start();
  const clock=new THREE.Clock();
  renderer.setAnimationLoop(()=>{const dt=clock.getDelta(),now=performance.now(),t=now/1000;if(shown)anchor.group.visible=true;
    if(shown){const k=Math.min(1,(now-t0)/600);pv.scale.setScalar(s*(0.1+0.9*(1-Math.pow(1-k,3))));
      // 立ち姿のゆれと、話すときの手振り
      const sp=bone('spine');if(sp){sp.rotation.z=Math.sin(t*1.2)*0.03;sp.rotation.x=Math.sin(t*0.9)*0.02}
      const hd=bone('head');if(hd){hd.rotation.y=Math.sin(t*0.7)*0.12;hd.rotation.z=Math.sin(t*1.1)*0.05}
      if(ra)ra.rotation.z=1.2-(cur?Math.max(0,Math.sin(t*2.2))*0.5:0);const rl=bone('rightLowerArm');if(rl)rl.rotation.y=cur?0.6+Math.sin(t*2.2)*0.3:0;}
    let open=0;
    if(cur&&cur.audio&&an){an.getByteTimeDomainData(buf);let q=0;for(const v of buf){const d=(v-128)/128;q+=d*d}open=Math.min(1,Math.max(0,(Math.sqrt(q/buf.length)-0.02)*6))}
    else if(cur){open=(Math.sin(now/70)+1)/2*(Math.floor(now/400)%4?1:0)}
    lvl=open>lvl?open:lvl*0.8;
    if(E){const vs=['aa','ih','ou','ee','oh'],w=Math.floor(now/120)%5;vs.forEach((v,i)=>E.setValue(v,i===w?lvl*0.9:0));
      ['happy','surprised','sad','angry','relaxed'].forEach(m=>E.setValue(m,m===mood?0.6:0));E.setValue('blink',(now%4200)<130?1:0)}
    if(!fun)vrm.update(dt);for(const f of frames)f(t);renderer.render(scene,camera)});
  const ground=by;return {anchor,frames,ground,stop(){renderer.setAnimationLoop(null);try{au&&au.pause()}catch(e){}try{mind.stop()}catch(e){}container.innerHTML=''}};
}

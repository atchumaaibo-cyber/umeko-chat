// おまけ：十返舎一九生家跡伝承地の柱を映すと、2Dの一九が出てきて解説する（MindAR＋three.js）
import * as THREE from 'three';
import {MindARThree} from './lib/mindar/mindar-image-three.prod.js';
const IMW=918,IMH=960;
export async function startSeikaAR(container,{imgs,audio,actx,lines,onFound,onLine,onEnd}={}){
  const mind=new MindARThree({container,imageTargetSrc:'ar/seika.mind?v=1',uiScanning:'no',uiLoading:'no',filterMinCF:0.0001,filterBeta:0.001,missTolerance:30});
  const {renderer,scene,camera}=mind;
  const ld=new THREE.TextureLoader();const tx=await Promise.all(imgs.map(u=>ld.loadAsync(u)));tx.forEach(t=>t.colorSpace=THREE.SRGBColorSpace);
  const ar=tx[0].image.width/tx[0].image.height,H=0.72,W=H*ar;
  const mat=new THREE.MeshBasicMaterial({map:tx[0],transparent:true,alphaTest:0.05,side:THREE.DoubleSide});
  const pl=new THREE.Mesh(new THREE.PlaneGeometry(W,H),mat);
  const bx=(330-IMW/2)/IMW,by=(IMH/2-IMH)/IMW;   // 説明板の前、写真の下端＝地面
  pl.position.set(bx,by+H/2,0.15);pl.visible=false;
  const anchor=mind.addAnchor(0);anchor.group.add(pl);
  let started=false,t0=0,shown=false,au=null,an=null,buf=null;
  if(audio){au=typeof audio==='string'?new Audio(audio):audio;au.preload='auto'}
  function begin(){if(started)return;started=true;t0=performance.now();
    if(au){try{const AC=window.AudioContext||window.webkitAudioContext,ac=actx||new AC(),src=ac.createMediaElementSource(au);an=ac.createAnalyser();an.fftSize=512;buf=new Uint8Array(an.fftSize);src.connect(an);an.connect(ac.destination);ac.resume()}catch(e){an=null}
      au.play().catch(()=>{});au.onended=()=>{onEnd&&onEnd()}}}
  anchor.onTargetFound=()=>{pl.visible=true;if(!shown){shown=true;onFound&&onFound();begin()}};
  await mind.start();
  let li=-1;const tl=lines||[];
  renderer.setAnimationLoop(()=>{if(shown)anchor.group.visible=true;
    const now=performance.now(),t=(now-t0)/1000;
    if(started){const k=Math.min(1,t/0.6);pl.scale.set(1,0.2+0.8*(1-Math.pow(1-k,3)),1);pl.position.y=by+H/2*pl.scale.y+Math.abs(Math.sin(t*3))*0.01*(k<1?3:1);
      const at=au?au.currentTime:t;let j=-1;tl.forEach((l,i)=>{if(at>=l[0])j=i});if(j!==li){li=j;if(j>=0)onLine&&onLine(tl[j][1])}
      let open=false;
      if(an){an.getByteTimeDomainData(buf);let s=0;for(const v of buf){const d=(v-128)/128;s+=d*d}open=Math.sqrt(s/buf.length)>0.04}
      else if(!au){const end=tl.length?tl[tl.length-1][0]+3:0;open=t<end&&Math.floor(now/140)%2===0;if(t>end&&end&&!pl.userData.done){pl.userData.done=1;onEnd&&onEnd()}}
      const m=open&&tx[1]?tx[1]:(tx[2]&&Math.floor(now/3000)%6===0&&now%3000<150?tx[2]:tx[0]);if(mat.map!==m){mat.map=m;mat.needsUpdate=true}}
    renderer.render(scene,camera)});
  return {stop(){renderer.setAnimationLoop(null);try{au&&au.pause()}catch(e){}try{mind.stop()}catch(e){}container.innerHTML=''}};
}

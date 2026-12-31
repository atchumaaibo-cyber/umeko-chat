// 弥次喜多像を映すと、その隣に一九の像が立つ（MindAR＋three.js）
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MindARThree} from './lib/mindar/mindar-image-three.prod.js';
export async function startYajiAR(container,{onFound,onTap,keepStill}={}){
  const mind=new MindARThree({container,imageTargetSrc:'ar/yajikita.mind?v=1',uiScanning:'no',uiLoading:'no',filterMinCF:0.0001,filterBeta:0.001,missTolerance:30});
  const {renderer,scene,camera}=mind;
  scene.add(new THREE.HemisphereLight(0xfff4e0,0x404040,2.2));
  const dl=new THREE.DirectionalLight(0xffffff,2.5);dl.position.set(1,2,2);scene.add(dl);
  const anchor=mind.addAnchor(0);
  const g=await new GLTFLoader().loadAsync('model/ikku.glb?v=3');
  const ikku=g.scene;
  // 目印（写真）の幅＝1。像の群れ約2.8m → 一九（台座込み1.8m）は 0.65
  const H=0.6;const box=new THREE.Box3().setFromObject(ikku);const sz=box.getSize(new THREE.Vector3());
  ikku.scale.setScalar(H/sz.y);
  ikku.position.set(0.02,-0.33,0.1);   // 弥次と喜多の真ん中（ベンチの前）、地面の高さ
  ikku.rotation.y=0;                      // 正面を向いて「俺が真ん中だ」
  ikku.visible=false;anchor.group.add(ikku);
  let shown=false;
  anchor.onTargetFound=()=>{ikku.visible=true;if(!shown){shown=true;ikku.scale.multiplyScalar(0.01);grow=0;onFound&&onFound()}};
  let grow=1,base=H/sz.y;
  await mind.start();
  // タップすると一九がぴょんと跳ねて、ひとこと
  let hop=0;const ray=new THREE.Raycaster(),pt=new THREE.Vector2();
  renderer.domElement.style.pointerEvents='auto';
  container.addEventListener('pointerdown',e=>{if(!ikku.visible||grow<1)return;const r=renderer.domElement.getBoundingClientRect();
    pt.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(pt,camera);
    if(ray.intersectObject(ikku,true).length){hop=1;onTap&&onTap()}});
  const t0=performance.now();const frames=[];const ik={shake:0,hop:0,droop:0,still:!!keepStill};
  renderer.setAnimationLoop(()=>{const t=(performance.now()-t0)/1000;
    if(shown)anchor.group.visible=true;   // 一度建ったら、人が前に入って見失っても最後の位置に残す
    if(grow<1){grow=Math.min(1,grow+0.02);ikku.scale.setScalar(base*(0.2+0.8*(1-Math.pow(1-grow,3))))}
    else if(!ik.still){ikku.rotation.y=Math.sin(t*1.3)*0.12;ikku.rotation.z=Math.sin(t*2.1)*0.02}   // 得意げに少し揺れる
    else{ik.shake=Math.max(0,ik.shake-0.016);ik.droop+=((ik.droopT||0)-ik.droop)*0.08;ikku.rotation.z=Math.sin(t*55)*0.035*ik.shake;ikku.rotation.x=ik.droop*0.18;ikku.rotation.y=0}
    if(ik.hop>0){ik.hop=Math.max(0,ik.hop-0.035);ikku.position.y=-0.33+Math.sin(ik.hop*Math.PI)*0.09}
    for(const f of frames)f(t);
    if(hop>0){hop=Math.max(0,hop-0.03);ikku.position.y=-0.33+Math.sin(hop*Math.PI)*0.06}
    renderer.render(scene,camera)});
  // 記念写真：カメラ映像＋一九を1枚にして、枠と文字を付ける
  function snap(){const cr=container.getBoundingClientRect(),W=Math.round(cr.width*2),H=Math.round(cr.height*2);
    const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');
    const vid=container.querySelector('video');
    const draw=(el)=>{const r=el.getBoundingClientRect();g.drawImage(el,(r.left-cr.left)*2,(r.top-cr.top)*2,r.width*2,r.height*2)};
    if(vid)draw(vid);renderer.render(scene,camera);draw(renderer.domElement);
    if(vid){const r=vid.getBoundingClientRect(),x0=Math.max(r.left,cr.left),y0=Math.max(r.top,cr.top),x1=Math.min(r.right,cr.right),y1=Math.min(r.bottom,cr.bottom);
      if(x1-x0>50&&y1-y0>50&&(x1-x0<cr.width-2||y1-y0<cr.height-2)){const c2=document.createElement('canvas');c2.width=Math.round((x1-x0)*2);c2.height=Math.round((y1-y0)*2);c2.getContext('2d').drawImage(c,(x0-cr.left)*2,(y0-cr.top)*2,c2.width,c2.height,0,0,c2.width,c2.height);return deco(c2)}}
    return deco(c)}
  function deco(c){const W=c.width,H=c.height,g=c.getContext('2d');
    const m=Math.round(W*.035);g.lineWidth=m;g.strokeStyle='#c8102e';g.strokeRect(m/2,m/2,W-m,H-m);g.lineWidth=m*.25;g.strokeStyle='#ffd36b';g.strokeRect(m*1.3,m*1.3,W-m*2.6,H-m*2.6);
    const fs=Math.round(W*.065);g.font=`900 ${fs}px "Hiragino Mincho ProN","Noto Serif JP",serif`;g.textAlign='center';
    g.fillStyle='rgba(0,0,0,.55)';g.fillRect(m,H-m-fs*2.6,W-m*2,fs*2.6);
    g.fillStyle='#ffd36b';g.fillText('祝　十返舎一九像　建立',W/2,H-m-fs*1.35);
    g.font=`bold ${Math.round(fs*.45)}px sans-serif`;g.fillStyle='#fff';g.fillText('駿府・弥次喜多の真ん中にて　'+new Date().toLocaleDateString('ja-JP'),W/2,H-m-fs*.5);
    return c.toDataURL('image/jpeg',.9)}
  return {snap,anchor,scene,camera,renderer,ikku,ik,frames,stop(){renderer.setAnimationLoop(null);mind.stop();container.innerHTML=''}};
}

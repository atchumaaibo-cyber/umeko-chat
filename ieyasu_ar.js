// 家康公像を映すと、像の上に文字が浮かぶ位置を知らせる（MindAR＋three.js。描くのはHTMLの文字）
import * as THREE from 'three';
import {MindARThree} from './lib/mindar/mindar-image-three.prod.js';
export async function startIeyasuAR(container,{onFound,onPos,onLost}={}){
  const mind=new MindARThree({container,imageTargetSrc:'ar/ieyasu.mind?v=1',uiScanning:'no',uiLoading:'no',filterMinCF:0.0001,filterBeta:0.001,missTolerance:20});
  const {renderer,scene,camera}=mind;
  const anchor=mind.addAnchor(0);
  const head=new THREE.Object3D();head.position.set(0,0.62,0);anchor.group.add(head); // 目印の中心から上へ（像の頭の上あたり）
  let vis=false;
  anchor.onTargetFound=()=>{vis=true;onFound&&onFound()};
  anchor.onTargetLost=()=>{vis=false;onLost&&onLost()};
  await mind.start();
  const v=new THREE.Vector3();
  renderer.setAnimationLoop(()=>{renderer.render(scene,camera);
    if(vis&&onPos){head.getWorldPosition(v);v.project(camera);const r=container.getBoundingClientRect();onPos((v.x+1)/2*r.width,(1-v.y)/2*r.height)}});
  return {stop(){renderer.setAnimationLoop(null);try{mind.stop()}catch(e){}container.querySelectorAll('video,canvas').forEach(e=>e.remove())}};
}

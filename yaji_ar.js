// 弥次喜多像を映すと、その隣に一九の像が立つ（MindAR＋three.js）
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MindARThree} from './lib/mindar/mindar-image-three.prod.js';
export async function startYajiAR(container,{onFound}={}){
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
  renderer.setAnimationLoop(()=>{if(grow<1){grow=Math.min(1,grow+0.02);ikku.scale.setScalar(base*(0.2+0.8*(1-Math.pow(1-grow,3))))}renderer.render(scene,camera)});
  return {stop(){renderer.setAnimationLoop(null);mind.stop();container.innerHTML=''}};
}

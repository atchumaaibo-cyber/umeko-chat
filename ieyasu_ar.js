// 家康公像を映すと、台座がカラフルな「パスワード」の台座に変わる（MindAR＋three.js）
import * as THREE from 'three';
import {MindARThree} from './lib/mindar/mindar-image-three.prod.js';
// 目印の写真（2026-12-30 現地の台座正面 640×658）の中の台座の位置（ピクセル）
const IMW=640,IMH=658,PED={x0:10,y0:14,x1:630,y1:647};
function px(x,y){return [(x-IMW/2)/IMW,(IMH/2-y)/IMW]}
function makeTex(pw){const c=document.createElement('canvas');c.width=544;c.height=556;const g=c.getContext('2d');
  const gr=g.createLinearGradient(0,0,c.width,c.height);['#ff4f7b','#ffb347','#ffe66d','#5ee6a8','#4fc3ff','#a77bff'].forEach((col,i,a)=>gr.addColorStop(i/(a.length-1),col));
  g.fillStyle=gr;g.fillRect(0,0,c.width,c.height);
  g.globalAlpha=.18;g.fillStyle='#fff';for(let i=0;i<40;i++){g.beginPath();g.arc(Math.random()*c.width,Math.random()*c.height,8+Math.random()*30,0,7);g.fill()}g.globalAlpha=1;
  g.lineWidth=18;g.strokeStyle='#fff6d8';g.strokeRect(22,22,c.width-44,c.height-44);g.lineWidth=6;g.strokeStyle='#8a5a00';g.strokeRect(44,44,c.width-88,c.height-88);
  g.textAlign='center';g.fillStyle='#3a2200';g.font='bold 64px "Hiragino Mincho ProN","Noto Serif JP",serif';g.fillText('パスワード',c.width/2,190);
  g.font='900 190px "Hiragino Mincho ProN","Noto Serif JP",serif';g.lineWidth=10;g.strokeStyle='#fff';g.strokeText(pw,c.width/2,410);g.fillStyle='#b0002a';g.fillText(pw,c.width/2,410);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t}
export async function startIeyasuAR(container,{onFound,onLost,pw='???'}={}){
  const mind=new MindARThree({container,imageTargetSrc:'ar/ieyasu.mind?v=3',uiScanning:'no',uiLoading:'no',filterMinCF:0.0001,filterBeta:0.001,missTolerance:20});
  const {renderer,scene,camera}=mind;
  scene.add(new THREE.AmbientLight(0xffffff,1.6));const dl=new THREE.DirectionalLight(0xffffff,1.6);dl.position.set(.5,1,2);scene.add(dl);
  const tex=makeTex(pw);
  // 0＝台座の正面（640×658）、1＝銘板のアップ（450×650、銘板 x105〜338 y20〜543）
  const T=[{W:640,H:658,b:[PED.x0,PED.y0,PED.x1,PED.y1]},{W:450,H:650,b:[40,120,402,520]}];
  let t0=0;const parts=[];
  T.forEach((t,i)=>{const anchor=mind.addAnchor(i);const [x0,y0,x1,y1]=t.b,w=(x1-x0)/t.W,h=(y1-y0)/t.W,cx=((x0+x1)/2-t.W/2)/t.W,cy=(t.H/2-(y0+y1)/2)/t.W;
    const mats=[0,1,2,3].map(()=>new THREE.MeshStandardMaterial({color:0xd9a441,metalness:.5,roughness:.4,transparent:true,opacity:0}));
    mats.push(new THREE.MeshStandardMaterial({map:tex,transparent:true,opacity:0,roughness:.6}),new THREE.MeshStandardMaterial({color:0x555555,transparent:true,opacity:0}));
    const box=new THREE.Mesh(new THREE.BoxGeometry(w*1.04,h*1.04,0.06),mats);box.position.set(cx,cy,0.03);anchor.group.add(box);parts.push({mats,box,cy,h});
    anchor.onTargetFound=()=>{if(!t0)t0=performance.now();onFound&&onFound()};
    anchor.onTargetLost=()=>{onLost&&onLost()}});
  await mind.start();
  renderer.setAnimationLoop(()=>{if(t0){const k=Math.min(1,(performance.now()-t0)/1500),e=1-Math.pow(1-k,3);parts.forEach(({mats,box,cy,h})=>{mats.forEach(m=>m.opacity=e);box.scale.set(1,e,1);box.position.y=cy-h*(1-e)/2})}
    renderer.render(scene,camera)});
  return {stop(){renderer.setAnimationLoop(null);try{mind.stop()}catch(e){}container.querySelectorAll('video,canvas').forEach(e=>e.remove())}};
}

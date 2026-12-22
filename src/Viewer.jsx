import React,{useEffect,useRef} from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { GLTFExporter } from "three/examples/jsm/exporters/GLTFExporter.js";

export default function Viewer({file,onReady,onError}) {
 const host=useRef(null), api=useRef({});
 useEffect(()=>{
  const el=host.current; if(!el)return;
  const scene=new THREE.Scene(); scene.background=new THREE.Color("#111a2d");
  const camera=new THREE.PerspectiveCamera(45,el.clientWidth/Math.max(el.clientHeight,1),.01,1000); camera.position.set(4,3,5);
  const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false}); renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2)); renderer.setSize(el.clientWidth,el.clientHeight); renderer.outputColorSpace=THREE.SRGBColorSpace; el.appendChild(renderer.domElement);
  scene.add(new THREE.HemisphereLight(0xffffff,0x34405c,2)); const key=new THREE.DirectionalLight(0xffffff,2.2);key.position.set(4,8,5);scene.add(key);
  const grid=new THREE.GridHelper(10,20,0x435475,0x26334c);scene.add(grid);
  const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;
  let current=null;
  const show=(obj)=>{if(current)scene.remove(current);current=obj;scene.add(obj);const box=new THREE.Box3().setFromObject(obj);if(!box.isEmpty()){const size=box.getSize(new THREE.Vector3()),center=box.getCenter(new THREE.Vector3());obj.position.sub(center);const max=Math.max(size.x,size.y,size.z)||1;camera.position.set(max*1.8,max*1.25,max*1.8);controls.target.set(0,0,0);controls.update();}};
  const demo=new THREE.Group();const body=new THREE.Mesh(new THREE.IcosahedronGeometry(1,2),new THREE.MeshStandardMaterial({color:0x69a7ff,metalness:.25,roughness:.35}));body.position.y=1;demo.add(body);const base=new THREE.Mesh(new THREE.CylinderGeometry(.85,.95,.18,48),new THREE.MeshStandardMaterial({color:0x263c60,metalness:.5,roughness:.4}));base.position.y=.1;demo.add(base);show(demo);
  const loadFile=(f)=>{if(!f)return;const remote=typeof f.url==="string";const url=remote?f.url:URL.createObjectURL(f);new GLTFLoader().load(url,g=>{show(g.scene);if(!remote)URL.revokeObjectURL(url);onReady?.(f.name);},undefined,e=>{if(!remote)URL.revokeObjectURL(url);onError?.("Could not load this 3D file. Please use a valid GLB or glTF.");});};
  if(file)loadFile(file);
  api.current={loadFile,export:()=>new Promise((resolve,reject)=>{if(!current)return reject(new Error("No model to export"));new GLTFExporter().parse(current,resolve,reject,{binary:true,onlyVisible:true});})};
  let frame;const tick=()=>{frame=requestAnimationFrame(tick);controls.update();renderer.render(scene,camera);};tick();
  const resize=()=>{const w=el.clientWidth,h=el.clientHeight||1;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h);};const ro=new ResizeObserver(resize);ro.observe(el);
  return()=>{cancelAnimationFrame(frame);ro.disconnect();controls.dispose();renderer.dispose();el.removeChild(renderer.domElement);};
 },[]);
 useEffect(()=>{if(file&&api.current.loadFile)api.current.loadFile(file);},[file]);
 useEffect(()=>{window.__studioExport=()=>api.current.export?.();return()=>{delete window.__studioExport};},[]);
 return <div className="viewer" ref={host}><div className="viewer-hint">Drag to orbit · Scroll to zoom · Two fingers to pan</div></div>;
}

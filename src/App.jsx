import React,{useEffect,useMemo,useState} from "react";
import {Box, WandSparkles,ImagePlus,FolderOpen,Download,Settings,Plus,Search,Trash2,PanelLeftClose,PanelLeft,AlertCircle,CheckCircle2,LoaderCircle,Upload,Layers,Command} from "lucide-react";
import Viewer from "./Viewer.jsx";

const STORE="free-ai-studio-projects-v1";
const readProjects=()=>{try{return JSON.parse(localStorage.getItem(STORE)||"[]")}catch{return []}};
export default function App(){
 const [projects,setProjects]=useState(readProjects),[active,setActive]=useState(null),[prompt,setPrompt]=useState("A detailed futuristic sci-fi energy core, clean industrial design"),[mode,setMode]=useState("text"),[file,setFile]=useState(null),[image,setImage]=useState(null),[busy,setBusy]=useState(false),[notice,setNotice]=useState(""),[query,setQuery]=useState(""),[sidebar,setSidebar]=useState(true),[apiStatus,setApiStatus]=useState("checking");
 useEffect(()=>{localStorage.setItem(STORE,JSON.stringify(projects))},[projects]);
 useEffect(()=>{fetch("/api/health").then(r=>r.json()).then(d=>setApiStatus(d.generationConfigured?"ready":"not-configured")).catch(()=>setApiStatus("offline"))},[]);
 const current=projects.find(p=>p.id===active);
 const filtered=useMemo(()=>projects.filter(p=>p.name.toLowerCase().includes(query.toLowerCase())),[projects,query]);
 const addProject=(name)=>{const p={id:crypto.randomUUID(),name,created:new Date().toISOString(),kind:mode};setProjects(v=>[p,...v]);setActive(p.id);return p};
 const uploadModel=(f)=>{if(!f)return;if(!/\.(glb|gltf)$/i.test(f.name)){setNotice("Please select a .glb or .gltf 3D model.");return}setFile(f);if(!current){const p=addProject(f.name.replace(/\.(glb|gltf)$/i,""));setNotice("3D model loaded into a new project.")}else setNotice("3D model loaded. Export is available.")};
 const generate=async()=>{if(mode==="image"&&!image){setNotice("Choose an image first.");return}if(mode==="text"&&!prompt.trim()){setNotice("Enter a description first.");return}
  setBusy(true);setNotice("");
  try{const fd=new FormData();fd.append("mode",mode);fd.append("prompt",prompt);if(image)fd.append("image",image);
   const r=await fetch("/api/generate",{method:"POST",body:fd});const d=await r.json();if(!r.ok)throw new Error(d.error||"Generation service unavailable.");
   if(!d.modelUrl)throw new Error("The generation service did not return a model URL.");
   const p=addProject(prompt.trim().slice(0,42)||image.name);setFile({name:"generated.glb",url:d.modelUrl});setNotice("Generation finished. Model URL received; use Import if your provider returns a downloadable GLB.");
  }catch(e){setNotice(e.message+" You can still import and preview existing GLB/glTF files.");}
  finally{setBusy(false)}
 };
 const exportModel=async()=>{try{if(!window.__studioExport)throw new Error("Viewer is still loading");const data=await window.__studioExport();const blob=new Blob([data],{type:"model/gltf-binary"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=(current?.name||"free-ai-studio-model")+".glb";a.click();URL.revokeObjectURL(url);setNotice("GLB export started.")}catch(e){setNotice(e.message||"Export failed.")}};
 const deleteProject=(id)=>{setProjects(v=>v.filter(p=>p.id!==id));if(active===id){setActive(null);setFile(null)}};
 return <div className="app">
  <header className="topbar"><div className="brand"><div className="brand-icon"><Box size={21}/></div><div><b>FREE AI STUDIO</b><small>3D CREATION WORKSPACE</small></div></div><button className="icon-btn mobile-menu" onClick={()=>setSidebar(!sidebar)}>{sidebar?<PanelLeftClose/>:<PanelLeft/>}</button><div className="top-right"><span className={"status "+(apiStatus==="ready"?"good":"")}><i/> {apiStatus==="ready"?"AI service connected":apiStatus==="not-configured"?"AI provider not configured":apiStatus==="offline"?"API offline":"Checking service"}</span><div className="avatar">AN</div></div></header>
  <div className="layout">
   {sidebar&&<aside className="sidebar"><button className="new-btn" onClick={()=>{setFile(null);setActive(null);setNotice("New workspace ready.")}}><Plus size={17}/> New workspace</button>
    <div className="side-label">WORKSPACE</div><div className="side-link active"><WandSparkles size={17}/> AI Creator</div><div className="side-link"><FolderOpen size={17}/> My projects <span>{projects.length}</span></div>
    <div className="side-label project-label">YOUR PROJECTS</div><div className="searchbox"><Search size={15}/><input placeholder="Search projects" value={query} onChange={e=>setQuery(e.target.value)}/></div>
    <div className="project-list">{filtered.map(p=><div className={"project-row "+(p.id===active?"selected":"")} key={p.id}><button onClick={()=>{setActive(p.id);setNotice("Project selected. Import its model to preview.")}}><Box size={15}/><span>{p.name}</span></button><button className="delete" title="Delete project" onClick={()=>deleteProject(p.id)}><Trash2 size={14}/></button></div>)}{!filtered.length&&<p className="empty">No projects yet</p>}</div>
    <div className="sidebar-bottom"><div className="plan"><Command size={16}/><div><b>Personal workspace</b><small>Local project storage</small></div></div><div className="side-link"><Settings size={17}/> Settings</div></div>
   </aside>}
   <main className="main">
    <div className="page-heading"><div><div className="eyebrow">3D WORKSPACE / CREATOR</div><h1>Create something <span>extraordinary.</span></h1><p>Turn ideas and images into 3D assets, then preview and export your models.</p></div><button className="secondary import-btn" onClick={()=>document.getElementById("modelInput").click()}><Upload size={16}/> Import 3D model</button><input id="modelInput" hidden type="file" accept=".glb,.gltf" onChange={e=>uploadModel(e.target.files?.[0])}/></div>
    <div className="workspace-grid">
     <section className="panel creator"><div className="panel-title"><div><WandSparkles size={18}/><b>AI GENERATOR</b></div><span className="beta">BETA</span></div>
      <div className="tabs"><button className={mode==="text"?"chosen":""} onClick={()=>setMode("text")}><WandSparkles size={16}/> Text to 3D</button><button className={mode==="image"?"chosen":""} onClick={()=>setMode("image")}><ImagePlus size={16}/> Image to 3D</button></div>
      {mode==="text"?<><label>DESCRIBE YOUR 3D MODEL</label><textarea value={prompt} onChange={e=>setPrompt(e.target.value)} placeholder="Describe the object you want to create..."/><div className="tip">Be descriptive: shape, material, style, details and viewpoint.</div></>:<><label>REFERENCE IMAGE</label><label className="dropzone"><ImagePlus size={25}/><b>{image?image.name:"Choose a reference image"}</b><small>PNG, JPG or WEBP</small><input type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>setImage(e.target.files?.[0]||null)}/></label><label>OPTIONAL DESCRIPTION</label><textarea value={prompt} onChange={e=>setPrompt(e.target.value)} placeholder="Add details for the 3D result..."/></>}
      <div className="generator-foot"><span>Generation requires a configured AI provider</span><button className="primary" disabled={busy} onClick={generate}>{busy?<LoaderCircle className="spin" size={16}/>:<WandSparkles size={16}/>} {busy?"Working...":"Generate 3D"}</button></div>
      {notice&&<div className="notice"><AlertCircle size={16}/><span>{notice}</span></div>}
     </section>
     <section className="panel preview"><div className="preview-head"><div><Layers size={17}/><b>3D MODEL VIEWER</b></div><div className="preview-actions"><button className="secondary small" onClick={()=>document.getElementById("modelInput").click()}><Upload size={14}/> Import</button><button className="primary small" onClick={exportModel}><Download size={14}/> Export GLB</button></div></div><Viewer file={file}/><div className="preview-foot"><span><i className="live-dot"/> REAL-TIME PREVIEW</span><span>GLB · glTF · WebGL</span></div></section>
    </div>
    <section className="bottom-grid"><div className="panel info-card"><div className="info-icon"><FolderOpen/></div><div><b>Project library</b><p>{projects.length} saved project{projects.length===1?"":"s"} · stored in this browser</p></div></div><div className="panel info-card"><div className="info-icon"><Download/></div><div><b>Export-ready workflow</b><p>Preview imported models and export binary GLB files.</p></div></div><div className="panel info-card"><div className="info-icon"><CheckCircle2/></div><div><b>Built for creators</b><p>Designed for game assets and real-time 3D workflows.</p></div></div></section>
    <footer>FREE AI STUDIO <span>·</span> Your ideas, in three dimensions.</footer>
   </main>
  </div>
 </div>
}

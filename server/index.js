import "dotenv/config";
import express from "express";
import cors from "cors";
import multer from "multer";

const app=express();
const upload=multer({storage:multer.memoryStorage(),limits:{fileSize:12*1024*1024}});
app.use(cors({origin:process.env.CORS_ORIGIN||true}));
app.use(express.json({limit:"2mb"}));
app.get("/api/health",(_req,res)=>res.json({ok:true,generationConfigured:Boolean(process.env.GENERATION_API_URL&&process.env.GENERATION_API_KEY),provider:process.env.GENERATION_PROVIDER||"custom"}));
app.post("/api/generate",upload.single("image"),async(req,res)=>{
 const endpoint=process.env.GENERATION_API_URL,key=process.env.GENERATION_API_KEY;
 if(!endpoint||!key)return res.status(503).json({error:"AI generation is not connected yet. Add a supported 3D provider URL and API key in the server environment to enable generation."});
 try{
  const body={mode:req.body.mode,prompt:req.body.prompt||"",image:req.file?{filename:req.file.originalname,mimeType:req.file.mimetype,base64:req.file.buffer.toString("base64")}:null};
  const response=await fetch(endpoint,{method:"POST",headers:{"content-type":"application/json","authorization":`Bearer ${key}`},body:JSON.stringify(body)});
  const data=await response.json().catch(()=>({}));
  if(!response.ok)return res.status(response.status).json({error:data.error||data.message||"The AI provider rejected the request."});
  if(!data.modelUrl&&!data.model_url&&!data.url)return res.status(502).json({error:"Provider response must include modelUrl, model_url, or url pointing to a GLB/glTF file."});
  res.json({modelUrl:data.modelUrl||data.model_url||data.url});
 }catch(e){res.status(502).json({error:"Could not reach the AI provider. Check the endpoint and server logs."});}
});
const port=Number(process.env.PORT||8787);
app.listen(port,()=>console.log(`FREE AI STUDIO API listening on :${port}`));

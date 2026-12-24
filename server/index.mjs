import http from 'node:http';import {randomBytes, timingSafeEqual} from 'node:crypto';import {mkdirSync,readFileSync,writeFileSync,renameSync,existsSync,statSync,createReadStream} from 'node:fs';import {resolve,extname,sep} from 'node:path';import {fresh,add,command,view} from './game.mjs';
const dir=resolve(process.env.DATA_DIR||'data');mkdirSync(dir,{recursive:true});const file=resolve(dir,'game.json');
let state=existsSync(file)?JSON.parse(readFileSync(file,'utf8')):{code:randomBytes(3).toString('hex').toUpperCase(),pin:randomBytes(24).toString('base64url'),hostClaimed:false,game:fresh()};
function persist(next){writeFileSync(file+'.tmp',JSON.stringify(next),{mode:0o600});renameSync(file+'.tmp',file);}persist(state);
const clients=new Set();const safe=(a,b)=>typeof a==='string'&&Buffer.byteLength(a)===Buffer.byteLength(b)&&timingSafeEqual(Buffer.from(a),Buffer.from(b));
const cookieName='we_host_device';
function hostCookie(req){return (req.headers.cookie||'').split(';').map(x=>x.trim()).find(x=>x.startsWith(cookieName+'='))?.slice(cookieName.length+1);}
function setHostCookie(req,res){const secure=process.env.RENDER==='true'||req.headers['x-forwarded-proto']==='https';res.setHeader('Set-Cookie',cookieName+'='+state.pin+'; Path=/; HttpOnly; SameSite=Strict; Max-Age=2592000'+(secure?'; Secure':''));}
const output=(res,status,data)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(data));};
const publicView=()=>({...view(state.game),code:state.code});
function broadcast(){const packet='data: '+JSON.stringify(publicView())+'\n\n';for(const c of clients){if(c.destroyed||c.writableLength>1024*1024){clients.delete(c);c.destroy();}else c.write(packet);}}
function mutate(fn){const next=structuredClone(state);const ret=fn(next.game);next.game.version++;persist(next);state=next;broadcast();return ret;}
async function body(req){let raw='';for await(const chunk of req){raw+=chunk;if(raw.length>24000)throw Error('Request too large.');}return JSON.parse(raw||'{}');}
const root=resolve('dist');const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.woff2':'font/woff2'};
const server=http.createServer(async(req,res)=>{try{const url=new URL(req.url,'http://localhost');const path=url.pathname;const host=safe(hostCookie(req),state.pin)||safe(req.headers.authorization?.replace(/^Bearer /,''),state.pin);
 if(path==='/api/state'&&req.method==='GET')return output(res,200,publicView());
 if(path==='/api/events'&&req.method==='GET'){if(clients.size>=700)return output(res,503,{error:'Too many connections'});res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-cache, no-transform','Connection':'keep-alive','X-Accel-Buffering':'no'});res.write('data: '+JSON.stringify(publicView())+'\n\n');clients.add(res);res.on('close',()=>clients.delete(res));return;}
 if(path==='/api/join'&&req.method==='POST'){const b=await body(req);if(!host&&!safe(String(b.code||'').toUpperCase(),state.code))return output(res,403,{error:'Incorrect game code.'});const family=randomBytes(24).toString('base64url');const ids=mutate(g=>add(g,b.names,family));return output(res,200,{ids});}
 if(path==='/api/host'&&req.method==='POST'){const b=await body(req);
 if(b.action==='status')return output(res,200,{authorized:host,claimed:!!state.hostClaimed});
 if(b.action==='claim'){
   if(state.hostClaimed&&!host)return output(res,409,{error:'Host controls are already assigned to another browser.'});
   if(!state.hostClaimed){const next={...state,hostClaimed:true};persist(next);state=next;}
   setHostCookie(req,res);return output(res,200,{authorized:true,claimed:true});
 }
 if(!host)return output(res,401,{error:'Open host controls on your designated host device.'});if(b.action==='verify')return output(res,200,{ok:true});if(b.version!==state.game.version)return output(res,409,{error:'Game updated. Please try again.'});mutate(g=>command(g,b.action,b.target));return output(res,200,publicView());}
 if(path.startsWith('/api/'))return output(res,404,{error:'Not found'});
 if(req.method!=='GET')return output(res,405,{error:'Method not allowed'});let target=resolve(root,'.'+decodeURIComponent(path));if(target!==root&&!target.startsWith(root+sep))return output(res,403,{error:'Forbidden'});if(!existsSync(target)||!statSync(target).isFile())target=resolve(root,'index.html');if(!existsSync(target))return output(res,503,{error:'Frontend not built. Run npm run build, or use Vite dev server.'});res.writeHead(200,{'Content-Type':mime[extname(target)]||'application/octet-stream','X-Content-Type-Options':'nosniff'});createReadStream(target).pipe(res);
 }catch(e){if(!res.headersSent)output(res,400,{error:e instanceof SyntaxError?'Invalid request.':e.message});else res.end();}});
setInterval(()=>{for(const c of clients)c.write(': heartbeat\n\n');},15000).unref();const port=Number(process.env.PORT||8787);server.listen(port,'0.0.0.0',()=>console.log(`White Elephant Live: http://localhost:${port}\nGame code: ${state.code}\nPrivate host key: ${state.pin}\nKeep this key secret.`));

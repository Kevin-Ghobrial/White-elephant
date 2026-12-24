import {randomUUID, randomInt} from 'node:crypto';
export const fail=(m)=>{throw Error(m)};
export function fresh(){return {phase:'lobby',players:[],order:[],cursor:0,active:null,paused:false,events:[],undo:[],version:0};}
export function add(s,names,family){if(s.phase!=='lobby')fail('Registration is closed.'); if(!Array.isArray(names)||!names.length||names.length>30||s.players.length+names.length>500)fail('Enter 1–30 names; maximum 500 players.'); const clean=names.map(n=>typeof n==='string'?n.trim():'');if(clean.some(n=>!n||n.length>60))fail('Names must be 1–60 characters.');const list=clean.map(name=>({id:randomUUID(),family,name,gift:'none'}));s.players.push(...list);return list.map(p=>p.id);}
const player=(s,id)=>s.players.find(p=>p.id===id);
function record(s,text,type){s.events.unshift({id:randomUUID(),text,type,at:Date.now()});}
function snapshot(s){const {undo,version,...rest}=s;return structuredClone(rest);}
function checkpoint(s){s.undo.push(snapshot(s));if(s.undo.length>300)s.undo.shift();}
export function command(s,action,arg){
 if(action==='remove'){if(s.phase!=='lobby')fail('Registration is closed.');if(!player(s,arg))fail('Player not found.');s.players=s.players.filter(p=>p.id!==arg);return;}
 if(action==='start'){if(s.phase!=='lobby'||s.players.length<2)fail('At least two players are required.');s.order=s.players.map(p=>p.id);for(let i=s.order.length-1;i>0;i--){const j=randomInt(i+1);[s.order[i],s.order[j]]=[s.order[j],s.order[i]];}s.phase='playing';s.active=s.order[0];record(s,'The gift exchange has begun!','start');return;}
 if(action==='undo'){const old=s.undo.pop();if(!old)fail('Nothing to undo.');Object.assign(s,old);return;}
 if(action==='pause'){if(s.phase!=='playing')fail('Game is not playing.');s.paused=!s.paused;return;}
 if(s.phase!=='playing'||s.paused)fail('Game is not active.');const current=player(s,s.active);if(!current||current.gift!=='none')fail('Invalid active player.');
 if(action==='open'){checkpoint(s);current.gift='available';record(s,`${current.name} opened a new gift.`,'open');s.cursor++;s.active=s.order[s.cursor]??null;if(!s.active){s.phase='finished';record(s,'Merry Christmas! Everyone has a gift.','finish');}return;}
 if(action==='steal'){const target=player(s,arg);if(!target||target.id===current.id||target.gift!=='available')fail('That gift cannot be stolen.');checkpoint(s);current.gift='locked';target.gift='none';s.active=target.id;record(s,`${current.name} stole from ${target.name}! ${target.name} is up.`,'steal');return;}
 fail('Unknown action.');
}
export function view(s){return {phase:s.phase,players:s.players.map(({family,...p})=>({...p,turn:s.order.indexOf(p.id)+1})),cursor:s.cursor,active:s.active,paused:s.paused,events:s.events.slice(0,50),version:s.version,canUndo:s.undo.length>0};}

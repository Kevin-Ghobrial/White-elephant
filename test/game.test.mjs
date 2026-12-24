import test from 'node:test';import assert from 'node:assert/strict';import {fresh,add,command,view} from '../server/game.mjs';
test('steal locks gift; displaced player plays and resumes order; undo works',()=>{const s=fresh();add(s,['A','B','C'],'f');command(s,'start');const [a,b,c]=s.order;command(s,'open');assert.equal(s.active,b);command(s,'steal',a);assert.equal(s.active,a);assert.equal(s.cursor,1);assert.equal(s.players.find(p=>p.id===b).gift,'locked');assert.throws(()=>command(s,'steal',b));command(s,'undo');assert.equal(s.active,b);command(s,'steal',a);command(s,'open');assert.equal(s.active,c);command(s,'open');assert.equal(s.phase,'finished');assert.ok(s.players.every(p=>p.gift!=='none'));});
test('150 players with maximum stealing strategy; all own a gift',()=>{const s=fresh();for(let i=0;i<5;i++)add(s,Array.from({length:30},(_,j)=>`Player ${i*30+j}`),'f'+i);command(s,'start');let steps=0;while(s.phase==='playing'){const target=s.players.find(p=>p.gift==='available');command(s,target?'steal':'open',target?.id);assert.ok(++steps<=299);}assert.equal(steps,299);assert.equal(s.players.filter(p=>p.gift==='locked').length,149);assert.ok(view(s).players.every(p=>!('family' in p)));});
test('registration and pause validation',()=>{const s=fresh();assert.throws(()=>add(s,[' '],'x'));add(s,['A','A'],'f');command(s,'start');assert.throws(()=>add(s,['late'],'x'));command(s,'pause');assert.throws(()=>command(s,'open'));command(s,'pause');command(s,'open');});

test('family check-in reveals a unique stable number for every participant only when started',()=>{
 const s=fresh();
 const family=add(s,['Parent','Child A','Child B'],'family-phone');
 const other=add(s,['Guest','No phone'],'other');
 assert.ok(view(s).players.every(p=>p.turn===0));
 command(s,'start');
 const numbers=view(s).players.map(p=>p.turn).sort((a,b)=>a-b);
 assert.deepEqual(numbers,[1,2,3,4,5]);
 assert.equal(new Set(view(s).players.filter(p=>family.includes(p.id)).map(p=>p.turn)).size,3);
 const before=new Map(view(s).players.map(p=>[p.id,p.turn]));
 command(s,'open');command(s,'steal',s.order[0]);command(s,'open');command(s,'undo');
 for(const p of view(s).players)assert.equal(p.turn,before.get(p.id));
 assert.equal(other.length,2);
});

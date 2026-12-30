import assert from 'node:assert/strict';
globalThis.FreelensExtensionApi={Renderer:{LensExtension:class{}},Main:{LensExtension:class{}}};
new (await import('./restart-window/main.js')).default();
const ext=new (await import('./restart-window/renderer.js')).default();
let tick,mutate;
globalThis.setInterval=f=>{tick=f};
globalThis.MutationObserver=class{observe(){} disconnect(){} constructor(f){mutate=f}};
const now=Date.now();Date.now=()=>now;
const start=h=>new Date(Date.now()-h*3600000).toISOString();
const statuses=[25,1,null,30,40].map((h,i)=>({name:'c'+i,ready:i!==3,restartCount:i===4?0:1,state:{running:{startedAt:h?start(h):undefined}}}));
const row={stateNode:{props:{sortItem:{getAllContainersWithType:()=>statuses,getContainerStatuses:()=>statuses.slice().reverse()}}}};
const els=[];
globalThis.document={querySelectorAll:()=>els};
function add(name){
 const el={matches:()=>true,toggleAttribute(k,v){this.hidden=v},removeAttribute(){this.hidden=false}};
 el.__reactFiber$test={stateNode:el,return:{key:name,return:{stateNode:{props:{}},return:row}}};
 els.push(el);
}
statuses.forEach(s=>add(s.name));add('unknown');
const verify=expected=>assert.equal(els.map(e=>e.hidden?0:1).join(''),expected);
ext.onActivate();verify('011111');add('c0');
mutate([{target:{nodeType:1,closest:()=>true}}]);await new Promise(r=>setTimeout(r,150));verify('0111110');
statuses[0].state.running.startedAt=start(0);tick();verify('1111111');
statuses[0].state.running.startedAt=start(24);tick();verify('0111110');
delete els[0].__reactFiber$test;tick();verify('1111110');
ext.onDeactivate();verify('1111111');console.log('PASS');

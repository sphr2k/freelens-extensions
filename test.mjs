import assert from 'node:assert/strict';
const listeners = new Set();
const hooks = [];
let cursor = 0;
globalThis.FreelensExtensionApi = {
  Renderer: { LensExtension: class {} }, Main: { LensExtension: class {} },
  Common: { Store: { ExtensionStore: class {
    constructor(opts) { this.defaults = opts.defaults; }
    loadExtension() { this.fromStore(this.defaults); }
  } } },
  React: {
    createElement: (type, props, ...children) => ({ type, props, children }),
    useState(initial) {
      const i = cursor++;
      return [hooks[i] ?? initial, v => { hooks[i] = v; }];
    },
  },
  MobxReact: { observer: fn => fn },
  Mobx: {
    observable: { box: value => ({ get: () => value, set(v) { value = v; } }) },
    reaction(_, fn) { listeners.add(fn); return () => listeners.delete(fn); },
    runInAction(fn) { fn(); for (const listener of listeners) listener(); },
  },
};
const main = new (await import('./restart-window/main.js')).default();
main.onActivate();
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
function controls() {
  cursor = 0;
  return ext.appPreferences[0].components.Input().children;
}
const change = (el, value) => el.props.onChange({ target: { value } });
change(controls()[0], '60');
verify('0011110');
change(controls()[0], '-1');
verify('1111111');
change(controls()[0], '0');
verify('0000000');
change(controls()[0], 'custom');
change(controls()[1].children[0], '-3');
assert.equal(controls()[1].children[2].props.disabled, true);
change(controls()[1].children[0], '61');
const apply = controls()[1].children[2];
assert.equal(apply.props.disabled, false);
apply.props.onClick();
verify('0111110');
main.settings.fromStore(ext.settings.toJSON());
assert.deepEqual(main.settings.toJSON(), { minutes: 61 });
ext.settings.fromStore({ minutes: 0.1 });
assert.deepEqual(ext.settings.toJSON(), { minutes: 1440 });
verify('0111110');
mutate([{target:{nodeType:1,closest:()=>true}}]);await new Promise(r=>setTimeout(r,150));verify('0111110');
statuses[0].state.running.startedAt=start(0);tick();verify('1111111');
statuses[0].state.running.startedAt=start(24);tick();verify('0111110');
delete els[0].__reactFiber$test;tick();verify('1111110');
ext.onDeactivate();verify('1111111');console.log('PASS');
assert.equal(listeners.size, 0);

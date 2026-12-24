// Standalone regression checks. Run: node developers/tests/portal-session.test.cjs
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const root = path.resolve(__dirname, "..");
(async () => {
  const pages = ["index.html","quickstart.html","incoming-webhooks.html","outgoing-webhooks.html","beta.html","manage.html","api-reference.html"];
  for (const page of pages) {
    const html = fs.readFileSync(path.join(root, page), "utf8");
    const nav = html.match(/<nav aria-label="Developer documentation">([\s\S]*?)<\/nav>/)?.[1];
    assert.ok(nav, page + ": navigation missing");
    const destinations = [...nav.matchAll(/href="([^"]+)"/g)].map(m => m[1]);
    assert.equal(destinations.length, 7);
    assert.deepEqual([...destinations].sort(), [...pages].sort(), page + ": navigation destinations");
    assert.ok(nav.includes('aria-current="page"'));
  }
  const login = fs.readFileSync(path.join(root,"manage.html"),"utf8");
  assert.match(login, /form-action 'none'/);
  assert.match(login, /id="signin-form" method="post"/);
  assert.match(login, /<button type="submit" disabled>Sign in<\/button>/);
  const SOURCE = fs.readFileSync(path.join(root,"manage.js"),"utf8");
  const session = await (async()=>{class NodeMock {
  constructor(){this.children=[];this.textContent="";this.hidden=false;this.disabled=true;this.attrs={};this.events={};this.classList={toggle(){}};}
  addEventListener(n,f){this.events[n]=f}
  querySelector(sel){return get(sel)}
  replaceChildren(...kids){this.children=kids;this.textContent=""}
  reset(){this.resetCalled=true}
  click(){this.clicked=true}
  append(...kids){this.children.push(...kids)}
  setAttribute(k,v){this.attrs[k]=v}
  getAttribute(k){return this.attrs[k]}
  scrollIntoView(){}
}
const nodes=new Map();
const get=(sel)=>{if(!nodes.has(sel))nodes.set(sel,new NodeMock());return nodes.get(sel)};
const doc={ querySelector:get,querySelectorAll:()=>[],createElement:()=>new NodeMock(),createTextNode:(s)=>s };
const aborts=[]; class AbortMock{constructor(){this.signal={};} abort(){aborts.push(this);this.signal.aborted=true;}}
let resolve; const fakeFetch=()=>new Promise(r=>resolve=r);
const hooks={};
const code=SOURCE.replace(/\}\)\(\);\s*$/, "Object.assign(hooks,{state,api,signOut});})();");
new Function("document","Node","AbortController","fetch","hooks","location",code)(doc,NodeMock,AbortMock,fakeFetch,hooks,{hostname:"developers.lydiacrm.duckdns.org",hash:""});
if(get("#signin-form button").disabled)throw Error("form not enabled after setup");
Object.assign(hooks.state,{env:{api:"https://example.test"},token:"fake",me:{email:"a"},branches:[1],betaOps:[1],enrollment:{}});
for(const sel of ["#keys-table tbody","#hooks-table tbody","#deliveries tbody","#out-table tbody","#beta-events tbody","#enroll-branches","#who","#secret-value"]) get(sel).textContent="private";
const p=hooks.api("GET","/api-keys");
hooks.signOut();
if(hooks.state.token||hooks.state.me||hooks.state.env||hooks.state.branches.length||hooks.state.betaOps.length)throw Error("state retained");
for(const sel of ["#keys-table tbody","#hooks-table tbody","#deliveries tbody","#out-table tbody","#beta-events tbody","#enroll-branches","#who","#secret-value"]) if(get(sel).textContent)throw Error("stale "+sel);
if(!get("#console").hidden||!get("#signin-form").resetCalled||!get("#mfa-form").resetCalled)throw Error("reset not complete");
resolve({status:200,ok:true,json:async()=>({data:[1]})});
let rejected=false;try{await p}catch(e){rejected=e.constructor.name==="ObsoleteSession"}if(!rejected)throw Error("old response applied");
return "PASS: form initialization; logout clears workspace data/state; aborted generation response rejected";})();
  console.log("PASS: navigation and fail-closed form; " + session);
})().catch(err => { console.error(err); process.exitCode=1; });

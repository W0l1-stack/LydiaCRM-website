// No requests are made. Run: node developers/tests/portal-language.test.cjs
const fs = require("node:fs"), path = require("node:path"), assert = require("node:assert/strict");
const {spawnSync}=require("node:child_process");
const source=fs.readFileSync(path.resolve(__dirname,"../api-language-examples.js"),"utf8");
const marker='  const panel = document.createElement("section");';
assert.ok(source.includes(marker));const hooks={};
new Function("hooks",source.replace(marker,"  hooks.snippet=snippet; hooks.fixtures=fixtures; return;\n"+marker))(hooks);
assert.equal(Object.keys(hooks.fixtures).length,68);
let counts={curl:0,python:0,node:0,php:0},linted={curl:0,python:0,node:0,php:0};
const available=Object.fromEntries(["bash","python3","php"].map(p=>[p,spawnSync("sh",["-c","command -v "+p],{encoding:"utf8"}).status===0]));
for(const [id, fixture] of Object.entries(hooks.fixtures)) for(const language of Object.keys(counts)){
 const code=hooks.snippet(fixture,language); counts[language]++;
 assert.ok(code.includes(fixture.method),id+" "+language+" method"); assert.ok(code.includes("LYDIA_BASE_URL"));assert.ok(code.includes("LYDIA_API_KEY"));
 assert.doesNotMatch(code,/app\.github\.dev|n8n-production-c9a85|silver-system/);
 if(fixture.beta)assert.ok(code.includes("Sandbox only")||code.includes("sandbox only"),id+" beta safety");
 if(language==="node"){new Function(code);linted.node++;}
 const commands={curl:["bash",["-n"]],python:["python3",["-c","import ast,sys;ast.parse(sys.stdin.read())"]],php:["php",["-l"]]};
 if(commands[language]&&available[commands[language][0]]){let [bin,args]=commands[language];const res=spawnSync(bin,args,{input:code,encoding:"utf8"}); assert.equal(res.status,0,id+" "+language+": "+res.stderr+" "+res.stdout); linted[language]++;}
}
console.log("PASS: "+JSON.stringify(counts)+" snippets generated; syntax linted "+JSON.stringify(linted)+". Zero lint count means interpreter unavailable; no code called API.");

async function testControls(){
 class MockNode{constructor(tag){this.tag=tag;this.children=[];this.events={};this.hidden=false;this.value="curl";this.attrs={};this.textContent="";}setAttribute(k,v){this.attrs[k]=v;}append(...kids){this.children.push(...kids)}before(other){this.beforeNode=other}remove(){this.removed=true}addEventListener(k,fn){this.events[k]=fn}querySelector(sel){return this.targets?.[sel]??null}}
 const made=[],listeners={};const doc={createElement(tag){const r=new MockNode(tag);made.push(r);return r;},addEventListener(k,fn){listeners[k]=fn}};let copied="";
 new Function("document","navigator",source)(doc,{clipboard:{writeText:async t=>{copied=t}}});
 const a=new MockNode("article"),b=new MockNode("article"),t1=new MockNode("section"),t2=new MockNode("section"),old=new MockNode("details");
 a.targets={".endpoint-contract":t1};b.targets={".endpoint-contract":t2};t1.targets={".endpoint-example":old};
 listeners["lydia-api-select"]({detail:{id:"get-pipelines",article:a}});
 assert.equal(old.hidden,true);
 const code=made.find(x=>x.tag==="code"),select=made.find(x=>x.tag==="select"),button=made.find(x=>x.tag==="button");
 assert.match(code.textContent,/\/api\/v1\/pipelines/);
 select.value="python";select.events.change();assert.match(code.textContent,/import requests/);
 await button.events.click();assert.equal(copied,code.textContent);
 listeners["lydia-api-select"]({detail:{id:"get-contacts",article:b}});
 assert.equal(old.hidden,false);assert.match(code.textContent,/\/api\/v1\/contacts/);
 console.log("PASS: mocked selected endpoint, language change, copy, switch endpoint and static fallback.");
}
testControls().catch(err=>{console.error(err);process.exitCode=1;});

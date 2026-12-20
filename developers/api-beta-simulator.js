/* Offline teaching fixtures. Keep transport, credentials and customer records out. */
"use strict";
(() => {
  const catalog = new Map((window.lydiaBetaCatalog ?? []).map(row => [row[0], row]));
  const ids = Object.freeze({
    id: "11111111-1111-4111-8111-111111111111",
    contact: "22222222-2222-4222-8222-222222222222",
    property: "33333333-3333-4333-8333-333333333333",
    submission: "44444444-4444-4444-8444-444444444444",
    run_id: "55555555-5555-4555-8555-555555555555",
  });
  const labels = {
    "observed-success": "Observed success",
    "blocked-by-policy": "Policy blocked",
    "not-yet-passing": "Not passing",
  };
  const explanations = {
    "observed-success": "The disposable backend returned success with a restricted fixture key. That is not a production pass and does not enable workspace API keys.",
    "blocked-by-policy": "The disposable backend intentionally refused the operation under its fixture access policy. This simulator cannot change that permission.",
    "not-yet-passing": "The disposable backend denied the fixture request under its dispatch access rules. No success is shown for this operation.",
  };
  const item = { description: "Sandbox inspection", quantity: 1, unit_price_minor: 500000 };
  // Only fields directly taken from the explicit write fixtures in pilot.spec.js.
  const sampleBodies = Object.freeze({
    "put-contacts-id": {name:"Sandbox Customer Updated",email:"sandbox-customer@example.test"},
    "post-properties": {contact_id:ids.contact,label:"Sandbox second site",line1:"8 Beta Road",timezone:"Africa/Lagos"},
    "post-jobs": {contact_id:ids.contact,property_id:ids.property,title:"Sandbox beta job",job_type:"one_time",currency:"NGN",line_items:[item]},
    "post-jobs-id-visits": {starts_at:"2030-01-15T09:00:00Z",ends_at:"2030-01-15T10:00:00Z",request_id:ids.run_id,visit_instructions:"Synthetic pilot visit"},
    "post-quotes": {contact_id:ids.contact,currency:"NGN",line_items:[item]},
    "post-invoices": {contact_id:ids.contact,currency:"NGN",line_items:[item]},
  });
  const titleByCase = {walkthrough:"Walk through the operation", denied:"Workspace access denied", fixture:"Missing example input"};
  function requestFor(row, scenario) {
    const [id, method, template] = row;
    let path = template.replace(/\{([^}]+)\}/g, (_m,key) => ids[key] ?? ids.id);
    if (id === "get-properties") path += "?contact_id=" + ids.contact;
    if (scenario === "fixture" && template.includes("{")) path = template;
    const hasSample = Object.prototype.hasOwnProperty.call(sampleBodies,id);
    const example = {method,path};
    if (hasSample && scenario === "walkthrough") example.exampleBody = sampleBodies[id];
    const note = method === "GET" ? "This example only reads. No request was sent."
      : hasSample && scenario === "walkthrough" ? "Example JSON comes from a disposable test fixture. No data was written or sent."
      : "Request body omitted. No tested request schema is published for this scenario.";
    return {example,note};
  }
  function simulate(row, scenario) {
    const [, method, template, description, outcome, status] = row;
    const request = requestFor(row,scenario);
    if (scenario === "denied") return {
      request, heading:"Simulated denial · HTTP 403",
      summary:"An existing workspace API key was denied in the isolated run. This example doesn’t contain or check any key.",
      response:{data:null,error:{code:"PREVIEW_PERMISSION_DENIED",message:"Beta access is not available with a workspace key."},meta:null},
    };
    if (scenario === "fixture") return {
      request, heading:"Example input missing · no HTTP request",
      summary: template.includes("{") ? "Resolve each placeholder from authorized test data before attempting an integration." : method === "GET" ? "The teaching fixture intentionally has no available records. This does not describe the live API’s empty result." : "The simulator stopped before building a body. Required fields and validation rules are not published here.",
      response:{data:null,error:{code:"PREVIEW_FIXTURE_MISSING",message:"The offline example has no usable fixture for this scenario."},meta:null},
    };
    if (outcome !== "observed-success") return {
      request, heading:"Dry-run plan · no success claimed",
      summary:description + ". The isolated run did not establish successful execution. The plan shows the method and path without simulating a success.",
      response:null,
    };
    return {
      request, heading:"Simulated success · HTTP " + status,
      summary:description + ". The illustrated status matches the isolated fixture test; this page does not run that test.",
      response:{data:null,error:null,meta:null},
    };
  }
  function element(tag, attrs = {}, text = "") {
    const node = document.createElement(tag);
    for (const [key,value] of Object.entries(attrs)) node.setAttribute(key,value);
    if (text) node.textContent = text;
    return node;
  }
  const panel = element("section",{"class":"beta-simulator","aria-labelledby":"beta-sim-title"});
  const caption = element("p",{"class":"beta-cap"},"OFFLINE SIMULATION");
  const title = element("h4",{"id":"beta-sim-title"},"Try this Beta operation");
  const hint = element("p",{"class":"beta-help"},"Choose a scenario to see the request shape and an illustrative outcome. No API keys, network requests or customer data.");
  const evidence = element("div",{"class":"beta-evidence"});
  const evidenceLabel = element("strong");
  const evidenceNote = element("p");
  const evidenceLink = element("a",{href:"https://github.com/W0l1-stack/CRM/actions/runs/50621592493/job/156200259172"},"Isolated test run on GitHub");
  evidence.append(evidenceLabel,evidenceNote,evidenceLink);
  const controls = element("div",{"class":"beta-controls"});
  const field = element("div",{"class":"beta-field"});
  const label = element("label",{for:"beta-scenario"},"Scenario");
  const select = element("select",{id:"beta-scenario"});
  for (const [value,name] of Object.entries(titleByCase)) select.append(element("option",{value},name));
  field.append(label,select);
  const run = element("button",{type:"button","class":"beta-run"},"Run offline simulation");
  controls.append(field,run);
  const output = element("section",{"class":"beta-output","aria-label":"Simulated result"});
  output.hidden = true;
  const outcome = element("h5",{"class":"beta-outcome","aria-live":"polite"});
  const outcomeNote = element("p",{"class":"beta-outcome-note"});
  const requestLabel = element("h6",{},"Request sketch");
  const requestCode = element("code");
  const requestPre = element("pre",{tabindex:"0","aria-label":"Request sketch"});
  requestPre.append(requestCode);
  const requestNote = element("p",{"class":"beta-meta"});
  const responseWrap = element("div");
  const responseLabel = element("h6",{},"Illustrative response envelope");
  const responseCode = element("code");
  const responsePre = element("pre",{tabindex:"0","aria-label":"Illustrative response envelope"});
  responsePre.append(responseCode);
  const responseNote = element("p",{"class":"beta-meta"},"No endpoint fields are shown. The example error code is local to the simulator, not a LydiaCRM response.");
  responseWrap.append(responseLabel,responsePre,responseNote);
  output.append(outcome,outcomeNote,requestLabel,requestPre,requestNote,responseWrap);
  panel.append(caption,title,hint,evidence,controls,output);
  let active;
  function render() {
    if (!active || !Object.prototype.hasOwnProperty.call(titleByCase,select.value)) return;
    const result = simulate(active,select.value);
    outcome.textContent = result.heading;
    outcomeNote.textContent = result.summary;
    requestCode.textContent = JSON.stringify(result.request.example,null,2);
    requestNote.textContent = result.request.note;
    responseWrap.hidden = !result.response;
    responseCode.textContent = result.response ? JSON.stringify(result.response,null,2) : "";
    output.hidden = false;
  }
  function choose(e) {
    const {id,article} = e.detail ?? {};
    const row = catalog.get(id);
    if (!row || !article) { panel.remove(); active = undefined; return; }
    if (active?.[0] === id && panel.parentNode === article) return;
    active = row;
    select.value = "walkthrough";
    output.hidden = true;
    evidence.dataset.outcome = row[4];
    evidenceLabel.textContent = "Observed in isolation: " + labels[row[4]] + " · HTTP " + row[5];
    evidenceNote.textContent = explanations[row[4]];
    article.append(panel);
  }
  select.addEventListener("change",() => { output.hidden = true; });
  run.addEventListener("click",render);
  document.addEventListener("lydia-api-select",choose);
})();

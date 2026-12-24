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
  const labels = {"observed-success":"Contract passed", "expected-refusal":"Expected product-rule refusal"};
  const explanations = {"observed-success":"This operation passed the isolated hosted sandbox contract. That is not a production pass and does not enable workspace API keys.", "expected-refusal":"The sandbox correctly required an authorized team member for this human action. An API key cannot perform it."};
  // Synthetic example values derived from the QA plan, not customer records or a complete schema.
  const sampleBodies = Object.freeze({"put-contacts-id":{"name":"QA Ada example","email":"ada-qa-example@sandbox.lydiacrm.test","tags":["beta-proof","example-test"]},"post-properties":{"contact_id":"11111111-1111-4111-8111-111111111111","label":"QA HQ","line1":"1 Synthetic Way","city":"Austin","country":"US"},"put-properties-id":{"contact_id":"11111111-1111-4111-8111-111111111111","label":"QA HQ (updated)","line1":"1 Synthetic Way","city":"Austin","country":"US"},"post-pipelines":{"name":"QA pipeline example","stages":[{"id":"new","name":"New","order":0},{"id":"won","name":"Won","order":1,"type":"won"}]},"put-pipelines-id":{"name":"QA pipeline example v2","stages":[{"id":"new","name":"New","order":0},{"id":"quoted","name":"Quoted","order":1},{"id":"won","name":"Won","order":2,"type":"won"}]},"post-deals":{"pipeline_id":"33333333-3333-4333-8333-333333333333","contact_id":"11111111-1111-4111-8111-111111111111","name":"QA deal example","value":1200,"stage_id":"new"},"put-deals-id":{"pipeline_id":"33333333-3333-4333-8333-333333333333","contact_id":"11111111-1111-4111-8111-111111111111","name":"QA deal example","value":1500,"stage_id":"quoted"},"post-tasks":{"title":"QA task example","priority":"normal","due_at":"2030-01-17T09:00:00.000Z","related_object_type":"contact","related_object_id":"11111111-1111-4111-8111-111111111111"},"put-tasks-id":{"title":"QA task example (edited)","priority":"high"},"put-tasks-id-status":{"status":"in_progress"},"put-tasks-id-assignee":{"assignee_user_id":"88888888-8888-4888-8888-888888888888"},"post-tasks-id-dependencies":{"depends_on_task_id":"44444444-4444-4444-8444-444444444444"},"post-forms-id-submissions-submission-request":{"description":"Synthetic request from the QA intake form"},"put-service-requests-id":{"status":"quoted"},"post-tickets":{"contact_id":"11111111-1111-4111-8111-111111111111","subject":"QA ticket example","priority":"normal"},"patch-tickets-id":{"priority":"high"},"post-jobs":{"contact_id":"11111111-1111-4111-8111-111111111111","property_id":"22222222-2222-4222-8222-222222222222","title":"QA job example","currency":"USD","line_items":[{"description":"Gutter clean","quantity":1,"unit_price_minor":12000}]},"put-jobs-id":{"title":"QA job example (edited)","instructions":"Synthetic instructions"},"post-jobs-id-visits":{"starts_at":"2030-01-16T09:00:00.000Z","ends_at":"2030-01-16T10:00:00.000Z","assigned_to":"88888888-8888-4888-8888-888888888888","visit_instructions":"Synthetic visit"},"put-visits-id":{"starts_at":"2030-01-16T09:00:00.000Z","ends_at":"2030-01-16T11:00:00.000Z","assigned_to":"88888888-8888-4888-8888-888888888888","visit_instructions":"Synthetic visit (moved)"},"post-visits-id-complete":{"notes":"Synthetic completion","evidence":{}},"put-visits-id-notes":{"notes":"Synthetic completion (edited)"},"post-quotes":{"contact_id":"11111111-1111-4111-8111-111111111111","currency":"USD","line_items":[{"description":"Roof inspection","quantity":1,"unit_price_minor":9000}]},"put-quotes-id":{"contact_id":"11111111-1111-4111-8111-111111111111","currency":"USD","line_items":[{"description":"Roof inspection","quantity":2,"unit_price_minor":9000}]},"post-invoices":{"contact_id":"11111111-1111-4111-8111-111111111111","currency":"USD","line_items":[{"description":"Sandbox service","quantity":1,"unit_price_minor":5000}]},"put-invoices-id":{"contact_id":"11111111-1111-4111-8111-111111111111","currency":"USD","line_items":[{"description":"Sandbox service","quantity":3,"unit_price_minor":5000}]},"post-jobs-ready-to-invoice-generate":{"selections":[{"job_id":"55555555-5555-4555-8555-555555555555","item_id":"66666666-6666-4666-8666-666666666666","visit_id":"77777777-7777-4777-8777-777777777777"}]}});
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
      summary:"An ordinary Quick Start key is denied on a Beta route. This example doesn’t contain or check any key.",
      response:{data:null,error:{code:"PREVIEW_PERMISSION_DENIED",message:"Beta access is not available with a workspace key."},meta:null},
    };
    if (scenario === "fixture") return {
      request, heading:"Example input missing · no HTTP request",
      summary: template.includes("{") ? "Resolve each placeholder from authorized test data before attempting an integration." : method === "GET" ? "The teaching fixture intentionally has no available records. This does not describe the live API’s empty result." : "The simulator stopped before building a body. Review the tested example fields first; the simulator does not validate a complete schema.",
      response:{data:null,error:{code:"PREVIEW_FIXTURE_MISSING",message:"The offline example has no usable fixture for this scenario."},meta:null},
    };
    if (outcome !== "observed-success") return {
      request, heading:"Expected human-action refusal · HTTP 403",
      summary:description + ". An authorized team member must perform this action in the workspace; a scoped API key is not enough.",
      response:{data:null,error:{code:"PREVIEW_HUMAN_ACTION_REQUIRED",message:"This action must be performed by an authorized team member."},meta:null},
    };
    return {
      request, heading:status === 404 ? "Expected absence · HTTP 404" : "Illustrative contract result · HTTP " + status,
      summary:description + ". The illustrated status matches the isolated fixture test; this page does not run that test.",
      response:status === 404 ? {data:null,error:{code:"PREVIEW_NOT_FOUND",message:"No acceptance evidence exists for the fixture."},meta:null} : {data:null,error:null,meta:null},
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
  const evidenceLink = element("a",{href:"beta.html#evidence-title"},"Hosted sandbox verification summary");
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
    evidenceLabel.textContent = "Hosted sandbox: " + labels[row[4]] + " · example HTTP " + row[5];
    evidenceNote.textContent = explanations[row[4]];
    article.append(panel);
  }
  select.addEventListener("change",() => { output.hidden = true; });
  run.addEventListener("click",render);
  document.addEventListener("lydia-api-select",choose);
})();

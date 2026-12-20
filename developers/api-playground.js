(() => {
  const form = document.querySelector("#fixture-form");
  const op = document.querySelector("#fixture-operation");
  const scenario = document.querySelector("#fixture-case");
  const request = document.querySelector("#fixture-request");
  const status = document.querySelector("#fixture-status");
  const response = document.querySelector("#fixture-response");
  const panel = document.querySelector("#fixture-result");
  const doc = document.querySelector("#fixture-doc");
  const contact = {id: "11111111-1111-4111-8111-111111111111", name: "Preview Contact", email: "preview-contact@example.test"};
  const operations = {
    "list-contacts": ["GET", "/api/v1/contacts?limit=10&offset=0", 200, [contact], {count: 1, total: 1}],
    "read-contact": ["GET", "/api/v1/contacts/" + contact.id, 200, contact, null],
    "create-contact": ["POST", "/api/v1/contacts", 201, contact, null],
    "read-ai-work": ["GET", "/api/v1/ai/work?limit=10", 200, {recommendations: [], escalations: [], overdue_tasks: [], conflicts: [], operational_evidence: {as_of: '2026-12-20T00:00:00Z', facts: [], unavailable: []}}, null],
  };
  const failures = {
    "invalid-key": [401, "Invalid or expired credentials", "unauthorized"],
    "missing-scope": [403, "API key is not authorized for this operation", "forbidden"],
    "invalid-id": [400, "Invalid contact ID", "bad_request"],
    "missing-contact": [404, "Contact not found", "not_found"],
    "invalid-json": [400, "Invalid JSON", "bad_request"],
  };
  function updateScenarios() {
    const standard = ["invalid-key", "missing-scope"];
    if (op.value === "read-contact") standard.push("invalid-id", "missing-contact");
    if (op.value === "create-contact") standard.push("invalid-json");
    scenario.replaceChildren(new Option("Success", "success"), ...standard.map(key => new Option(failures[key][0] + " · " + failures[key][1], key)));
    showRequest();
  }
  function showRequest() {
    let [method, path] = operations[op.value];
    if (scenario.value === "invalid-id") path = "/api/v1/contacts/not-a-uuid";
    if (scenario.value === "missing-contact") path = "/api/v1/contacts/22222222-2222-4222-8222-222222222222";
    let lines = [method + " " + path, "Authorization: Bearer [fictional key]"];
    if (method === "POST") {
      const {name, email} = contact;
      lines.push("Content-Type: application/json", "", scenario.value === "invalid-json" ? '{"name":' : JSON.stringify({name, email}, null, 2));
    }
    doc.href = "#" + op.value;
    request.textContent = lines.join("\n");
    panel.hidden = true;
    status.textContent = "";
  }
  form.addEventListener("submit", event => {
    event.preventDefault();
    const [, , code, data, meta] = operations[op.value];
    const failure = failures[scenario.value];
    const result = failure ? {data: null, error: {code: failure[2], message: failure[1]}, meta: null} : {data, error: null, meta};
    response.textContent = JSON.stringify(result, null, 2);
    panel.hidden = false;
    status.textContent = "HTTP " + (failure ? failure[0] : code) + " · " + (failure ? failure[1] : "Success") + " (sample only)";
  });
  op.addEventListener("change", updateScenarios);
  scenario.addEventListener("change", showRequest);
  updateScenarios();
  form.hidden = false;
})();

// LydiaCRM API contracts: the single source for the reference pages, code
// samples, Try it panel, simulator and OpenAPI file.
//
// Every row was written from the Go handler, its validation and the router, and
// is checked against a running sandbox by tools/probe.cjs. Change a contract
// here, run `node developers/tools/build.cjs`, then run the tests.
//
// $name tokens are synthetic record IDs (see IDS). The probe swaps in records
// that it creates itself; the site shows the synthetic ones.
"use strict";

const IDS = {
  $contact: "11111111-1111-4111-8111-111111111111",
  $property: "22222222-2222-4222-8222-222222222222",
  $pipeline: "33333333-3333-4333-8333-333333333333",
  $task: "44444444-4444-4444-8444-444444444444",
  $job: "55555555-5555-4555-8555-555555555555",
  $item: "66666666-6666-4666-8666-666666666666",
  $visit: "77777777-7777-4777-8777-777777777777",
  $user: "88888888-8888-4888-8888-888888888888",
  $deal: "99999999-9999-4999-8999-999999999999",
  $othertask: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
  $work: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
  $request: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
  $ticket: "dddddddd-dddd-4ddd-8ddd-dddddddddddd",
  $form: "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee",
  $submission: "ffffffff-ffff-4fff-8fff-ffffffffffff",
  $quote: "12121212-1212-4212-8212-121212121212",
  $invoice: "13131313-1313-4313-8313-131313131313",
  $automation: "14141414-1414-4414-8414-141414141414",
  $run: "15151515-1515-4515-8515-151515151515",
};

const f = (name, type, required, description, extra = {}) => ({ name, type, required: !!required, description, ...extra });
const id = (name, token, what) => f(name, "uuid", true, what, { example: token });
const e = (status, code, message, fix) => ({ status, code, message, fix });

const S = { status: "string", dt: "date-time", int: "integer", num: "number", bool: "boolean", uuid: "uuid" };
const LIMIT = (max, def) => f("limit", "integer", false, `How many records to return. A value outside the range uses ${def}.`, { min: 1, max, default: def, lenient: true });
const OFFSET = f("offset", "integer", false, "How many records to skip.", { min: 0, default: 0 });

const LINE = (optional) => [
  f("description", "string", true, "What the line is for.", { maxLength: 500 }),
  f("quantity", "number", true, "Greater than 0.", { max: 1000000 }),
  f("unit_price_minor", "integer", false, "Unit price in the currency's smallest unit, for example 12000 for 120.00 USD. Used instead of unit_price when both are sent."),
  f("unit_price", "number", false, "Unit price in whole currency units, for example 120.00."),
  f("discount_percent", "number", false, "Discount on this line.", { min: 0, max: 100 }),
  f("tax_rate_id", "uuid", false, "A saved tax rate for this line."),
  f("price_book_item_id", "uuid", false, "The price book item that the line came from."),
  ...(optional ? [f("optional", "boolean", false, "The customer can accept the quote with or without this line.", { default: false })] : []),
];
const MONEY = [
  f("tax_rate_id", "uuid", false, "A saved tax rate for the whole document. Send this or tax_percent, not both."),
  f("tax_percent", "number", false, "A one-off tax percentage.", { min: 0, max: 100 }),
  f("discount_percent", "number", false, "Discount on the whole document. Send this or discount_amount_minor, not both.", { min: 0, max: 100 }),
  f("discount_amount_minor", "integer", false, "Discount as an amount in the smallest currency unit."),
  f("lines_carry_tax", "boolean", false, "True when each line names its own tax rate, so that no document tax is added.", { default: false }),
];
const LINES = (optional) => f("line_items", "array", true, "1 to 100 priced lines.", { items: LINE(optional) });
const ADDRESS = [
  f("line1", "string", false, "", { maxLength: 200 }), f("line2", "string", false, "", { maxLength: 200 }), f("line3", "string", false, "", { maxLength: 200 }),
  f("city", "string", false, "", { maxLength: 100 }), f("region", "string", false, "", { maxLength: 100 }), f("postal_code", "string", false, "", { maxLength: 20 }),
  f("country", "string", false, "Country name or 2-letter code."),
];
const CONTACT = (put) => [
  f("name", "string", true, "The contact's full name."),
  f("email", "string", false, "Email address." + (put ? " Cleared when left out." : "")),
  f("phone", "string", false, "Phone number." + (put ? " Cleared when left out." : "")),
  f("company", "string", false, "Company name." + (put ? " Cleared when left out." : "")),
  f("source", "string", false, "Where the contact came from.", { default: "manual" }),
  f("notes", "string", false, "Free-text notes." + (put ? " Cleared when left out." : "")),
  f("custom_fields", "object", false, "Your own key and value pairs." + (put ? " Cleared when left out." : "")),
  f("tags", "string[]", false, "Tag names. A new tag can start an automation that waits for it." + (put ? " Replaces the whole list." : "")),
  f("assigned_to", "uuid", false, "The team member who owns the contact." + (put ? " Cleared when left out." : "")),
  f("is_unsubscribed", "boolean", false, "True stops marketing email to the contact.", { default: false }),
  f("avatar_url", "string", false, "Picture address." + (put ? " Kept when left out." : "")),
  f("website", "string", false, "Website address, with no spaces." + (put ? " Kept when left out, cleared by an empty string." : ""), { maxLength: 255 }),
  f("address", "object", false, "Postal address." + (put ? " Kept when left out." : ""), { items: ADDRESS }),
  f("external_source", "string", false, "The system that external_ref belongs to: lowercase letters, digits and underscores, starting with a letter. Send both or neither.", { maxLength: 32 }),
  f("external_ref", "string", false, "Your own ID for the contact in that system.", { maxLength: 100 }),
];
const SITE = [
  f("label", "string", true, "Short name for the site.", { maxLength: 80 }),
  f("line1", "string", true, "First address line.", { maxLength: 200 }),
  f("line2", "string", false, "Second address line.", { maxLength: 200 }),
  f("city", "string", false, "", { maxLength: 100 }), f("region", "string", false, "State, province or county.", { maxLength: 100 }),
  f("postal_code", "string", false, "", { maxLength: 20 }), f("country", "string", false, "2-letter ISO country code, for example US."),
  f("latitude", "number", false, "Send with longitude or not at all.", { min: -90, max: 90 }), f("longitude", "number", false, "Send with latitude or not at all.", { min: -180, max: 180 }),
  f("timezone", "string", false, "IANA time zone, for example America/Chicago.", { maxLength: 64 }),
  f("access_notes", "string", false, "How to get in. Seen by the team that visits.", { maxLength: 1000 }),
];
const STAGES = f("stages", "array", true, "At least one stage. Each id must be unique in the pipeline.", { items: [
  f("id", "string", true, "Your own ID for the stage, for example new."), f("name", "string", true, "Stage name."), f("order", "integer", false, "Position, from 0.", { default: 0 }),
  f("type", "string", false, "What reaching the stage means. Worked out from the name when left out.", { enum: ["open", "won", "lost"] }),
] });
const DEAL = [
  f("name", "string", true, "Deal name."), f("pipeline_id", "uuid", true, "The pipeline that the deal is in."), f("contact_id", "uuid", true, "The customer."),
  f("stage_id", "string", true, "The id of a stage in that pipeline."), f("value", "number", false, "Deal value in whole currency units.", { default: 0 }),
  f("probability", "integer", false, "Chance of winning, as a percentage.", { min: 0, max: 100 }), f("close_date", "date-time", false, "Expected close."),
  f("notes", "string", false, "Free-text notes."), f("assigned_to", "uuid", false, "An active team member."),
];
const RELATED = ["account", "contact", "pipeline", "deal", "conversation", "message", "campaign", "appointment_type", "appointment", "automation", "form", "form_submission", "account_integration", "google_integration", "payment_request", "task", "approval", "organization", "call", "business_document", "job", "service_property"];
const PRIORITY = ["low", "normal", "high", "urgent"];
const TASK_STATUS = ["open", "in_progress", "review", "blocked", "done", "cancelled"];
const VISIT_TIMES = [
  f("starts_at", "date-time", true, "When the visit starts."), f("ends_at", "date-time", true, "When the visit ends: after starts_at, and within 24 hours of it."),
];

const NF = (what) => e(404, "not_found", `${what} not found`, `Check the ID. A record in another workspace, or in a branch that the key cannot reach, also answers 404.`);
const VAL = (message, fix) => e(400, "validation_error", message, fix);
const RULE = (message, fix) => ({ ...VAL(message, fix), keep: true });
const JSONERR = e(400, "bad_request", "invalid JSON body", "Send valid JSON with Content-Type: application/json.");
const UUIDERR = (m = "invalid id") => e(400, "bad_request", m, "Send the full UUID in the path.");
const LOCKED = (what) => e(409, "conflict", `only a draft ${what} can be edited`, `Read the ${what} first. Once it is sent, a team member changes it in LydiaCRM.`);

const F1 = "Contacts, tags and sites", F2 = "Pipeline and deals", F3 = "Tasks", F4 = "Work and AI Work", F5 = "Requests and support", F6 = "Forms and bookings", F7 = "Jobs and visits", F8 = "Quotes and invoices", F9 = "Automation visibility";
const ops = [];
function op(oid, family, method, path, title, use, scope, spec) {
  ops.push({ id: oid, family, method, path: "/api/v1" + path, title, use, scope, stage: /^beta:/.test(scope) ? "beta" : "quickstart", pathParams: [], query: [], body: null, example: {}, status: 200, errors: [], notes: [], ...spec });
}

// ------------------------------------------------- contacts, tags and sites
op("get-contacts", F1, "GET", "/contacts", "List contacts", "Find contacts, or sync them to another tool a page at a time.", "contacts:read", {
  query: [
    f("search", "string", false, "Text to find in name, email, phone or company.", { maxLength: 400 }), f("tag", "string", false, "Only contacts with this tag.", { maxLength: 200 }),
    LIMIT(200, 50), OFFSET, f("sort", "string", false, "Order of the page.", { enum: ["newest", "oldest", "name", "updated"], default: "newest" }),
    f("lifecycle", "string", false, "Current or archived contacts.", { enum: ["active", "archived"] }), f("consent", "string", false, "Marketing consent.", { enum: ["opted_out", "not_opted_out"] }),
    f("source", "string", false, "Only contacts from this source.", { maxLength: 100 }), f("owner", "uuid", false, "Only contacts owned by this team member."), f("unassigned", "boolean", false, "true for contacts with no owner."),
  ],
  example: { query: { limit: 25, sort: "newest" } },
  notes: ["Paging starts only when you send limit, offset or lifecycle. Without any of them the answer holds every contact, archived ones included, newest first.", "meta.count is the number returned. In paged answers meta.total is the number that match."],
  errors: [VAL("the filter that is wrong is named", "Use a value from the table above.")],
});
op("post-contacts", F1, "POST", "/contacts", "Create a contact", "Add a lead from a form, a spreadsheet or another CRM.", "contacts:write", {
  body: CONTACT(false), status: 201, example: { body: { name: "Ada Example", email: "ada@example.test", phone: "+15555550123", tags: ["website-lead"] } },
  notes: ["Creating a contact can start automations with the New contact trigger.", "LydiaCRM does not merge duplicates on this call. Search by email first if your source can repeat."],
  errors: [JSONERR, VAL("name is required", "Send a name that is not empty."), e(402, "plan_limit", "the plan's contact limit is reached", "Archive contacts or change the plan in LydiaCRM.")],
});
op("get-contacts-id", F1, "GET", "/contacts/{id}", "Read one contact", "Load the full record before you change it.", "contacts:read", { pathParams: [id("id", "$contact", "Contact ID.")], errors: [UUIDERR(), NF("contact")] });
op("put-contacts-id", F1, "PUT", "/contacts/{id}", "Update a contact", "Replace a contact's details with the version you hold.", "beta:contacts:write", {
  pathParams: [id("id", "$contact", "Contact ID.")], body: CONTACT(true), example: { body: { name: "Ada Example", email: "ada@example.test", tags: ["website-lead", "vip"] } },
  notes: ["This replaces the contact. Read it first, change what you need and send the whole record back.", "Adding or removing a tag can start automations that wait for it."],
  errors: [UUIDERR(), JSONERR, VAL("name is required", "Send a name that is not empty."), NF("contact")],
});
op("get-contacts-id-timeline", F1, "GET", "/contacts/{id}/timeline", "Read a contact's timeline", "Show what has happened with a customer, newest first.", "beta:contacts:read", {
  pathParams: [id("id", "$contact", "Contact ID.")], query: [LIMIT(200, 100)], example: { query: { limit: 20 } },
  notes: ["Entry types are message, deal, appointment, visit, form, call, webhook, quote, invoice and job."], errors: [UUIDERR(), NF("contact")],
});
op("get-properties", F1, "GET", "/properties", "List service sites", "Find the addresses where you do work for a customer.", "beta:sites:read", {
  query: [f("contact_id", "uuid", false, "Sites of this contact. Send this or organization_id."), f("organization_id", "uuid", false, "Sites of this organization. Send this or contact_id."), f("include_archived", "boolean", false, "true to include archived sites.", { default: false })],
  example: { query: { contact_id: "$contact" } }, errors: [RULE("contact_id or organization_id is required", "Send one of the two.")],
});
op("post-properties", F1, "POST", "/properties", "Create a service site", "Save an address before you book a job there.", "beta:sites:write", {
  body: [f("contact_id", "uuid", false, "The owner. Send exactly one of contact_id and organization_id."), f("organization_id", "uuid", false, "The owning organization, in place of contact_id."), ...SITE], status: 201,
  example: { body: { contact_id: "$contact", label: "Head office", line1: "1 Example Way", city: "Austin", region: "TX", country: "US" } },
  errors: [VAL("label is required", "Send a label and line1, and exactly one owner."), NF("contact"), e(409, "conflict", "the Jobs module is off", "An owner turns on Jobs in LydiaCRM.")],
});
op("put-properties-id", F1, "PUT", "/properties/{id}", "Update a service site", "Correct an address, or archive a site that you no longer visit.", "beta:sites:write", {
  pathParams: [id("id", "$property", "Site ID.")], body: [...SITE, f("archived", "boolean", false, "true archives the site and false restores it. Unchanged when left out.")],
  example: { body: { label: "Head office", line1: "1 Example Way", city: "Austin", region: "TX", country: "US", access_notes: "Ring the side bell" } },
  notes: ["Optional address fields that you leave out are cleared.", "The owner cannot be changed. contact_id and organization_id are ignored here."],
  errors: [VAL("label is required", "Send label and line1 every time."), NF("site")],
});
op("get-tags", F1, "GET", "/tags", "List tags", "Fill a tag picker, or check how often each tag is used.", "beta:tags:read", { notes: ["This list has no paging or filters."] });

// ------------------------------------------------------- pipeline and deals
op("get-pipelines", F2, "GET", "/pipelines", "List pipelines", "Get the pipeline and stage IDs that deals need.", "beta:pipelines:read", { notes: ["This list has no paging or filters."] });
op("post-pipelines", F2, "POST", "/pipelines", "Create a pipeline", "Set up a sales process with its own stages.", "beta:pipelines:write", {
  body: [f("name", "string", true, "Pipeline name."), STAGES], status: 201, example: { body: { name: "Commercial sales", stages: [{ id: "new", name: "New", order: 0 }, { id: "quoted", name: "Quoted", order: 1 }, { id: "won", name: "Won", order: 2, type: "won" }] } },
  errors: [JSONERR, VAL("name and at least one stage are required", "Send a name and one or more stages with unique ids."), e(402, "plan_limit", "the plan's pipeline limit is reached", "Change the plan in LydiaCRM.")],
});
op("get-pipelines-id", F2, "GET", "/pipelines/{id}", "Read a pipeline", "Check the current stages before you move a deal.", "beta:pipelines:read", { pathParams: [id("id", "$pipeline", "Pipeline ID.")], errors: [UUIDERR(), NF("pipeline")] });
op("put-pipelines-id", F2, "PUT", "/pipelines/{id}", "Update a pipeline", "Rename a pipeline, or add and reorder its stages.", "beta:pipelines:write", {
  pathParams: [id("id", "$pipeline", "Pipeline ID.")], body: [f("name", "string", true, "Pipeline name."), STAGES],
  example: { body: { name: "Commercial sales", stages: [{ id: "new", name: "New", order: 0 }, { id: "quoted", name: "Quoted", order: 1 }, { id: "won", name: "Won", order: 2, type: "won" }, { id: "lost", name: "Lost", order: 3, type: "lost" }] } },
  notes: ["stages replaces the whole list. Keep the id of every stage that still holds deals."], errors: [UUIDERR(), VAL("name and at least one stage are required", "Send both every time."), NF("pipeline")],
});
op("get-deals", F2, "GET", "/deals", "List deals", "Report on a pipeline, or find one customer's deals.", "beta:deals:read", {
  query: [f("search", "string", false, "Text to find.", { maxLength: 200 }), f("pipeline_id", "uuid", false, "Only deals in this pipeline."), f("stage_id", "string", false, "Only deals in this stage.", { maxLength: 200 }), f("assigned_to", "uuid", false, "Only deals owned by this team member.")],
  example: { query: { pipeline_id: "$pipeline", stage_id: "new" } }, notes: ["This list has no paging. Filter it to keep the answer small."], errors: [VAL("a filter is not valid", "Send UUIDs for pipeline_id and assigned_to.")],
});
op("post-deals", F2, "POST", "/deals", "Create a deal", "Open an opportunity for a contact.", "beta:deals:write", {
  body: DEAL, status: 201, example: { body: { name: "Office roof repair", pipeline_id: "$pipeline", contact_id: "$contact", stage_id: "new", value: 1200 } },
  notes: ["Creating a deal can start automations with the New deal trigger."],
  errors: [JSONERR, RULE("choose a stage in this workspace's pipeline", "Read the pipeline and use one of its stage ids."), VAL("probability must be between 0 and 100", "Send a whole percentage.")],
});
op("get-deals-id", F2, "GET", "/deals/{id}", "Read one deal", "Load a deal before you change it.", "beta:deals:read", { pathParams: [id("id", "$deal", "Deal ID.")], errors: [UUIDERR(), NF("deal")] });
op("put-deals-id", F2, "PUT", "/deals/{id}", "Update or move a deal", "Move a deal to another stage, or change its value.", "beta:deals:write", {
  pathParams: [id("id", "$deal", "Deal ID.")], body: DEAL, example: { body: { name: "Office roof repair", pipeline_id: "$pipeline", contact_id: "$contact", stage_id: "quoted", value: 1500 } },
  notes: ["This replaces the deal. Optional fields that you leave out are cleared.", "A move to another stage can start automations for deal moved, won or lost."],
  errors: [UUIDERR(), RULE("choose a stage in this workspace's pipeline", "Read the pipeline and use one of its stage ids."), NF("deal")],
});

// -------------------------------------------------------------------- tasks
op("get-tasks", F3, "GET", "/tasks", "List tasks", "Show open work, or find tasks that are overdue.", "beta:tasks:read", {
  query: [
    f("view", "string", false, "A ready-made filter.", { enum: ["open", "team", "mine", "overdue", "done", "completed"] }), f("search", "string", false, "Text to find.", { maxLength: 400 }),
    f("status", "string", false, "One or more, separated by commas.", { enum: TASK_STATUS, multi: true }), f("priority", "string", false, "One or more, separated by commas.", { enum: PRIORITY, multi: true }),
    f("source", "string", false, "Who made the task. One or more, separated by commas.", { enum: ["manual", "lydia", "automation"], multi: true }), f("type", "string", false, "Type of the linked record. One or more, separated by commas.", { enum: RELATED, multi: true }),
    f("assignee_user_id", "string", false, "A team member's UUID, or none for unassigned tasks. me needs a signed-in person."), f("limit", "integer", false, "How many records to return.", { min: 1, max: 500, default: 200 }), OFFSET,
  ],
  example: { query: { view: "overdue", limit: 50 } }, notes: ["meta holds total, limit, offset and counts for each view."], errors: [VAL("limit must be between 1 and 500", "Use a value from the table above.")],
});
op("post-tasks", F3, "POST", "/tasks", "Create a task", "Ask someone to follow up on a contact, deal or job.", "beta:tasks:write", {
  body: [
    f("title", "string", true, "What needs doing."), f("description", "string", false, "More detail."), f("status", "string", false, "Starting status.", { enum: TASK_STATUS, default: "open" }), f("priority", "string", false, "", { enum: PRIORITY, default: "normal" }),
    f("due_at", "date-time", false, "When it is due."), f("assignee_user_id", "uuid", false, "An active team member."),
    f("related_object_type", "string", false, "Type of the record that the task is about. Send it with related_object_id.", { enum: RELATED }), f("related_object_id", "uuid", false, "ID of that record."),
  ], status: 201, example: { body: { title: "Call Ada about the quote", priority: "high", due_at: "2030-01-17T09:00:00Z", related_object_type: "contact", related_object_id: "$contact" } },
  errors: [JSONERR, VAL("title is required", "Send a title that is not empty."), VAL("status or priority is not one of the accepted values", "Use a value from the table above.")],
});
op("get-tasks-id", F3, "GET", "/tasks/{id}", "Read one task", "Check a task's status and what it waits on.", "beta:tasks:read", { pathParams: [id("id", "$task", "Task ID.")], errors: [UUIDERR(), NF("task")] });
op("put-tasks-id", F3, "PUT", "/tasks/{id}", "Update a task", "Change a task's title, detail, priority or due date.", "beta:tasks:write", {
  pathParams: [id("id", "$task", "Task ID.")], body: [
    f("title", "string", true, "What needs doing."), f("description", "string", false, "Cleared when left out."), f("priority", "string", false, "Goes back to normal when left out.", { enum: PRIORITY, default: "normal" }), f("due_at", "date-time", false, "Cleared when left out."),
    f("related_object_type", "string", false, "Unchanged when left out. Send null for both to unlink.", { enum: RELATED, nullable: true }), f("related_object_id", "uuid", false, "Send with related_object_type.", { nullable: true }),
  ], example: { body: { title: "Call Ada about the revised quote", priority: "urgent", due_at: "2030-01-17T09:00:00Z" } },
  notes: ["status and assignee_user_id are ignored here. Use the two calls below for them."], errors: [UUIDERR(), VAL("title is required", "Send the title every time."), NF("task")],
});
op("put-tasks-id-status", F3, "PUT", "/tasks/{id}/status", "Change a task's status", "Start, finish or cancel a task.", "beta:tasks:write", {
  pathParams: [id("id", "$task", "Task ID.")], body: [f("status", "string", true, "The new status.", { enum: TASK_STATUS })], example: { body: { status: "in_progress" } },
  notes: ["A blocked task can go to open, in_progress or cancelled. A done or cancelled task cannot change again.", "Sending the status that the task already has changes nothing and answers 200."],
  errors: [VAL("status is not one of the accepted values", "Use a value from the table above."), e(409, "invalid_transition", "the task cannot move to that status", "Read the task and choose an allowed next status."), e(409, "waiting_on_tasks", "the task waits on other tasks", "Finish its dependencies first."), NF("task")],
});
op("put-tasks-id-assignee", F3, "PUT", "/tasks/{id}/assignee", "Assign a task", "Give a task to a team member, or unassign it.", "beta:tasks:write", {
  pathParams: [id("id", "$task", "Task ID.")], body: [f("assignee_user_id", "uuid", false, "An active team member. null, or leaving it out, unassigns the task.", { nullable: true })], example: { body: { assignee_user_id: "$user" } },
  errors: [RULE("the assignee must be an active member of this workspace", "Check the team member's ID."), NF("task")],
});
op("get-tasks-id-dependencies", F3, "GET", "/tasks/{id}/dependencies", "List what a task waits on", "See which tasks must finish first.", "beta:tasks:read", { pathParams: [id("id", "$task", "Task ID.")], errors: [UUIDERR(), NF("task")] });
op("post-tasks-id-dependencies", F3, "POST", "/tasks/{id}/dependencies", "Add a dependency", "Hold a task until another one is done.", "beta:tasks:write", {
  pathParams: [id("id", "$task", "The task that has to wait.")], body: [f("depends_on_task_id", "uuid", true, "The task that must finish first.")], status: 201, example: { body: { depends_on_task_id: "$othertask" } },
  errors: [RULE("a task cannot depend on itself or make a loop", "Choose a different task."), e(409, "conflict", "the dependency already exists", "Nothing to do."), NF("task")],
});

// --------------------------------------------------------- work and AI work
op("get-action-center", F4, "GET", "/action-center", "Read the Action Center", "Show what needs a person's attention today.", "beta:work:read", { notes: ["severity runs from 1 to 3.", "unavailable names any source that could not be read, so an empty list is not a promise that nothing is wrong."] });
op("get-ai-work", F4, "GET", "/ai/work", "Read open AI Work", "Bring Lydia's open suggestions into another dashboard.", "ai-work:read", {
  query: [LIMIT(200, 50)], example: { query: { limit: 20 } }, notes: ["The answer groups recommendations, escalations, overdue_tasks, conflicts and operational_evidence."],
});
op("get-ai-work-history", F4, "GET", "/ai/work/history", "Read AI Work history", "Review what was approved or declined, and by whom.", "beta:work:read", { query: [LIMIT(200, 50)], example: { query: { limit: 20 } } });
op("get-ai-work-id", F4, "GET", "/ai/work/{id}", "Read one AI Work item", "See the reason and evidence behind a suggestion.", "beta:work:read", { pathParams: [id("id", "$work", "AI Work item ID.")], errors: [UUIDERR(), NF("work item")] });

// ----------------------------------------------------- requests and support
const REQ_STATUS = ["new", "quoted", "scheduled", "declined", "closed"];
op("get-service-requests", F5, "GET", "/service-requests", "List service requests", "Find new requests that need a quote or a visit.", "beta:requests:read", {
  query: [f("status", "string", false, "Only requests with this status.", { enum: REQ_STATUS })], example: { query: { status: "new" } }, notes: ["Returns the newest 200 at most. There is no paging."], errors: [VAL("status is not one of the accepted values", "Use a value from the table above.")],
});
op("get-service-requests-id", F5, "GET", "/service-requests/{id}", "Read one service request", "Open the details before you quote.", "beta:requests:read", { pathParams: [id("id", "$request", "Service request ID.")], errors: [NF("request")] });
op("put-service-requests-id", F5, "PUT", "/service-requests/{id}", "Change a request's status", "Mark a request quoted, scheduled, declined or closed.", "beta:requests:write", {
  pathParams: [id("id", "$request", "Service request ID.")], body: [f("status", "string", true, "The new status.", { enum: REQ_STATUS })], example: { body: { status: "quoted" } },
  errors: [e(400, "bad_request", "invalid request", "Send a full UUID and an accepted status."), NF("request")],
});
const TICKET_STATUS = ["open", "pending", "resolved", "closed"];
op("get-tickets", F5, "GET", "/tickets", "List support tickets", "Watch the queue, or find tickets that are late.", "beta:tickets:read", {
  query: [
    f("status", "string", false, "Open shows both open and pending tickets.", { enum: [...TICKET_STATUS, "all"], default: "open" }), f("priority", "string", false, "", { enum: PRIORITY }),
    f("sort", "string", false, "", { enum: ["urgency", "updated", "newest", "oldest"], default: "urgency" }), f("search", "string", false, "Text to find.", { maxLength: 400 }),
    f("contact_id", "uuid", false, "Only this customer's tickets."), f("conversation_id", "uuid", false, "Only tickets from this conversation."), f("unassigned", "boolean", false, "true for tickets with no owner."), f("breached", "boolean", false, "true for tickets past their target time."), LIMIT(300, 300), OFFSET,
  ], example: { query: { status: "open", sort: "urgency", limit: 50 } }, errors: [VAL("a filter is not valid", "Use a value from the table above.")],
});
op("post-tickets", F5, "POST", "/tickets", "Create a support ticket", "Log a problem for a customer.", "beta:tickets:write", {
  body: [
    f("contact_id", "uuid", true, "The customer."), f("subject", "string", true, "Short summary.", { maxLength: 200 }), f("priority", "string", false, "", { enum: PRIORITY, default: "normal" }), f("assigned_to", "uuid", false, "A team member who handles tickets."),
    f("conversation_id", "uuid", false, "The conversation it came from."), f("job_id", "uuid", false, "A job for this customer."), f("service_request_id", "uuid", false, "A request from this customer."),
  ], status: 201, example: { body: { contact_id: "$contact", subject: "Leak came back after the repair", priority: "high" } },
  notes: ["When the conversation already has a live ticket, that ticket comes back with 201 and no second one is made."],
  errors: [VAL("subject is required", "Send a subject of 1 to 200 characters."), NF("contact")],
});
op("get-tickets-id", F5, "GET", "/tickets/{id}", "Read one ticket", "See a ticket with its events, conversation, jobs and open invoices.", "beta:tickets:read", { pathParams: [id("id", "$ticket", "Ticket ID.")], errors: [NF("ticket")] });
op("patch-tickets-id", F5, "PATCH", "/tickets/{id}", "Update a ticket", "Change only the fields that you send.", "beta:tickets:write", {
  pathParams: [id("id", "$ticket", "Ticket ID.")], body: [
    f("status", "string", false, "", { enum: TICKET_STATUS }), f("priority", "string", false, "", { enum: PRIORITY }), f("assigned_to", "uuid", false, "A team member who handles tickets."), f("unassign", "boolean", false, "true removes the owner."), f("responded", "boolean", false, "true records that the customer had a first reply."),
  ], example: { body: { status: "pending", priority: "normal" } }, errors: [VAL("status or priority is not one of the accepted values", "Use a value from the table above."), NF("ticket")],
});
op("post-forms-id-submissions-submission-request", F5, "POST", "/forms/{id}/submissions/{submission}/request", "Turn a submission into a request", "Start work from a form that a customer filled in.", "beta:requests:write", {
  pathParams: [id("id", "$form", "Form ID."), id("submission", "$submission", "Submission ID.")], body: [f("description", "string", true, "What the customer needs, 3 to 4,000 characters.", { minLength: 3, maxLength: 4000 })], status: 201, example: { body: { description: "Gutter cleaning at the head office" } },
  notes: ["Answers 200 instead of 201, with the existing request, when the submission already has one. It is safe to repeat.", "This call rejects any field other than description."],
  errors: [VAL("description must be 3 to 4,000 characters", "Send only description."), NF("submission")],
});

// ------------------------------------------------------- forms and bookings
op("get-forms", F6, "GET", "/forms", "List forms", "Find the form whose submissions you want.", "beta:forms:read", { notes: ["This list has no paging or filters."] });
op("get-forms-id", F6, "GET", "/forms/{id}", "Read one form", "Get the field names that submissions use.", "beta:forms:read", { pathParams: [id("id", "$form", "Form ID.")], errors: [UUIDERR(), NF("form")] });
op("get-forms-id-submissions", F6, "GET", "/forms/{id}/submissions", "List form submissions", "Copy answers to a spreadsheet or another tool.", "beta:forms:read", {
  pathParams: [id("id", "$form", "Form ID.")], query: [f("submission_id", "uuid", false, "Only this submission."), f("search", "string", false, "Text to find.", { maxLength: 400 }), LIMIT(200, 50), OFFSET], example: { query: { limit: 50 } },
  notes: ["values holds the answers under the form's own field names. They are personal data, so store them with care."], errors: [UUIDERR(), NF("form")],
});
op("get-appointment-types", F6, "GET", "/appointment-types", "List appointment types", "Show what customers can book.", "beta:bookings:read", { notes: ["This list has no paging or filters."] });
op("get-appointments", F6, "GET", "/appointments", "List appointments", "Copy bookings to another calendar.", "beta:bookings:read", { notes: ["Sorted by start time, earliest first. This list has no paging or filters.", "The answer holds only the branches that the key can reach."] });

// --------------------------------------------------------- jobs and visits
const JOB_STATUS = ["unscheduled", "scheduled", "in_progress", "to_invoice", "on_hold", "completed", "cancelled"];
const JOB_COMMON = [f("property_id", "uuid", false, "A site of the same customer."), f("instructions", "string", false, "Notes for the team.", { maxLength: 4000 })];
const EXT = [f("external_source", "string", false, "The system that external_ref belongs to. Needs external_ref.", { maxLength: 60 }), f("external_ref", "string", false, "Your own ID for the job.", { maxLength: 120 })];
const JOFF = e(409, "conflict", "the Jobs module is off", "An owner turns on Jobs in LydiaCRM.");
op("get-jobs", F7, "GET", "/jobs", "List jobs", "Find work by status, customer or next visit.", "beta:jobs:read", {
  query: [
    f("status", "string", false, "One or more, separated by commas.", { enum: JOB_STATUS, multi: true }), f("lifecycle", "string", false, "", { enum: ["active", "on_hold", "completed", "cancelled"] }), f("job_type", "string", false, "", { enum: ["one_time", "recurring", "unclassified"] }),
    f("contract_state", "string", false, "Recurring work by contract date.", { enum: ["expired", "expiring", "review_due", "ongoing"] }), f("search", "string", false, "Text to find.", { maxLength: 100 }), f("contact_id", "uuid", false, "Only this customer's jobs."), f("assigned_to", "uuid", false, "Only this team member's jobs."), f("property_id", "uuid", false, "Only jobs at this site."),
    f("external_source", "string", false, "Use with external_ref."), f("external_ref", "string", false, "Find a job by your own ID."), f("unassigned", "boolean", false, "true for jobs with no one assigned."), f("upcoming_visit", "boolean", false, "true for jobs with a visit ahead."), f("archived", "boolean", false, "true for archived jobs."),
    f("sort", "string", false, "", { enum: ["newest", "oldest", "customer", "next_visit", "number", "title", "updated"], default: "newest" }), LIMIT(200, 100), OFFSET,
  ], example: { query: { status: "scheduled,in_progress", sort: "next_visit", limit: 50 } },
  notes: ["Amounts in job answers read 0 for an API key, and line items have no prices. Use the quote and invoice calls for amounts."],
  errors: [VAL("a filter is not valid", "Use a value from the table above."), e(403, "forbidden", "money filters need a person with access to prices", "Remove billing_status, payment_status, to_invoice, quote_id and outstanding_balance."), JOFF],
});
op("post-jobs", F7, "POST", "/jobs", "Create a job", "Turn an order from another system into scheduled work.", "beta:jobs:write", {
  body: [f("contact_id", "uuid", true, "The customer."), f("title", "string", true, "Job title.", { maxLength: 200 }), f("currency", "string", true, "3-letter ISO 4217 code, for example USD."), LINES(false), ...JOB_COMMON, f("assigned_to", "uuid", false, "The team member who does the work."), f("job_type", "string", false, "", { enum: ["one_time", "recurring", "unclassified"] }), ...MONEY, ...EXT], status: 201,
  example: { body: { contact_id: "$contact", property_id: "$property", title: "Gutter cleaning", currency: "USD", line_items: [{ description: "Gutter clean", quantity: 1, unit_price_minor: 12000 }] } },
  notes: ["The job starts in the first branch that the key can reach.", "Send external_source and external_ref to make a repeat safe: the second call answers 409."],
  errors: [VAL("title is required", "Send contact_id, title, currency and at least one line."), NF("contact"), e(409, "conflict", "a job with this external reference exists", "Find it with GET /jobs?external_ref=…"), JOFF],
});
op("get-jobs-id", F7, "GET", "/jobs/{id}", "Read one job", "See a job with its visits.", "beta:jobs:read", { pathParams: [id("id", "$job", "Job ID.")], notes: ["For an API key, amounts read 0, billing is null and line items have no prices. Use the quote and invoice calls for amounts."], errors: [NF("job")] });
op("put-jobs-id", F7, "PUT", "/jobs/{id}", "Update a job", "Change a job's title, instructions or site.", "beta:jobs:write", {
  pathParams: [id("id", "$job", "Job ID.")], body: [f("title", "string", true, "Job title.", { maxLength: 200 }), f("property_id", "uuid", false, "Cleared when left out."), f("instructions", "string", false, "Cleared when left out.", { maxLength: 4000 }), f("job_type", "string", false, "Kept when left out.", { enum: ["one_time", "recurring", "unclassified"] }), ...EXT],
  example: { body: { title: "Gutter cleaning and check", property_id: "$property", instructions: "Bring the long ladder" } },
  errors: [VAL("title is required", "Send the title every time."), NF("job"), e(409, "conflict", "a completed or cancelled job cannot be edited", "Reopen it in LydiaCRM first.")],
});
op("get-jobs-id-dispatch-eligibility", F7, "GET", "/jobs/{id}/dispatch-eligibility", "Check who can do a job", "Check skills and documents before you book a visit.", "beta:jobs:read", {
  pathParams: [id("id", "$job", "Job ID.")], query: [f("people", "string", false, "Team member UUIDs separated by commas. The first 20 are used."), f("starts_at", "date-time", false, "Planned start."), f("ends_at", "date-time", false, "Planned end.")],
  example: { query: { people: "$user", starts_at: "2030-01-16T09:00:00Z", ends_at: "2030-01-16T10:00:00Z" } }, errors: [NF("job")],
});
const REPEAT = f("repeat", "object", false, "Makes a series.", { items: [f("every", "string", true, "", { enum: ["day", "week", "2weeks", "month", "quarter", "year"] }), f("count", "integer", false, "How many visits. Send this or until.", { min: 1, max: 52 }), f("until", "date", false, "Last date, as YYYY-MM-DD.")] });
op("post-jobs-id-visits", F7, "POST", "/jobs/{id}/visits", "Schedule a visit", "Book one visit or a repeating series.", "beta:jobs:write", {
  pathParams: [id("id", "$job", "Job ID.")], body: [...VISIT_TIMES, f("assigned_to", "uuid", false, "Who does the visit. Needed when the job has no assignee."), f("additional_assignees", "uuid[]", false, "Up to 5 more people."), f("visit_instructions", "string", false, "Notes for this visit.", { maxLength: 2000 }), f("property_id", "uuid", false, "A different site for this visit."), f("confirm_clashes", "boolean", false, "true saves even when someone is already booked.", { default: false }), f("request_id", "uuid", false, "Your own ID for this attempt. Repeating it does not book twice."), REPEAT],
  example: { body: { starts_at: "2030-01-16T09:00:00Z", ends_at: "2030-01-16T10:00:00Z", assigned_to: "$user", visit_instructions: "Call on arrival" } },
  notes: ["Success is 200, not 201. Check saved in the answer.", "saved: false with clashes means that nothing was booked. Choose another time, or send confirm_clashes: true."],
  errors: [RULE("choose who does the visit", "Send assigned_to, or assign the job first."), RULE("the visit must end after it starts", "Keep the visit within 24 hours."), e(403, "forbidden", "ongoing series need a person", "Send count or until in repeat."), NF("job"), e(409, "conflict", "the visit is a duplicate or outside the contract dates", "Read the job's visits first.")],
});
const DAYS = [f("days", "integer", false, "How many days ahead to look.", { min: 1, max: 42, default: 14 }), f("branch_id", "uuid", false, "Only this branch. It must be one that the key can reach.")];
op("get-visits-unassigned", F7, "GET", "/visits/unassigned", "List unassigned visits", "Find visits that still need a person.", "beta:jobs:read", { query: DAYS, example: { query: { days: 14 } }, notes: ["limit_reached: true means that there are more visits than the answer holds."], errors: [VAL("days must be between 1 and 42", "Use a value from the table above.")] });
op("get-visits-due", F7, "GET", "/visits/due", "List repeat visits that could not be booked", "Find visits in a series that clash and need a decision.", "beta:jobs:read", { query: DAYS, example: { query: { days: 14 } }, errors: [VAL("days must be between 1 and 42", "Use a value from the table above.")] });
op("put-visits-id", F7, "PUT", "/visits/{id}", "Move or reassign a visit", "Change when a visit happens or who does it.", "beta:jobs:write", {
  pathParams: [id("id", "$visit", "Visit ID.")], body: [...VISIT_TIMES, f("assigned_to", "uuid", false, "Kept when left out."), f("additional_assignees", "uuid[]", false, "Up to 5 more people."), f("visit_instructions", "string", false, "Cleared when left out.", { maxLength: 2000 }), f("confirm_clashes", "boolean", false, "true saves even when someone is already booked.", { default: false })],
  example: { body: { starts_at: "2030-01-16T13:00:00Z", ends_at: "2030-01-16T14:00:00Z", visit_instructions: "Moved to the afternoon" } },
  notes: ["Only a scheduled visit can move.", "saved: false with clashes means that nothing changed."],
  errors: [RULE("the visit must end after it starts", "Send both times."), e(403, "forbidden", "reschedule_reason, expected_occurrence and request_id need a signed-in person", "Leave those fields out."), NF("visit"), e(409, "conflict", "the visit is no longer scheduled", "Read the job to see its state.")],
});
op("post-visits-id-complete", F7, "POST", "/visits/{id}/complete", "Complete a visit", "Shown so that you can plan for it. Only a team member can do this.", "beta:jobs:write", {
  pathParams: [id("id", "$visit", "Visit ID.")], body: [f("notes", "string", false, "What was done.", { maxLength: 4000 }), f("photo_upload_ids", "uuid[]", false, "Photos that were uploaded in the app."), f("evidence", "object", false, "Checklist, before and after photos, and the customer's sign-off.")],
  example: { body: { notes: "Work finished", evidence: {} } }, status: 403, refusal: true,
  notes: ["An API key always gets 403, whatever its scopes. A person who was there confirms the work, so that the record and the invoice can be trusted.", "The body is the one that the LydiaCRM app sends for a signed-in team member."],
  errors: [e(403, "forbidden", "a team member completes a visit, not an API key", "Ask the team member to complete it in LydiaCRM. Watch GET /jobs/{id} for the change.")],
});
op("put-visits-id-notes", F7, "PUT", "/visits/{id}/notes", "Edit a visit's notes", "Shown so that you can plan for it. Only a team member can do this.", "beta:jobs:write", {
  pathParams: [id("id", "$visit", "Visit ID.")], body: [f("notes", "string", false, "The corrected notes.", { maxLength: 4000 })], example: { body: { notes: "Corrected notes" } }, status: 403, refusal: true,
  notes: ["An API key always gets 403, whatever its scopes. Completion notes are a team member's own account of the work."],
  errors: [e(403, "forbidden", "a team member edits a visit's notes, not an API key", "Ask the team member to edit them in LydiaCRM.")],
});

// ------------------------------------------------------ quotes and invoices
op("get-quotes", F8, "GET", "/quotes", "List quotes", "Follow up quotes that wait for an answer.", "beta:quotes:read", {
  query: [f("status", "string", false, "", { enum: ["draft", "awaiting", "accepted", "declined", "expired", "superseded"] }), f("search", "string", false, "Text to find.", { maxLength: 400 }), f("contact_id", "uuid", false, "Only this customer's quotes."), f("assigned_to", "uuid", false, "Only this team member's quotes."), f("sort", "string", false, "", { enum: ["newest", "oldest", "customer", "expiry"], default: "newest" }), LIMIT(200, 100), OFFSET],
  example: { query: { status: "awaiting", sort: "expiry", limit: 50 } }, errors: [VAL("a filter is not valid", "Use a value from the table above.")],
});
const QUOTE = [f("contact_id", "uuid", true, "The customer."), f("currency", "string", true, "3-letter ISO 4217 code, for example USD."), LINES(true), f("notes", "string", false, "Shown to the customer.", { maxLength: 2000 }), f("property_id", "uuid", false, "A site of the same customer."), f("assigned_to", "uuid", false, "The team member who owns the quote. Used on create only."), ...MONEY];
op("post-quotes", F8, "POST", "/quotes", "Create a quote draft", "Prepare a price for a person to check and send.", "beta:quotes:write", {
  body: QUOTE, status: 201, example: { body: { contact_id: "$contact", currency: "USD", line_items: [{ description: "Roof inspection", quantity: 1, unit_price_minor: 9000 }], notes: "Valid for 30 days" } },
  notes: ["This makes a draft. Nothing is sent to the customer. A team member sends it from LydiaCRM."],
  errors: [VAL("add at least one line item", "Send contact_id, currency and 1 to 100 lines."), e(403, "forbidden", "request_id and source_message_id need a signed-in person", "Leave those fields out."), NF("contact")],
});
op("get-quotes-id", F8, "GET", "/quotes/{id}", "Read one quote", "See a quote with its history.", "beta:quotes:read", { pathParams: [id("id", "$quote", "Quote ID.")], errors: [NF("quote")] });
op("put-quotes-id", F8, "PUT", "/quotes/{id}", "Update a quote draft", "Change the lines before a person sends it.", "beta:quotes:write", {
  pathParams: [id("id", "$quote", "Quote ID.")], body: QUOTE, example: { body: { contact_id: "$contact", currency: "USD", line_items: [{ description: "Roof inspection", quantity: 2, unit_price_minor: 9000 }] } },
  notes: ["This replaces the draft. Fields that you leave out are cleared."], errors: [VAL("add at least one line item", "Send the whole draft every time."), NF("quote"), LOCKED("quote")],
});
op("get-quotes-id-acceptance-evidence", F8, "GET", "/quotes/{id}/acceptance-evidence", "Download acceptance evidence", "Keep the customer's signed acceptance with your own records.", "beta:quotes:read", {
  pathParams: [id("id", "$quote", "Quote ID.")], binary: true, notes: ["Success is the file itself, with its own content type, not a JSON envelope.", "A quote that was never accepted with evidence answers 404. That is the normal answer for a draft."],
  errors: [e(404, "not_found", "this quote has no acceptance evidence", "Check that the quote's status is accepted.")],
});
op("get-invoices", F8, "GET", "/invoices", "List invoices", "Reconcile payments, or find what is overdue.", "beta:invoices:read", {
  query: [f("status", "string", false, "", { enum: ["draft", "sent", "void"] }), f("payment_status", "string", false, "", { enum: ["unpaid", "partially_paid", "paid", "refunded"] }), f("overdue", "boolean", false, "true for invoices past their due date."), f("currency", "string", false, "3-letter ISO 4217 code."), f("search", "string", false, "Text to find.", { maxLength: 400 }), f("contact_id", "uuid", false, "Only this customer's invoices."), f("assigned_to", "uuid", false, "Only this team member's invoices."), f("sort", "string", false, "", { enum: ["newest", "oldest", "due", "customer"], default: "newest" }), LIMIT(100, 50), OFFSET],
  example: { query: { payment_status: "unpaid", overdue: true, sort: "due" } }, errors: [VAL("a filter is not valid", "Use a value from the table above.")],
});
const INVOICE = [f("contact_id", "uuid", true, "The customer."), f("currency", "string", true, "3-letter ISO 4217 code, for example USD."), LINES(false), f("due_date", "date", false, "As YYYY-MM-DD."), f("notes", "string", false, "Shown to the customer.", { maxLength: 2000 }), f("assigned_to", "uuid", false, "The team member who owns the invoice. Used on create only."), ...MONEY];
op("post-invoices", F8, "POST", "/invoices", "Create an invoice draft", "Prepare a bill for a person to check and send.", "beta:invoices:write", {
  body: INVOICE, status: 201, example: { body: { contact_id: "$contact", currency: "USD", due_date: "2030-02-01", line_items: [{ description: "Service visit", quantity: 1, unit_price_minor: 5000 }] } },
  notes: ["This makes a draft. Nothing is owed and nothing is sent until a team member sends it.", "The workspace's usual tax rate is added when you send no tax."],
  errors: [VAL("add at least one line item", "Send contact_id, currency and 1 to 100 lines."), RULE("due_date must be YYYY-MM-DD", "Send a date with no time."), NF("contact")],
});
op("get-invoices-id", F8, "GET", "/invoices/{id}", "Read one invoice", "See an invoice with its payments and history.", "beta:invoices:read", { pathParams: [id("id", "$invoice", "Invoice ID.")], errors: [NF("invoice")] });
op("put-invoices-id", F8, "PUT", "/invoices/{id}", "Update an invoice draft", "Correct a bill before a person sends it.", "beta:invoices:write", {
  pathParams: [id("id", "$invoice", "Invoice ID.")], body: INVOICE, example: { body: { contact_id: "$contact", currency: "USD", due_date: "2030-02-01", line_items: [{ description: "Service visit", quantity: 3, unit_price_minor: 5000 }] } },
  notes: ["This replaces the draft. Fields that you leave out are cleared, and the usual tax rate is not added again."], errors: [VAL("add at least one line item", "Send the whole draft every time."), NF("invoice"), LOCKED("invoice")],
});
op("get-jobs-ready-to-invoice", F8, "GET", "/jobs/ready-to-invoice", "List work that is ready to bill", "Find finished work that has no invoice yet.", "beta:invoices:read", {
  query: [f("contact_id", "uuid", false, "Only this customer."), f("assigned_to", "uuid", false, "Only this team member's work."), f("exceptions_limit", "integer", false, "How many blocked items to list.")],
  notes: ["Send the IDs and amounts from this answer to the generate call.", "exceptions lists work that cannot be billed yet, with the reason."],
  errors: [e(403, "forbidden", "billing needs access to every branch", "Use a key that can reach all branches."), JOFF],
});
op("post-jobs-ready-to-invoice-generate", F8, "POST", "/jobs/ready-to-invoice/generate", "Create invoice drafts for finished work", "Bill the items that you picked from the ready list.", "beta:invoices:write", {
  body: [f("selections", "array", true, "1 to 200 items from the ready list.", { items: [
    f("job_id", "uuid", true, "From the ready list."), f("item_id", "uuid", true, "From the ready list."), f("visit_id", "uuid", false, "From the ready list, when the item has one."), f("period_start", "date", false, "From the ready list, for work billed by period."),
    f("expected_amount_minor", "integer", false, "The amount that you saw. The item is skipped if it has changed."), f("expected_currency", "string", false, "The currency that you saw."), f("expected_payer_id", "uuid", false, "The payer that you saw."), f("expected_site_id", "uuid", false, "The site that you saw."),
  ] })], example: { body: { selections: [{ job_id: "$job", item_id: "$item", visit_id: "$visit", expected_amount_minor: 12000, expected_currency: "USD" }] } },
  notes: ["200 does not mean that every item was billed. Read outcomes: each one is drafted, skipped or failed, with a reason.", "The drafts are not sent. A team member sends them."],
  errors: [VAL("choose 1 to 200 items", "Send selections from GET /jobs/ready-to-invoice."), JOFF],
});

// --------------------------------------------------- automation visibility
op("get-automations", F9, "GET", "/automations", "List automations", "See which workflows are switched on.", "beta:automations:read", { notes: ["This list has no paging or filters.", "The API reads automations. It cannot create, change or start one."] });
op("get-automations-id", F9, "GET", "/automations/{id}", "Read one automation", "Check a workflow's triggers and steps.", "beta:automations:read", { pathParams: [id("id", "$automation", "Automation ID.")], errors: [UUIDERR(), NF("automation")] });
op("get-automations-id-runs", F9, "GET", "/automations/{id}/runs", "List an automation's runs", "Find runs that failed or are still going.", "beta:automations:read", {
  pathParams: [id("id", "$automation", "Automation ID.")], query: [f("status", "string", false, "attention finds runs with a failed step. An unknown value returns an empty list.", { enum: ["all", "attention", "in_progress", "stopped", "completed"], default: "all", lenient: true }), f("q", "string", false, "Contact name, run ID, trigger or status."), f("from", "date-time", false, "Runs that started at or after this time."), f("until", "date-time", false, "Runs that started before this time."), f("cursor", "string", false, "meta.next_cursor from the page before.")],
  example: { query: { status: "attention" } }, notes: ["50 runs a page. Keep sending meta.next_cursor as cursor until it is missing."],
  errors: [e(400, "invalid_id", "invalid automation id", "Send the full UUID in the path."), e(400, "invalid_date", "from or until is not a valid time", "Send RFC 3339 times, for example 2030-01-16T09:00:00Z."), e(400, "invalid_cursor", "the cursor is not valid", "Send meta.next_cursor exactly as you got it."), NF("automation")],
});
op("get-automations-runs-run-id", F9, "GET", "/automations/runs/{run_id}", "Read one run", "See each step of a run and why it stopped.", "beta:automations:read", {
  pathParams: [id("run_id", "$run", "Run ID.")], query: [f("view", "string", false, "timeline returns the steps without their data.", { enum: ["timeline"], lenient: true }), f("step_id", "uuid", false, "Only this step.")], errors: [NF("run")],
});

// Errors that any call can answer with. Shown once per endpoint, in one table.
const COMMON_ERRORS = {
  quickstart: [
    e(401, "unauthorized", "invalid or expired credentials", "Send Authorization: Bearer and a current key. Create a new key if this one was revoked."),
    e(403, "forbidden", "API key is not authorized for this operation", "Create a key that has the scope shown above."),
  ],
  beta: [
    e(401, "unauthorized", "invalid or expired credentials", "Beta keys last 90 days at most and stop when they are revoked. Create a new one."),
    e(403, "forbidden", "API key is not authorized for this operation", "Add this operation to the key. A Quick Start key never works here."),
  ],
  write: [e(402, "trial_expired", "the workspace's trial has ended", "Choose a plan in LydiaCRM. Reads keep working.")],
  all: [e(429, "rate_limited", "too many requests", "Slow down to under 600 requests a minute, then retry."), e(500, "internal_error", "the server could not finish", "Retry a read. Before you repeat a write, check whether it was saved.")],
};

// Adds a purpose and an explanation to every call, and fails if one is missing.
const about = require("./explain.cjs")(ops);

// The parts in the order people think of them, for the home page and the dashboard.
const groups = [["Customers", [F1, F5, F6]], ["Sales and money", [F2, F8]], ["Work", [F7, F3, F4]], ["Automations", [F9]]];
module.exports = { IDS, ops, COMMON_ERRORS, families: [F1, F2, F3, F4, F5, F6, F7, F8, F9], groups, about };
if (require.main === module) console.log(ops.length, new Set(ops.map((o) => o.id)).size, ops.filter((o) => o.stage === "quickstart").length);

// What each call is for and what it does, in plain words. contracts.cjs adds
// these to its rows, so the pages, search and OpenAPI file share them.
//
// purpose: one line that starts with "To". how: what happens and what comes
// back. Both were written from the Go handler and the recorded answers.
// Limits and surprises belong in a contract's notes, not here.
"use strict";

const families = {
  "Contacts, tags and sites": ["To keep the people you serve, and the places where you serve them, the same in every tool.", "A contact is a person or a company. A tag groups contacts. A service site is an address where you work for one of them."],
  "Pipeline and deals": ["To track each sale from the first talk to won or lost.", "A pipeline is an ordered list of stages. A deal belongs to one contact and sits in one stage."],
  "Tasks": ["To give your team follow-ups, and to see which ones are late.", "A task can have an owner and a due time. It can link to a record, such as a contact or a job, and wait on other tasks."],
  "Work and AI Work": ["To show what needs a person, and what Lydia suggests, outside LydiaCRM.", "The Action Center lists what needs attention. AI Work holds Lydia's suggestions, with the reason for each. These calls only read."],
  "Requests and support": ["To handle what customers ask for, from the first message to an answer.", "A service request asks for work, such as a quote or a visit. A support ticket tracks a problem until it is solved."],
  "Forms and bookings": ["To read what customers send and book.", "A submission is one filled-in form. An appointment type is something that people can book. These calls only read."],
  "Jobs and visits": ["To plan work and send the right person to it.", "A job is the work that you agreed to do. A visit is one trip to do it, with a start, an end and a person."],
  "Quotes and invoices": ["To prepare prices and bills, and to follow what is owed.", "The API makes drafts only. A team member checks and sends each one from LydiaCRM."],
  "Automation visibility": ["To check that your automations run, and to find out why one stopped.", "An automation is a set of steps that a trigger starts. A run is one contact's way through those steps. These calls only read."],
};

const calls = {
  // Contacts, tags and sites
  "get-contacts": ["To get the contacts in your workspace, all of them or only those that match a filter.", "Each contact comes back whole, with its tags, custom fields and address. Filters work together, so tag and source find contacts that match both. Reading changes nothing."],
  "post-contacts": ["To add one new contact to your workspace.", "Only name is required. LydiaCRM saves the contact and answers with the full record. Keep its id, because the calls that read or change the contact need it."],
  "get-contacts-id": ["To get everything that is saved about one contact.", "You send the contact's ID and get the same full record that the list returns. An ID that is not in your workspace answers 404."],
  "put-contacts-id": ["To change the details of one contact.", "The record that you send takes the place of the saved one. The answer is the contact as it now stands, with a new updated_at."],
  "get-contacts-id-timeline": ["To get the history of one contact in a single list.", "LydiaCRM gathers messages, deals, visits, quotes and other events and puts the newest first. Each entry has a type, a time and a short detail. ref_id points to the record behind it."],
  "get-properties": ["To get the service sites of one contact or one organization.", "Say whose sites you want with contact_id or organization_id. Each site comes with its address, time zone and access notes. Archived sites stay out unless you ask for them."],
  "post-properties": ["To add a place where you do work for a customer.", "A site belongs to one contact or one organization. Give it a short label and a first address line. The answer holds the site's id, which a job or a visit can use as property_id."],
  "put-properties-id": ["To change the address or access notes of one site, or to archive it.", "The site keeps its ID and its owner. Archiving takes it out of the usual list without deleting it."],
  "get-tags": ["To get every tag in your workspace.", "Each tag comes with its name, colour and description. usage_count says how many contacts carry it."],

  // Pipeline and deals
  "get-pipelines": ["To get all your pipelines with their stages.", "Each stage has an id, a name, an order and a type. Copy the pipeline's id and a stage's id from here when you create or move a deal."],
  "post-pipelines": ["To add a new pipeline.", "You send a name and the list of stages. The answer holds the IDs that new deals need. The number of pipelines depends on the workspace's plan."],
  "get-pipelines-id": ["To get one pipeline and its stages.", "You send the pipeline's ID and get its name and the stages it has now, with their order and type."],
  "put-pipelines-id": ["To change a pipeline's name or its stages.", "You send the name and the full list of stages as you want them. The answer is the pipeline as saved."],
  "get-deals": ["To get your deals, all of them or only those that match a filter.", "Each deal shows its contact, pipeline, stage, value and owner. Stages come as IDs, so read the pipeline as well when you need their names."],
  "post-deals": ["To add a deal to a pipeline.", "You name the deal and say which contact, pipeline and stage it belongs to. Value, owner and closing date are optional. The answer is the saved deal with its id."],
  "get-deals-id": ["To get the details of one deal.", "You send the deal's ID and get its value, probability, stage, owner, notes and dates."],
  "put-deals-id": ["To change a deal, or to move it to another stage.", "To move a deal, send it back with a new stage_id. The answer is the deal as it now stands."],

  // Tasks
  "get-tasks": ["To get your team's tasks, all of them or only those that match a filter.", "Each task shows its status, priority, due time and owner, and the name of the record it is about. waiting_on_count says how many tasks must finish before it."],
  "post-tasks": ["To add a task.", "Only title is required. You can add a due time, an owner and the record that the task is about. The owner is told in LydiaCRM."],
  "get-tasks-id": ["To get the details of one task.", "You send the task's ID and get its text, status, priority, owner, dates and linked record."],
  "put-tasks-id": ["To change what a task says, how urgent it is or when it is due.", "The task keeps its status and its owner. The answer is the task as it now stands."],
  "put-tasks-id-status": ["To move a task from one status to the next.", "You send one value, status. A task that waits on unfinished tasks cannot be marked done, and answers 409. completed_at in the answer shows when a task was finished."],
  "put-tasks-id-assignee": ["To choose who does a task.", "Send a team member's ID to give them the task, or null to take the owner away. The new owner is told in LydiaCRM."],
  "get-tasks-id-dependencies": ["To get the list of tasks that one task waits on.", "Each row links two tasks: task_id waits, and depends_on_task_id must finish first. An empty list means that nothing holds the task up."],
  "post-tasks-id-dependencies": ["To make one task wait for another.", "The task in the address waits, and the one that you send must finish first. LydiaCRM refuses a loop, where two tasks would wait on each other."],

  // Work and AI Work
  "get-action-center": ["To get the list of things that need a person now.", "Each item says what it is about, how serious it is and what to do next, with a link into LydiaCRM. as_of is the time of the reading. counts gives the number of items of each kind."],
  "get-ai-work": ["To get the suggestions and warnings that Lydia has open now.", "Each recommendation has a title, a reason, the facts that it is based on and what will happen if a person approves it. This call shows suggestions. It cannot approve one."],
  "get-ai-work-history": ["To get the AI Work that people have already decided on.", "The answer lists past items under items. It is empty until someone approves or declines a suggestion."],
  "get-ai-work-id": ["To get one of Lydia's suggestions with its full reasoning.", "chain shows what Lydia observed and what it made of it. will_do says what happens after an approval, and requires_approval says whether a person must agree first."],

  // Requests and support
  "get-service-requests": ["To get the work that customers have asked for.", "Each request shows the customer, the site, what they need and when it suits them. quote_id and job_id fill in once a quote or a job comes from the request."],
  "get-service-requests-id": ["To get the details of one service request.", "You send the request's ID and get the description, the preferred time, the status and the form entry that it came from, if there was one."],
  "put-service-requests-id": ["To record how far a request has come.", "You send one value, status. It only sets the label, so scheduled does not book a visit and quoted does not create a quote."],
  "get-tickets": ["To get your support tickets, the open ones unless you ask for others.", "Each ticket shows the customer, subject, priority, status and owner. first_response_due and resolution_due are its targets, and breached_at shows when one was missed."],
  "post-tickets": ["To open a support ticket for a customer.", "A contact and a subject are enough. LydiaCRM gives the ticket a number, tells the owner if you name one, and can start automations that wait for a new ticket."],
  "get-tickets-id": ["To get one ticket with everything around it.", "ticket is the ticket itself, and events is its history. The answer also brings the customer, the conversation, their jobs and their open invoices, so that one call fills a support screen."],
  "patch-tickets-id": ["To change a ticket's status, priority or owner.", "Fields that you leave out stay as they are. Every change goes into the ticket's history. Resolving a ticket can start automations that wait for it."],
  "post-forms-id-submissions-submission-request": ["To make a service request out of a form that a customer sent.", "You name the form and the submission in the address and describe the work in the body. The answer holds the request's id, and created says whether it is new."],

  // Forms and bookings
  "get-forms": ["To get all your forms with their fields.", "Each form lists its fields with a name, a label, a type and whether an answer is required. submission_count says how many entries it has."],
  "get-forms-id": ["To get one form with its fields.", "You send the form's ID and get its fields and settings. The name of each field is the key that its answers use in a submission."],
  "get-forms-id-submissions": ["To get what people have sent through one form.", "Each entry shows when it arrived, the contact that it belongs to and the answers. request_id is there when the entry has become a service request."],
  "get-appointment-types": ["To get the kinds of appointment that you offer.", "Each type shows its name, length, description and opening hours. is_active says whether customers can book it now."],
  "get-appointments": ["To get the appointments in your calendar.", "Each appointment shows who booked, when it starts and ends, its status and who is responsible. job_id is there when it belongs to a job."],

  // Jobs and visits
  "get-jobs": ["To get your jobs, all of them or only those that match a filter.", "Each job shows its number, customer, site, status and assignee, and how many visits are planned. Filters work together."],
  "post-jobs": ["To add a job for a customer.", "You send the customer, a title, a currency and the lines of work. LydiaCRM gives the job a number and can start automations that wait for a new job. No visit is booked yet. Use Schedule a visit for that."],
  "get-jobs-id": ["To get one job with its visits.", "job holds the customer, the site, the instructions and the lines of work. The visits come beside it, each with its time, person and status."],
  "put-jobs-id": ["To change what a job is called, where it is or what the team should know.", "The customer, the assignee, the lines of work and the visits stay as they are. A finished or cancelled job cannot be changed."],
  "get-jobs-id-dispatch-eligibility": ["To find out who is allowed to do a job.", "LydiaCRM compares what the job requires with what each person holds. required lists the requirements, and met says yes or no for each person. Nothing is booked."],
  "post-jobs-id-visits": ["To put a job in the calendar, once or as a series.", "You send a start, an end and who goes. LydiaCRM looks for clashes first, then saves the visit. A booked visit can start automations that wait for one."],
  "get-visits-unassigned": ["To get the planned visits that have nobody to do them.", "The answer covers the next 14 days unless you change days. Take a visit's id from here and use Move or reassign a visit to give it a person."],
  "get-visits-due": ["To get the visits in a repeating series that LydiaCRM could not book.", "Each row names the job, the site and the clash that stopped the booking. A person then picks another time in LydiaCRM."],
  "put-visits-id": ["To give a visit a new time or another person.", "You send the start and the end again, even when only the person changes. LydiaCRM looks for clashes before it saves. A change of person can start automations that wait for it."],
  "post-visits-id-complete": ["To record that a visit was done, with notes and photos.", "In LydiaCRM, the person who was there does this when the work is finished."],
  "put-visits-id-notes": ["To correct the notes of a visit that is already complete.", "In LydiaCRM, a team member does this, and the change goes into the job's history."],

  // Quotes and invoices
  "get-quotes": ["To get your quotes, all of them or only those that match a filter.", "Each quote shows its number, customer, status, lines and total. Amounts whose names end in _minor are in the smallest unit, so 12000 is 120.00 USD."],
  "post-quotes": ["To prepare a quote for a customer.", "You send the customer, a currency and 1 to 100 priced lines. LydiaCRM works out the discount, tax and total, and gives the quote a number."],
  "get-quotes-id": ["To get one quote with its history.", "quote holds the lines, totals and dates, and whether the customer accepted or declined. The history of the quote comes beside it."],
  "put-quotes-id": ["To change a quote that has not been sent.", "You send the whole draft again as you want it. LydiaCRM works out the totals once more and answers with the new draft."],
  "get-quotes-id-acceptance-evidence": ["To get the file that proves a customer accepted a quote.", "You send the quote's ID and get the saved file. In a list of quotes, has_acceptance_evidence shows which ones have a file."],
  "get-invoices": ["To get your invoices, all of them or only those that match a filter.", "Each invoice shows its number, customer, total and due date, with what was paid and refunded. status is about sending, and payment_status is about money."],
  "post-invoices": ["To prepare an invoice for a customer.", "You send the customer, a currency and 1 to 100 priced lines. LydiaCRM works out the discount, tax and total, and gives the invoice a number."],
  "get-invoices-id": ["To get one invoice with its payments and history.", "invoice holds the lines, totals and due date. The payments and the history come beside it, so that you can see how the balance came about."],
  "put-invoices-id": ["To change an invoice that has not been sent.", "The draft that you send takes the place of the saved one. It keeps its number, and the answer shows the new totals."],
  "get-jobs-ready-to-invoice": ["To get finished work that has not been billed yet.", "The answer groups the work by customer, with the amount for each. totals_by_currency adds it up, and one currency is never mixed with another."],
  "post-jobs-ready-to-invoice-generate": ["To turn finished work into invoice drafts.", "You send up to 200 items from the ready list. Each one is handled on its own, so one that fails does not stop the others. invoice_id names each new draft."],

  // Automation visibility
  "get-automations": ["To get all your automations.", "Each one shows its name, its triggers, its steps and whether it is on. version goes up when its triggers or steps change."],
  "get-automations-id": ["To get one automation with its triggers and steps.", "You send the automation's ID and get what starts it, what it does and when a contact leaves it. Use it to understand the steps in a run."],
  "get-automations-id-runs": ["To get the runs of one automation, newest first.", "Each run shows the contact, why it entered, its status and how many steps failed. exit_reason says why a run ended."],
  "get-automations-runs-run-id": ["To get one run, step by step.", "Each step shows its status, when it ran, what went in and what came out. Look at the detail of the step that failed first."],
};

// Fields whose names say little on their own.
const fields = {
  "address.line1": "First address line.", "address.line2": "Second address line.", "address.line3": "Third address line.", "address.city": "Town or city.", "address.region": "State, province or county.", "address.postal_code": "Postal or ZIP code.",
  city: "Town or city.", postal_code: "Postal or ZIP code.", "repeat.every": "How often the visit repeats.",
  "post-tasks priority": "How urgent the task is.", "get-tickets priority": "Only tickets with this priority.", "get-tickets sort": "Order of the list.", "post-tickets priority": "How urgent the ticket is.", "patch-tickets-id status": "The new status.", "patch-tickets-id priority": "The new priority.",
  "get-jobs lifecycle": "Only jobs at this point: being done, on hold, finished or cancelled.", "get-jobs job_type": "Only one-time jobs, repeating jobs or jobs without a type.", "get-jobs sort": "Order of the list.", "post-jobs job_type": "Whether the work happens once or repeats.",
  "get-quotes status": "Only quotes with this status. awaiting means sent, with no answer yet.", "get-quotes sort": "Order of the list.",
  "get-invoices status": "Only invoices with this status.", "get-invoices payment_status": "Only invoices that are paid this far.", "get-invoices sort": "Order of the list.",
};

module.exports = function explain(ops) {
  const fill = (o, list, at = "") => list.forEach((x) => {
    if (!x.description) x.description = fields[`${o.id} ${at}${x.name}`] || fields[at + x.name] || "";
    if (!x.description) throw new Error(`No explanation for ${at}${x.name} in ${o.id}`);
    if (x.items) fill(o, x.items, at + x.name + ".");
  });
  for (const o of ops) {
    if (!calls[o.id]) throw new Error("No purpose for " + o.id);
    [o.purpose, o.how] = calls[o.id];
    for (const list of [o.pathParams, o.query, o.body || []]) fill(o, list);
  }
  for (const id of Object.keys(calls)) if (!ops.some((o) => o.id === id)) throw new Error("A purpose for an unknown call: " + id);
  return Object.fromEntries(Object.entries(families).map(([name, [purpose, how]]) => [name, { purpose, how }]));
};

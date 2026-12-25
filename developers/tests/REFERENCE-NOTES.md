# Developers portal: how it is built and checked

## Where to change what

| To change | Edit | Then |
| --- | --- | --- |
| A call: fields, limits, errors, notes | `tools/contracts.cjs` | `node developers/tools/build.cjs` |
| What a call or a resource is for, and how it works | `tools/explain.cjs`. The build stops if a call or a field has no explanation | the same |
| The words of a page | `tools/pages.cjs`. The dashboard draws itself in `dashboard.js` | the same |
| Code samples | `api-samples.js`, and `tools/verify/` for the signature check | the same |
| Looks | `portal.css` | nothing |

`build.cjs` writes the ten pages, `api-contracts.js`, `api-answers.js`, `portal-index.js` and `lydiacrm-openapi.json`. Do not edit those by hand: `node developers/tools/build.cjs --check` fails when they differ.

## Evidence

`tools/probe.cjs` sends every contract's example, and every wrong or missing value that it can derive, to a sandbox. It refuses a live address. `tools/record.cjs` turns that run into `tools/evidence/`, which holds the example answers and error messages that the pages show. The recorded run used a private local sandbox on 24 December 2026: 68 of 68 examples and 263 checks answered as written.

That run is separate from the hosted sandbox run of the same day (62 of 64 Beta calls plus 2 refusals by design, 4 of 4 Quick Start calls, 22 of 22 key checks), which the Beta page reports on its own line. No hosted sandbox address and no n8n execution link belongs in this public repository.

## Tests

None of these needs a build step. Three need `jsdom` (`npm install jsdom` in any folder, then set `JSDOM` to that package).

| Test | Checks |
| --- | --- |
| `portal.test.cjs` | Links, anchors, labels, headings, 68 cards, search, filters, seven languages, copy, Try it. With sandbox variables set, Try it also sends real calls under a browser's cross-origin rules |
| `account.test.cjs` | Signing in, up and out, staying in, the return address, two tabs, the Beta drop-down, and that no token is ever stored. The server is made up |
| `samples.test.cjs` | 476 samples parse in their language; with `live`, reads and writes run in all seven |
| `signatures.test.cjs` | The signature check in seven languages: genuine, changed, wrong secret, old |
| `dashboard-live.test.cjs` | The whole journey against a local API: sign-up, two-step sign-in, keys, both webhooks, Beta, coming back, sign-out, and what a token or cookie can reach |

jsdom draws nothing. Layout, focus outlines and scrolling still need a look in a real browser at 320, 390, 768 and 1440 px before a release.

## Design references

Only patterns were used. The words, code, colours and layout here are LydiaCRM's own.

- Zoho CRM [API directory](https://www.zoho.com/crm/developer/docs/api-directory.html), [Get Records](https://www.zoho.com/crm/developer/docs/api/v8/get-records.html) and [API collection](https://www.zoho.com/crm/developer/docs/api/v8/api-collection.html): a searchable directory of every call, breadcrumbs, a purpose at the top of each call, and errors with a resolution.
- HubSpot [Developers](https://developers.hubspot.com/docs) and [endpoint page](https://developers.hubspot.com/docs/api-reference/latest/crm/objects/users/get-users): a resource sidebar, the explanation beside the code, and a Try it window that goes from authentication to parameters, code and the answer.
- HubSpot on [webhooks](https://developers.hubspot.com/blog/unlocking-the-power-of-webhooks-workflow-actions-in-hubspots-new-developer-platform): quick answers, signatures, retries and monitoring.

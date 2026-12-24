# Developer portal patterns
Design references (layout and information architecture, not copied branding or content):

- Zoho [CRM API v8](https://www.zoho.com/crm/developer/docs/api/v8/) and [API directory](https://www.zoho.com/crm/developer/docs/api-directory.html): searchable modules/methods, clear API purpose and scopes.
- Zoho [Get Records](https://www.zoho.com/crm/developer/docs/api/v8/get-records.html) and [authentication request](https://www.zoho.com/crm/developer/docs/api/v8/auth-request.html): separate URL, credential, request parameters, example, errors/remedies.
- HubSpot [Developers](https://developers.hubspot.com/docs), [API reference](https://developers.hubspot.com/docs/api-reference/latest/overview), and [account types](https://developers.hubspot.com/docs/getting-started/account-types): task-first entry and separate environment/access concepts.
- HubSpot [webhooks/workflow actions](https://developers.hubspot.com/blog/unlocking-the-power-of-webhooks-workflow-actions-in-hubspots-new-developer-platform): setup, monitoring and verification guidance.

LydiaCRM keeps its own design identity, separate Developers portal URLs, backend-reviewed operation catalog and product access rules. The 64 Beta operation IDs, path and scopes are derived from CRM backend `internal/apibeta/operations.go`; sample body values and parameter shapes are derived from synthetic QA fixtures in `ops/beta-sandbox/n8n/sdk/plan.json`. Example fields are not a complete mandatory validation schema. The hosted verification report on 24 Dec established 62 Beta passes and two intended human-action refusals; scoped API keys are not enabled for Beta in production. No internal workspace details, hosted sandbox machine-specific address or private n8n execution URL published.

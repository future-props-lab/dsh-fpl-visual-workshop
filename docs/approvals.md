# Editable approvals

The card follows the selected inline design: status and operation title, a two-column editable form, operation impact, Reject, and Approve and execute. It lives in the existing DSH conversation; no external page or server is needed.

## Ownership and lifecycle

`MutationApprovals` wraps every provider mutation before its original executor. Reads and local session binding are not workshop mutations. The provider remains the authority for business state and revision checks; the connector owns only the pending proposal and presentation.

The flow is pending → executing → completed/failed, or pending → rejected/cancelled. The Host owns proposal IDs, revision fields and request IDs. The browser can edit business parameters but cannot substitute the bound path or the operation action/entity/ID list. Changing the scope requires a new proposal. No permanent-allow toggle is offered.

The client submits one exact argument snapshot and proposal version. The Host validates it, checks current ownership and revision, and resolves the waiting tool once. If the revision changed, the Host retains the edits, refreshes the snapshot and requires another explicit confirmation. The provider's revision precondition remains in the eventual write to catch a subsequent race. Failed or uncertain writes are never replayed by the card.

DSH owns authentication and exact-route owner checks. The connector additionally checks session, current credential identity, request content type and same-origin metadata. `/api/fpl-visual-approvals` carries no workshop credentials. Approval lifecycle events use one stable ID and are log-only; approved arguments are recorded in the executing/completed events. Tool results still follow the provider output contract.

Pending requests intentionally live only in the current Host lifecycle. Reloading a client can reconnect to them. Aborting the run, unloading the plugin or restarting the Host invalidates old approvals. History cards show an expired state rather than executing from a historical grant. The live collection is capped at 128 requests, reclaiming settled entries first.

## Extending types and fields

1. Add the capability to the provider's public contract and curated tool declarations.
2. Run `pnpm contracts:sync -- /path/to/visual-workshop`, then build and test.
3. New node variants in the canvas `nodes.items` union automatically appear in the type selector. Enum values and form constraints come from Schema; localization maps only change labels.
4. New fields use the generic renderer. Schema titles label fields without translations. Complex unconstrained values retain an editable JSON fallback rather than silently dropping data.
5. A client extension can call the exported `registerApprovalFieldEditor(schemaTitleOrEditorKey, Component)` before mounting cards. It returns a disposer. An explicit `x-fpl-editor` key takes priority over the schema title. The component receives `schema`, `root`, `value`, `onChange`, `label`, `path`, and `disabled`; it must honor `disabled` and submit changes through `onChange`. Server validation still applies.

Switching a newly inserted node's type keeps compatible common fields and resets type-specific generation parameters. The UI explains that reset. Existing-node edits adapt to that node's contract. Existing operation targets and IDs remain fixed during approval.

Future tools with a different resource/revision protocol need a small Host context adapter in `capture`/`revision`, in addition to Schema sync. They do not silently bypass the mutation gate. A future entity outside the current public node/edge operation contract likewise needs provider support and a corresponding entity adapter. Schema adaptation is not a claim that arbitrary unknown business semantics can execute safely.

## Verification

Unit/integration tests cover no writes before consent, edited values, rejection/cancellation/unload, ownership and origin checks, duplicate clicks, revision reconfirmation, and added node variants. React/JSDOM tests exercise actual controls, edits, rejection, conflict resubmission and a future node type. The packed plugin also runs through the real rc.5 native tool pipeline and real transport-independent Connection handler with an isolated synthetic provider; see `tests/harness-approvals.mjs`.

Desktop visual comparison and normal plugin-manager installation remain separate acceptance steps. No real project changes or paid model calls are required to verify the gate.

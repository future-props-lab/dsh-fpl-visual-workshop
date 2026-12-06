# Approval card visual acceptance

- Source visual truth: `docs/approval-design-target.png` (first displayed generated design, selected by the user).
- Implementation: `src/approval-ui.ts` and `src/approval-styles.ts`, integrated into the existing DSH conversation slot.
- Implementation screenshot: unavailable.
- Target state: dark desktop DSH, a pending new-node proposal with editable fields, Reject and Approve and execute.
- Viewport and density: source image 1487 × 1058 pixels; desktop viewport, implementation pixel dimensions and density normalization cannot be established without capture.
- Full-view comparison evidence: unavailable.
- Focused-region comparison evidence: unavailable.

## Findings

Visual acceptance is blocked: both attempts to attach to the existing `com.deepseek.dsh` application failed with `unknown or expired node_repl continuation`. No separate website or web preview server was started. No claim of a visual match, screenshot review, responsive/theme validation, or desktop installation is made.

Fonts/typography, spacing/layout, colors/tokens, image/asset fidelity and app copy still need comparison against a rendered DSH card. The implementation uses existing DSH text styling and card-local CSS; generated forest imagery is not fabricated for real nodes that have no output.

## Verified independently

React/JSDOM control tests cover editing, approval, rejection, conflict reconfirmation, and rendering a newly synced node type. Host tests and a packed-plugin isolated Harness run cover real execution gating. These do not replace visual evidence.

## Remaining acceptance

1. Restore desktop computer-control access.
2. Update the existing plugin through normal DSH plugin management.
3. Display a synthetic pending proposal, capture at a matching viewport, and compare card typography, spacing, colors and controls with the source in one comparison input.
4. Verify narrow width, light theme, refresh and stale-request feedback; fix material differences and record new captures.

Comparison history: no completed visual comparison; no evidence-backed visual findings have been waived.

## Subsequent media-card defect

The user's supplied desktop screenshot showed a small attachment thumbnail above a much larger video in the same output card. Inspection of the implementation confirmed two independent rendering branches for the same video. This is a P1 media-card defect, distinct from the pending approval-card comparison. Version 0.3.1 uses a single player with its attachment as the poster and explicit card/stage bounds; React regressions cover the rendering branches. No post-fix native screenshot is available, so this correction has not passed visual acceptance.

The desktop profile still points to 0.2.1. An official CLI upgrade attempt was refused because Electron exclusively manages that profile. The profile was not manually edited. Finish the native plugin-manager upgrade and capture the same media state before closing this finding.

## Native desktop follow-up — 2026-11-27 21:30 Asia/Shanghai

The historical access/installation blockers above are resolved. The existing DSH plugin page installed and enabled 0.3.1, and its detail page confirmed one running component. Normal DSH quit/reopen resolved stale native rendering. CUA then captured actual media and approval UI in the conversation at 2560 × 1640 screenshot pixels. Captures contain user media and were not copied into the repository. A normalized side-by-side comparison with the source reference is still outstanding.

- Media defect: passed for the observed historical and fresh video cards. One bounded player, no separate duplicate poster, visible controls and metadata, playback to 0:05 in both cases.
- Approval controls: name edits immediately update impact summary; the type selector offers text/image/video/audio from the contract; text → image removes text-specific fields and preserves common fields. Reject changes status and disables controls. Fresh provider read confirmed unchanged revision 365, 18 nodes and no test node.
- P2 layout: a minimal pending card exceeds one screen. “变更列表 / 新增节点 / 操作参数” repeat the hierarchy, with multiple “更多参数 / 添加可选参数” sections and excessive vertical spacing. Flatten these wrappers and compact optional fields before claiming fidelity to the selected inline-card design.
- P2 rejected-state feedback: rejection restores original arguments in the displayed disabled fields, dropping the local edited title/type. Preserve or clearly distinguish the final edited proposal in the rejected record.

No real approve/write action was tested. Narrow width, light theme, refresh/stale-state matrix and the full source-comparison pass remain open. This follow-up records findings; it does not alter the installed 0.3.1 implementation.

final result: partial — installed; media and edit/type-switch/reject checks passed; approval visual findings remain open

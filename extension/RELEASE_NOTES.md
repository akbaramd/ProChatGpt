# ChatGPT Auto-Continue v0.4.13 — Firefox extension

Per-conversation ChatGPT follow-up automation for Firefox with independent tab jobs, Web Locks to prevent duplicate sends, and durable pre-send receipts.

## Changes
- Fix new-chat activation after rollover even when the seed marker is virtualized, the reply is delayed, or untouched default Off settings already exist.
- Bind and persist Enabled plus original run settings and receipt immediately after the new ID is linked to the same-tab seed click; acquire the new Web Lock and separately wait for delivery/response confirmation.
- Preserve explicit independent settings, user disablement and duplicate-delivery guards. Recover still-valid pending v0.4.12 handoffs.
- Add regression coverage for repeated unlimited-mode rollover with hidden user turn, delayed reply, and default Off record.
- Automatic rollover on a current conversation-too-large alert using the official Start new chat control after a 3.5-second grace period.
- Persist tab-scoped handoff and disable old conversation atomically; seed the new blank chat with bounded visible context and configured continuation.
- Transfer run ID, delay, draft mode, send cap and count to the linked new conversation ID; separately confirm delivery before the next follow-up.
- Keep service limits and ambiguous delivery guards; never seed an unrelated populated conversation.
- Support large multiline follow-ups in both settings surfaces without an extension-imposed cap.
- Read full editable DOM, scroll expanded composers and discover form-associated external Send controls.
- Extend bounded readiness for long inputs and roll back unclicked receipts after exceptions.
- Add regression tests for repeated long messages, overflow, clipped rendered text and pre-click recovery.
- Preserve provenance of extension-prepared input in memory, so a pre-click failure can safely retry even with Preserve mode without treating our own text as a manual draft.
- Reconcile whitespace-only rich-text changes for extension-owned content, while retaining strict fenced-code handling and invalidating ownership on trusted human edits.
- Add browser regressions for delayed Send readiness, protected human editing, composer remounts and concurrent tabs.
- Fixed intermittent pre-click composer mismatch from rich-text paragraph normalization. Added bounded DOM-settle and duplicate-append protection with focused browser regression.

- Prevented a delayed settings save from the previous chat from applying its config or Enabled state after SPA navigation.
- Fixed pending Web Locks request ownership across chat changes, stale callbacks, and 20-second request expiry.
- Captured synchronous Web Locks exceptions alongside rejected promises and added structured `leader-error` diagnostics.
- Fixed asynchronous browser-test polling that could incorrectly pass before awaited trace conditions resolved.
- Added browser regressions for saving across navigation, delayed old-chat locks, and synchronous lock failures.
- Added per-conversation draft handling: append continuation and send (default), replace draft and send, or preserve draft and pause.
- Removed the nonempty-composer send block when Append or Replace is configured, without weakening receipt-based duplicate-send protection.
- Fixed multiline contenteditable draft detection, prevented duplicate continuation suffixes and checked for editor changes before clicking Send.
- Retained first-party Retry recovery with a nonempty draft without refreshing and losing that text.
- Added popup and in-page settings plus unit and simulated-browser tests for the new policies. Changing modes can result in sending or discarding an existing unsent draft.
- Replaced the intrusive always-visible badge with a 34px compact, accessible launcher and a modeless responsive settings panel.
- Improved light/dark styling, status indicators, keyboard focus, Escape, outside-click behavior, mobile safe-area support and reduced motion.
- Removed redundant status DOM updates and replaced internal recovery-phase jargon with clear user-facing messages.
- Protected unsaved form edits against storage updates, serialized saves, and prevented pending writes from applying to another conversation after navigation.
- Refined the toolbar popup and added accessibility, viewport, focus and settings-race regression tests.
- Prioritized ChatGPT's visible first-party Retry button for `Message delivery timed out` and `Error in input stream`; no unnecessary Refresh before the first Retry.
- Removed a progress-quiescence requirement that could indefinitely postpone Retry when a failing response's DOM/status kept changing.
- Handles a stale `in_progress` marker when a timeout Retry is available without an active Stop control.
- Preserves bounded recovery and sends the next continuation only after the recovered response completes. Added regression tests reproducing the supplied timeout-button markup.
- Historical stale `in_progress` markers no longer prevent completion detection for the latest assistant turn when ChatGPT omits its terminal-state attribute.
- Prevented duplicate user prompts if a Send click is accepted but its JavaScript handler throws afterward.
- Fixed a Web Locks ownership race and the old conversation's lock-attempt cooldown leaking into the next conversation.
- Restricted Send discovery to the active composer form; excluded unrelated submit/voice buttons and inline edit inputs.
- Fixed persisted recovery state when a planned reload, Stop or Retry cannot actually execute because the UI changed.
- Added browser and unit regression tests for click-then-throw, rapid chat switching, Submit selection, composer priority and deferred recovery.
- Fixed Composer text insertion and Send synchronization when React/Lexical remounts the editor or Send button.
- Added bounded repair for an empty replacement editor, delayed Send readiness, and protection for manual drafts.
- Improved active-form Send selection, hidden control filtering, and precise failed-send diagnostic reasons.
- Added regression tests for remounted editors, delayed Send and stale controls.
- Fixed the GitHub release ZIP to include popup.js and all scripts referenced by popup.html. Added automated artifact-completeness checks.
- Fixed historical `Connection interrupted` warnings being mistaken for current errors.
- Recovery for `Error in input stream` and `Connection interrupted`: observe, reload once when stalled, reconcile, and use first-party Stop or Retry only when safe.
- Support for multiple ChatGPT DOM layouts and composer/send-button states.
- Configurations and tracking per conversation, with safe handling of manual drafts, rate limits, and length limits.
- Bounded diagnostic traces with JSON export to Downloads and analysis scripts.
- Unit, stress, and simulated browser tests for retry, interruption, and multi-tab behavior.

## Install (development build)
1. Download and extract `AutoContinue-0.4.13-Firefox.zip` from the GitHub Release assets.
2. Open `about:debugging#/runtime/this-firefox` in Firefox.
3. Select **Load Temporary Add-on** and choose the extracted `manifest.json`.
4. Reload open ChatGPT tabs and enable the extension for each saved conversation.

This is an unsigned, temporary development extension. Firefox removes temporary add-ons on restart. The ZIP is not a signed, one-click XPI.

## Diagnostics
Export JSON under **Activity & metrics → Export diagnostics** to `Downloads/AutoContinue/diagnostics/`.

## Limitations
The extension uses ChatGPT's first-party browser UI and does not bypass service limits or guarantee uninterrupted operation while the browser or service is unavailable. It does not resend user messages whose delivery is uncertain.
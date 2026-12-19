---
title: "How this is written"
description: "How each note is made: drafted by Claude (an AI) from logs,
  checked against its sources, scanned for private details, and approved by
  shadowbw."
approved: true
sidebar:
  order: 1
---

## Who writes what

Claude, an AI, writes the record: the symptom, environment, what was ruled out, cause, fix, undo and history. It works only from named logs and notes of work done on shadowbw's own systems. The text has no "I", no opinions, and no reason that cannot be pointed to in a log.

shadowbw's own voice is one optional line per note, marked **shadowbw:**. It is dictated, and Claude may fix its spelling and nothing else. If there is no such line, the note has no first-person text.

## How a note is made

1. **Proposed.** After a fix, Claude proposes it as a note. shadowbw says yes or no.
2. **Triaged.** Lab notes are checked against the security rules below. A note that touches authentication, exposure or backups waits at least 30 days after the fix before it can be published.
3. **Drafted** from named sources only. The sources are listed in the private draft.
4. **Claims ledger.** Every number, version, path, log line and command is mapped to the file and line it came from.
5. **Re-run.** Commands and their undo are run again where that is safe, and the date and versions are recorded. A past incident that cannot be re-run is marked as checked against the logs only.
6. **Second check.** A separate AI session with no other context reads only the draft and its sources. It lists anything the sources do not support, and it checks that the note is technically right for a reader: that copy-paste commands work as written, and that systemd, shell and command-line behaviour is what the note says. Those lines are fixed or cut.
7. **Scanned** automatically for private details (below). Any hit stops the page.
8. **Reviewed by shadowbw**, using a five-item checklist: it happened on the owner's own gear; two ledger rows spot-checked against their sources; nothing locates or identifies anything; no sentence they would not say; their line is their own, or there is none.
9. **Published** only after shadowbw approves. The built site is scanned again before it goes up.
10. **Kept current.** When an upstream project changes, the note's status, "Last verified" date and History are updated.

## What is left out

Some details are changed or removed for security. Notes never include hostnames, domains, real IP addresses, ports, hardware serials, account or key IDs, backup schedules, versions of anything reachable from the internet, what is or is not behind single sign-on, or anything about the password manager beyond "self-hosted". Examples use documentation addresses such as `192.0.2.x` and `example.com`. Log excerpts are trimmed, and removed parts are marked `[redacted]`.

The scan checks the source and the built site, including the feeds, sitemap and search index, for IP addresses, domains, MAC addresses, UUIDs, home folder paths, email addresses, secrets and a private list of terms.

## The line under each title

Every note shows its status, the date it was last verified, and one compact line that links back to this page:

- Drafted and re-checked:
  > Drafted by Claude (an AI) from logs of work on systems run by shadowbw · Re-checked *date* · Reviewed and approved by shadowbw
- Drafted from the logs of a past incident:
  > Drafted by Claude (an AI) from the original logs of a past incident on systems run by shadowbw · Checked against those logs, not reproduced · Reviewed and approved by shadowbw
- Written by shadowbw: "Written by shadowbw."

A box marked **shadowbw:** at the end of a note holds shadowbw's own words, dictated and left unedited apart from spelling. Everything else in an AI-drafted note was written by Claude.

## Upstream reports

Bug reports and comments sent to upstream projects are written to stand on their own and are signed as each project requires. Each one is sent only with shadowbw's approval.

## Images

Notes contain no AI-generated images. The site logo and icon were made with an AI image tool (Gemini).

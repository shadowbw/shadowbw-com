---
title: "systemctl is-failed says failed after the fix: a run by hand won't clear it"
description: "systemctl is-failed shows a fixed service as failed: a run by hand
  skips the unit. Start it through systemd or reset-failed. Plus an is-failed
  trap."
approved: true
bench: lab
type: casebook
date: 2026-08-30
updated: 2026-12-18
last_verified: 2026-12-16
verification: reproduced
status: resolved
topic: backups
area: [ systemd, monitoring ]
stack: [ systemd ]
upstream: []
authorship: ai-drafted
shadowbw_line: "My status page showed a fixed backup as broken for 14 hours. Now
  I start the unit, not the script."
fixed_on: 2026-08-30
publish_after: 2026-12-16
---

## Symptom

A status check keeps saying a scheduled job is broken after the problem behind it has been fixed:

```
$ systemctl is-failed example-sync.service
failed
```

The job's script was run by hand after the fix and finished without error, but the unit still shows `Active: failed`, and anything that polls the unit state (a dashboard, a health check) keeps reporting it. In the incident behind this note, a status page showed the job as broken for about 14 hours after the fix.

## Environment

A small home lab (see [the lab by role and tool](/lab/overview/)). The job was a scheduled off-site sync of backups, run as a systemd service inside a container on the hypervisor. A status page checked it with `systemctl is-failed`. The unit name here, `example-sync.service`, is a stand-in.

## Ruled out

- **The fix itself.** Running the sync script directly after the fix completed a full upload and exited 0. The job was working; only its recorded state was old.

## Cause

systemd records a unit's failure and keeps it. From `man systemctl`, under `reset-failed`:

> When a unit fails in some way (i.e. process exiting with non-zero error code, terminating abnormally or timing out), it will automatically enter the "failed" state and its exit code and status is recorded for introspection by the administrator until the service is stopped/re-started or reset with this command.

Running the script directly does not involve the unit, so nothing changes the recorded state. The unit's last run through systemd failed, and that stays its state until the unit runs again or is reset.

Reproduced on 2026-12-16 with a throwaway transient user unit. The stand-in script exits 1 until a flag file (the "fix") exists:

```
$ systemd-run --user --unit=example-sync --service-type=oneshot ./sync.sh
$ systemctl --user is-failed example-sync.service
failed

$ touch ok && ./sync.sh; echo "exit $?"        # the fix, then a run by hand
example-sync: ok
exit 0
$ systemctl --user is-failed example-sync.service
failed

$ systemctl --user start example-sync.service   # run through the unit
$ systemctl --user is-failed example-sync.service
inactive
```

In this reproduction, `inactive` alone does not prove the run succeeded: a transient unit that finishes successfully is unloaded straight away, and `is-failed` prints `inactive` for a unit that is not loaded at all. Re-run on 2026-12-18 (systemd 262), the unit read `LoadState=not-found` after the successful start, and `is-failed` exited 4. A unit with a file on disk, like the real job, stays loaded and reads `Result=success` instead.

## Fix or workaround

Run the job through its unit:

```bash
sudo systemctl start example-sync.service
systemctl is-failed example-sync.service      # now prints "inactive"
```

That also tests the path the scheduled run uses, which a run by hand does not. In the incident this cleared the status.

To clear the record without running the job, `sudo systemctl reset-failed example-sync.service`. It changes only the recorded state, so it does not show the job works.

Drop `sudo` and add `--user` for user units. Neither command changes any configuration. `start` does run the job itself (here, an upload), so run it only once the job is safe to run; `reset-failed` runs nothing.

**A trap for health checks.** `systemctl is-failed` prints `inactive` and exits non-zero for any unit it cannot find, including a misspelled name. A check that only looks for the word `failed` will then report a typo, or a unit that was removed, as healthy. Ask for the load state and the last result as well:

```bash
systemctl show example-sync.service -p LoadState,ActiveState,Result
```

`LoadState=not-found` means the name is wrong or the unit is gone; `Result=success` means the last run through systemd succeeded.

## Upstream

None. This is documented systemd behaviour.

## History

- 2026-08-30: An off-site sync job failed on a storage quota. The quota was raised and the script was run by hand, which succeeded, but the status page kept reporting the job as failed for about 14 hours until the job was started through its unit.
- 2026-12-16: Reproduced with a transient user unit on the laptop (systemd 262): the state stayed `failed` after a successful run by hand and cleared after `systemctl --user start`. `reset-failed` also cleared it.
- 2026-12-18: Added the `is-failed` caveat: for a missing or unloaded unit it prints `inactive` too (checked with a misspelled unit name and with the transient unit after its successful run).

---
title: "powerprofilesctl SIGABRT on resume (Python 3.14, PyGObject): busctl wrapper"
description: "powerprofilesctl set performance dumped core on resume: SIGABRT in
  PyGILState_Ensure, Python 3.14. A busctl wrapper does get and set without
  Python."
approved: true
bench: legion
type: casebook
date: 2026-12-14
updated: 2026-12-18
last_verified: 2026-12-16
verification: from-logs
status: workaround
area: [ power, power-profiles, python ]
upstream:
  - {
      project: omacom/omarchy,
      url: "https://github.com/omacom/omarchy/issues/8596",
      state: open
    }
  - {
      project: python/cpython,
      url: "https://github.com/python/cpython/issues/124619",
      state: open
    }
authorship: ai-drafted
shadowbw_line: "I tested the upstream fix on this laptop. Until it merges, the wrapper stays."
publish_after: 2026-12-16
hardware: legion-5-15agp11
versions:
  omarchy: "4.6.1-1"
  kernel: "7.3.6-17-omarchy"
  python: "3.14.10-1"
  python-gobject: "3.58.1-1"
  glib2: "2.90.2-1"
  omarchy-power-profiles-daemon: "0.30-10"
---

## Symptom

Shortly after a resume from sleep, the power profile stayed on Balanced with AC connected, although the saved profile for AC was Performance. The journal had a core dump from the same second:

```text
           PID: [redacted] (powerprofilesct)
           TID: [redacted] (gdbus)
        Signal: 6 (ABRT) si_code: SI_TKILL
  Command Line: /usr/bin/python3 /usr/bin/powerprofilesctl set performance
    Executable: /usr/bin/python3.14

Stack trace of thread [redacted] (the gdbus thread):
#2  abort (libc.so.6 + 0x25685)
#4  _Py_FatalErrorFunc (libpython3.14.so.1.0 + 0x166197)
#6  PyEval_RestoreThread (libpython3.14.so.1.0 + 0x2388ad)
#7  PyGILState_Ensure (libpython3.14.so.1.0 + 0x32a5fa)
#8  n/a (_gi.cpython-314-x86_64-linux-gnu.so + 0x11cce)
#10 g_object_unref (libgobject-2.0.so.0 + 0x22ef0)
#16 g_main_loop_run (libglib-2.0.so.0 + 0x6af77)

Stack trace of thread [redacted] (the main thread):
#0  XFreeThreads (libX11.so.6 + 0x293bc)
#4  exit (libc.so.6 + 0x4109e)
#6  __libc_start_main (libc.so.6 + 0x278b9)
```

Trimmed from `coredumpctl info`: addresses and some frames removed, frame numbers kept.

## Environment

The laptop on [the machine page](/legion/machine/), with the versions in the box above. power-profiles-daemon was running and answering at the time.

## Ruled out

- **A stopped or masked power-profiles-daemon.** The existing Omarchy issue for this crash is titled for the masked-daemon case. Here the daemon was active.

## Cause

**The caller.** The crash was logged within a second of the wake from s2idle: the kernel logged `PM: suspend entry (s2idle)` 12 s before it and `PM: suspend exit` 1 s after it. The process environment saved in the core holds Quickshell's variables (`QS_DISABLE_CRASH_HANDLER`, `QS_DISABLE_FILE_WATCHER`, `QS_NO_RELOAD_POPUP`), so the Omarchy shell started it.

The shell's battery service runs `omarchy-powerprofiles-set ac` or `omarchy-powerprofiles-set battery` when UPower reports a change in the on-battery state (`Service.qml`, lines 105-113 and 225-231). `omarchy-powerprofiles-set` then calls `powerprofilesctl set "$profile"` (line 58). Called as `omarchy-powerprofiles-set ac` without a profile name, it uses the saved profile for AC, or Performance if none is saved (lines 46-56). Either way that matches `set performance`. Whether UPower's on-battery signal fired at that resume was not logged, so this path is the likely caller, not a proven one.

**The crash.** `powerprofilesctl` is a Python script that uses PyGObject. In the dump, the main thread is already in `exit()` while GLib's D-Bus worker thread (`gdbus`) releases an object, calls back into Python through PyGObject (`PyGILState_Ensure`), and Python stops the process with a fatal error. CPython issue python/cpython#124619, "PyGILStateEnsure() (Probably) Crashes If Called After Finalization", covers that call after shutdown.

Omarchy's own battery service already avoids this for reads. A comment in `Service.qml` (lines 181-184) says it reads the profile with `busctl` instead of `powerprofilesctl get` because spawning the Python script "trips a CPython 3.14 shutdown race (python/cpython#124619)".

Whether the `set` reached the daemon before the abort, or something reset the profile after resume, was not determined.

## Fix or workaround

A wrapper earlier in `PATH` handles `get` and `set <profile>` with `busctl`, talking to power-profiles-daemon's D-Bus property directly. Everything else is passed to the real `powerprofilesctl`. The wrapper uses the older bus name `net.hadess.PowerProfiles`; on 2026-12-18 the daemon answered on both it and the current name, `org.freedesktop.UPower.PowerProfiles`.

`/usr/local/bin/powerprofilesctl` (owned by root, mode 0755; installing it needs sudo):

```bash
#!/bin/bash
# get / set <profile> over D-Bus; everything else goes to the real tool.
real=/usr/bin/powerprofilesctl
bus=(net.hadess.PowerProfiles /net/hadess/PowerProfiles net.hadess.PowerProfiles ActiveProfile)

if [[ $# -eq 1 && $1 == get ]]; then
  out=$(busctl get-property "${bus[@]}") || exec "$real" "$@"
  out=${out#s \"}; printf '%s\n' "${out%\"}"
  exit 0
elif [[ $# -eq 2 && $1 == set && $2 != -* ]]; then
  busctl set-property "${bus[@]}" s "$2"
  exit
fi
exec "$real" "$@"
```

The comment lines at the top are shortened; the code is as installed. Take a snapshot first if the system has them (a snapper snapshot was taken here before the change).

**Check it is the one in use.** The Omarchy shell's environment has `/usr/local/bin` before `/usr/bin` in `PATH`, so Omarchy scripts started by the shell pick up the wrapper. In a terminal:

```bash
type -a powerprofilesctl
powerprofilesctl get
```

On 2026-12-16 the first lists `/usr/local/bin/powerprofilesctl` before `/usr/bin/powerprofilesctl`, and the second prints the active profile (`performance`).

**Undo.** `sudo rm /usr/local/bin/powerprofilesctl`.

**Limits.**

- `list` and every other subcommand still run the Python script. `omarchy-powerprofiles-set` calls `omarchy-powerprofiles-list` (line 30), which runs `powerprofilesctl list`, so each automatic profile change still starts the Python script once.
- No core dump from Python is on record since the wrapper went in on 2026-12-14. The kernel log shows 5 resumes since then. With one crash on record before it, that is too few to show the wrapper has stopped the crashes.
- An Omarchy update does not remove a file in `/usr/local/bin`, so the wrapper stays until it is deleted.

## Upstream

- **omacom/omarchy#8596**, "powerprofilesctl crashes (SIGABRT) when power-profiles-daemon is masked", has the same stack. On 2026-12-16 it is open with 18 comments. Nothing from this laptop was posted there: a comment was drafted on 2026-12-14 and dropped because the thread already covered the crash.
- **Open Omarchy pull requests** on 2026-12-16: #12552 "Read and set the power profile over D-Bus instead of powerprofilesctl" (marked as fixing #8596), #23267 "Use busctl fast path in omarchy-powerprofiles-list and omarchy-powerprofiles-set", and #23295 "Avoid powerprofilesctl get in Menu power-profiles provider". None is merged.
- **python/cpython#124619** is open; last updated 2026-11-16.

The wrapper can be removed when this prints nothing, meaning Omarchy's helpers no longer call `powerprofilesctl`:

```bash
grep -n powerprofilesctl /usr/share/omarchy/bin/omarchy-powerprofiles-set /usr/share/omarchy/bin/omarchy-powerprofiles-list
```

On 2026-12-16 (Omarchy 4.6.1-1) it prints two lines.

## History

- 2026-12-14: `powerprofilesctl set performance` dumped core as the laptop woke from s2idle. The wrapper was installed in `/usr/local/bin` the same day, after a snapper snapshot. The existing Omarchy issue and fix pull request were found; nothing was posted.
- 2026-12-16: Re-checked on Omarchy 4.6.1-1: the wrapper is first in `PATH`, `get` works through it, both Omarchy helpers still call `powerprofilesctl`, and no further Python core dumps.
- 2026-12-16: Omarchy PR #23267 tested on this laptop from a scratch copy: its `list` and `set` start no Python process (checked with `strace`), output is unchanged, and `set` went from 160 ms to 17 ms (median of 15). Result posted to the pull request: https://github.com/omacom/omarchy/pull/23267#issuecomment-7785790084. The resume crash itself could not be triggered on demand, so this does not show that the PR fixes #8596.

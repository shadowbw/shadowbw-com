---
title: "Reading nvidia_0/actual_brightness wakes a suspended NVIDIA GPU (Legion
  5 15AGP11)"
description: "In hybrid mode on the Legion 5 15AGP11, a plain read of
  /sys/class/backlight/nvidia_0/actual_brightness as a normal user takes about
  0.87-0.92 s and moves the runtime-suspended RTX 5070 from suspended to active,
  although the panel is on the AMD iGPU."
approved: true
bench: legion
type: casebook
date: 2026-12-14
updated: 2026-12-16
last_verified: 2026-12-16
verification: reproduced
status: reported
area: [ gpu, nvidia, runtime-pm, backlight ]
upstream:
  - {
      project: NVIDIA/open-gpu-kernel-modules,
      url: "https://github.com/NVIDIA/open-gpu-kernel-modules/issues/1413",
      state: open
    }
authorship: ai-drafted
shadowbw_line: ""
publish_after: 2026-12-16
hardware: legion-5-15agp11
versions:
  omarchy: "4.6.1-1"
  kernel: "7.3.6-17-omarchy"
  nvidia: "620.85.02 open kernel modules"
  firmware: "T3CN41WW"
---

## Symptom

The NVIDIA GPU leaves runtime suspend whenever something reads `/sys/class/backlight/nvidia_0/actual_brightness`. Each read takes about 0.87-0.92 s to return (two sets of trials, below). The internal panel is not on the NVIDIA GPU, so the read wakes a GPU that has no panel attached. No root is needed.

Reading `brightness` in the same folder returns at once and leaves the GPU suspended.

## Environment

The laptop on the machine page ([`/legion/machine/`](/legion/machine/)), in hybrid mode. Checked on 2026-12-16:

- The panel is eDP-1 on the AMD GPU, with the `amdgpu_bl1` backlight. The NVIDIA GPU's own connector, `card0-eDP-2`, is `disconnected`.
- `/sys/class/backlight/nvidia_0` is still registered: type `raw`, maximum 100.
- Runtime power management is on for the NVIDIA GPU (`power/control` is `auto`).

## Reproduce

All reads, as a normal user. The NVIDIA GPU here is at PCI address `0000:c2:00.0`; find yours with `lspci -D | grep -i nvidia` (`lspci` can itself wake the GPU, so run it first and then wait).

```bash
D=/sys/bus/pci/devices/0000:c2:00.0/power
cat $D/runtime_status                                # wait until this prints "suspended"
time cat /sys/class/backlight/nvidia_0/brightness
cat $D/runtime_status                                # still "suspended"
time cat /sys/class/backlight/nvidia_0/actual_brightness
cat $D/runtime_status                                # now "active"
```

Results. Each read started with the GPU `suspended`:

| Date | Read | Time per read | Status after |
|---|---|---|---|
| 2026-12-14 | `actual_brightness`, 3 trials | 913, 919, 914 ms | active |
| 2026-12-16 | `brightness`, 3 trials | 1-2 ms | suspended |
| 2026-12-16 | `actual_brightness`, 3 trials | 868, 866, 870 ms | active |

Both files returned `100`.

## Ruled out

- **Reads of the backlight folder in general.** `brightness` does not wake the GPU (3 of 3 on 2026-12-16).
- **A boot delay on this laptop.** The issue describes `systemd-backlight@backlight:nvidia_0.service` taking 2.81 s at boot on the reporter's laptop. Here it took 27 ms on 2026-12-14, because the NVIDIA GPU was already awake when that unit ran.

The write path (setting the brightness) was not tested on this laptop.

## Cause

From the issue's analysis of the 610.57.04 driver source, not checked here: nvidia-modeset registers an `nvidia_<n>` backlight as soon as the GPU lists an internal display, without checking whether that panel is connected to this GPU. The issue says a write goes through `nvKmsSetBacklight()` to a resource manager (RM) control, so the GPU is resumed to set the backlight of a panel it does not drive, and that reads of `actual_brightness` take the same route (`nvKmsGetBacklight()`).

The measurements here fit that description: the file that wakes the GPU is `actual_brightness`, and the panel the backlight claims to control is not connected to the NVIDIA GPU.

## Fix or workaround

None applied. Anything that polls `actual_brightness` on `nvidia_0` keeps waking the NVIDIA GPU. Whether any program on this laptop polls it was not checked.

## Upstream

NVIDIA/open-gpu-kernel-modules#1413 was opened by another user with an ASUS laptop and an Intel iGPU, on driver 610.57.04 (same code in 615.71.09). It showed the write path waking the GPU.

Data from this laptop was added to that issue on 2026-12-15: an AMD iGPU and Lenovo laptop, driver 620.85.02, the read-only trigger (`actual_brightness` wakes the GPU, `brightness` does not), and no boot delay here.

On 2026-12-16 the issue is open, with 1 comment (the one from this laptop) and no reply from NVIDIA. Issue #1626 (raw backlight resets to 31 after s2idle) is a different bug.

This note can be closed when the reproduction above leaves the GPU `suspended` after the `actual_brightness` read, or `nvidia_0` is no longer registered in hybrid mode.

## History

- 2026-12-14: Reproduced 3 of 3 (913, 919, 914 ms) on driver 620.85.02.
- 2026-12-15: Data added to NVIDIA/open-gpu-kernel-modules#1413.
- 2026-12-16: Reproduced again, 3 of 3 (868, 866, 870 ms), with `brightness` as the control (1-2 ms, GPU stayed suspended). Note drafted.

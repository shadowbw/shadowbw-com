---
title: "Performance profile on battery gets Balanced limits: CPU 50 W, NVIDIA 55
  W (Legion 5 15AGP11)"
description: "On the Legion 5 15AGP11 on battery, the Performance power profile
  runs with the Balanced limits (CPU package power flat at 50.0 W, NVIDIA
  enforced limit 55 W) while power-profiles-daemon, amd-pmf and
  lenovo-wmi-gamezone all report performance."
approved: true
bench: legion
type: casebook
date: 2026-12-14
updated: 2026-12-16
last_verified: 2026-12-16
verification: from-logs
status: reported
area: [ power, platform-profile, nvidia ]
upstream:
  - {
      project: omacom/omarchy,
      url: "https://github.com/omacom/omarchy/issues/22926",
      state: open
    }
authorship: ai-drafted
shadowbw_line: ""
publish_after: 2026-12-16
hardware: legion-5-15agp11
versions:
  omarchy: "4.6.1-1"
  kernel: "7.3.6-17-omarchy"
  omarchy-power-profiles-daemon: "0.30-10"
  nvidia: "620.85.02 open kernel modules"
  firmware: "T3CN41WW"
---

## Symptom

On battery, selecting the Performance power profile changes what the software reports but not the power limits. The power LED stays white (the Balanced colour), and under an all-core load the CPU package power holds at exactly 50.0 W, the same as Balanced on battery.

Every software layer reports `performance` at the same time: power-profiles-daemon, both kernel platform-profile drivers (`amd-pmf` and `lenovo-wmi-gamezone`), `/sys/firmware/acpi/platform_profile` and the CPU's energy performance preference. power-profiles-daemon's `PerformanceDegraded` property is empty.

## Environment

The laptop on the machine page ([`/legion/machine/`](/legion/machine/)). Measured on 2026-12-14 with the versions in the box above. They were unchanged on 2026-12-16.

## Measurements

One run per state on 2026-12-14. Each run set the profile through power-profiles-daemon over D-Bus, waited 30 s, recorded 10 s idle, then 40 s with one `yes` process per CPU thread (20 threads). Values are the average of the last 10 s of load. The NVIDIA limit was read with `nvidia-smi` after the load window. The LED colour was read by eye.

| State | LED | Reported profile | All-core clock | CPU package power (amdgpu PPT) | Tctl | NVIDIA enforced limit |
|---|---|---|---|---|---|---|
| Balanced, AC | white | balanced | 4013 MHz | 70.3 W, still rising | 83.8 °C | 60 W |
| Performance, AC | red | performance | 4012 MHz | 71.0 W, still rising | 86.7 °C | 100 W |
| Balanced, battery | white | balanced | 3852 MHz | 50.0 W, flat | 71.6 °C | 55 W |
| Performance, battery | white | performance | 3853 MHz | 50.0 W, flat | 72.1 °C | 55 W |

On battery the package power reached 50.0 W about 15 s into the load and stayed there, in both profiles. On AC there was no such ceiling within the 40 s window: power was still rising past 70 W at the end.

The per-run records show the same Lenovo firmware attributes in all four states:

```text
fw_ppt_pl1_spl=65
fw_ppt_pl2_sppt=85
fw_gpu_nv_ctgp=60
```

Limits of the data: one run per state, 40 s windows, one wall-clock timestamp per sample, and no RAPL energy counter (it needs root here). The battery's `power_now` reading lags.

## Ruled out

- **Temperature.** On battery the 50.0 W ceiling appeared at about 71-72 °C Tctl. On AC, Tctl reached 86.7 °C with no ceiling. The battery ceiling is a power limit, not a thermal one.
- **The profile not being applied in software.** The daemon, both platform-profile drivers, the ACPI file and the energy performance preference all read `performance` in the Performance-on-battery run.
- **The Lenovo firmware attributes as a way to detect it.** `ppt_pl1_spl`, `ppt_pl2_sppt`, `gpu_nv_ctgp` and the others under `/sys/class/firmware-attributes/lenovo-wmi-other-0/` read the same in every state, so they do not show which limits are in force.
- **A general readback failure in `lenovo-wmi-gamezone`.** On battery, each press of Fn+Q changed the driver's reported profile within about 1 s: the blue LED read `low-power` and white read `balanced`. The driver follows mode changes that the firmware makes itself. In the Performance-on-battery run, by contrast, it kept reporting `performance` while the Balanced limits were in force (one run, so this contrast rests on a single measurement).

During the Fn+Q presses, `amd-pmf` stayed at `balanced`, and `/sys/firmware/acpi/platform_profile` read `custom` while the LED was blue. That is a side observation, not part of this issue.

## Cause

Not traced. On battery, a Performance request ends up with the Balanced-on-battery budget for both the CPU (50.0 W) and the NVIDIA GPU (55 W), and the LED shows the Balanced colour, while the daemon and the kernel drivers report the requested profile. Where the request is refused was not found.

## Fix or workaround

None. On AC, Performance does get its own limits: the NVIDIA enforced limit is 100 W, against 60 W for Balanced.

**Check a laptop for the same behaviour.** On battery, select Performance, then read:

```bash
cat /sys/class/platform-profile/*/profile
nvidia-smi --query-gpu=enforced.power.limit --format=csv,noheader
```

On this laptop the first prints `performance` for both drivers and the second prints `55.00 W`. `nvidia-smi` wakes the NVIDIA GPU if it is runtime-suspended. Neither command needs sudo.

## Upstream

omacom/omarchy#22926 was opened by another user with an older Legion generation (15ACH6H, Ryzen 5800H). Data from this laptop was added to that issue on 2026-12-14: the second generation, the 50.0 W CPU ceiling, the 55 W NVIDIA limit, the static firmware attributes and the Fn+Q contrast.

On 2026-12-16 the issue is open, with 5 comments, last updated 2026-12-15.

This note can be closed when, on battery, Performance gets limits above the Balanced ones, or when the software stops reporting `performance` while the Balanced limits are in force.

## History

- 2026-12-14: Four runs measured (AC and battery, Balanced and Performance) and the Fn+Q presses recorded. Data added to omacom/omarchy#22926.
- 2026-12-16: Re-read on AC with Performance selected: both platform-profile drivers and the ACPI file read `performance`, `PerformanceDegraded` is empty, and the three firmware attributes still read 65, 85 and 60. The battery runs were not repeated (they need the laptop unplugged). Note drafted.

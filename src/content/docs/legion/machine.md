---
title: "Legion 5 15AGP11 on Linux (Omarchy): hardware, device IDs and what works"
description: "Lenovo Legion 5 15AGP11 (83Q6) on Omarchy Linux: Ryzen AI 9 465,
  Radeon 880M, RTX 5070 Laptop GPU; PCI and USB IDs, versions, and what works."
approved: true
sidebar:
  order: 1
  label: "The machine: Legion 5 15AGP11"
---

All notes on this bench come from this one laptop. Values below were read on 2026-12-16 and are updated when they change.

## System

| Item | Value |
|---|---|
| Model | Lenovo Legion 5 15AGP11, machine type 83Q6 |
| Firmware (BIOS) | T3CN41WW, dated 2026-10-20 |
| CPU | AMD Ryzen AI 9 465 w/ Radeon 880M |
| Memory | 30 GiB reported by `free -g` |
| Display | Internal panel, 2560 x 1600 at 165 Hz (eDP) |
| Battery | L24M4PC0, 80 Wh design capacity |
| Platform profiles | `low-power`, `balanced`, `performance` |
| Graphics mode | Hybrid: internal panel on the AMD iGPU, NVIDIA GPU for offload. The machine has a MUX |

## Devices

From `lspci -nn`, `lspci -k` and `lsusb`.

| Device | Bus address | Vendor:device ID | Kernel driver |
|---|---|---|---|
| NVIDIA GeForce RTX 5070 Laptop GPU (GB206M), class 0300 "VGA compatible controller" | `c2:00.0` | `10de:2d58` | nvidia (open modules) |
| NVIDIA GB206 HD audio | `c2:00.1` | `10de:22eb` | snd_hda_intel |
| AMD Radeon 880M iGPU (Strix), class 0380 "Display controller" | `c3:00.0` | `1002:150e` | amdgpu |
| AMD Radeon HD audio | `c3:00.1` | `1002:1640` | snd_hda_intel |
| AMD audio coprocessor | `c3:00.5` | `1022:15e2` | snd_acp_pci |
| AMD Ryzen HD audio | `c3:00.6` | `1022:15e3` | snd_hda_intel |
| SK hynix PVC10 NVMe SSD, 1 TB | `bf:00.0` | `1c5c:1f69` | nvme |
| Realtek RTL8922AE Wi-Fi 7 | `c0:00.0` | `10ec:8922` | rtw89_8922ae |
| Realtek RTL8111/8168 Gigabit Ethernet | `c1:00.0` | `10ec:8168` | r8169 |
| AMD USB4 routers (2) | `c5:00.5`, `c5:00.6` | `1022:151c`, `1022:151d` | |
| Realtek Bluetooth (USB) | | `0bda:d922` | |
| Chicony integrated camera (USB) | | `04f2:b874` | |
| ITE device 8258 (USB) | | `048d:c615` | |

The AMD iGPU reports PCI class 0380 ("Display controller") rather than 0300 ("VGA compatible controller") and has no `boot_vga` attribute. This matters for [the Chrome black video note](/legion/chrome-black-video-hybrid-gpu/).

## Software versions

| Component | Version |
|---|---|
| Omarchy | 4.6.1-1 |
| Kernel | 7.3.6-17-omarchy (`linux-omarchy` 1:7.3.6-17) |
| NVIDIA kernel modules | open modules 620.85.02 (`linux-omarchy-nvidia-open` 1:7.3.6-17) |
| NVIDIA user space | `nvidia-utils` 620.85.02-2 |
| Mesa | 26.3.1-3 |
| Hyprland | 0.57.2-12.1 |
| linux-firmware | 20261124-1 |
| amd-ucode | 20261124-1 |

## What works

Only areas covered by a note on this bench are listed, so the table grows as notes are added.

| Area | State | Note |
|---|---|---|
| Hybrid graphics | Works: the internal panel runs on the AMD iGPU (eDP-1, `amdgpu_bl1` backlight) and the NVIDIA GPU is available for offload (checked 2026-12-16) | [Backlight read wakes the dGPU](/legion/backlight-read-wakes-dgpu/) |
| Sleep (s2idle) | Works: the kernel logs `PM: suspend entry (s2idle)` and `PM: suspend exit`; 5 resumes logged between 2026-12-14 and 2026-12-16 | [powerprofilesctl aborts on resume](/legion/powerprofilesctl-aborts-on-resume/) |
| Power profiles on AC | Works: Performance gets its own limits on AC (NVIDIA enforced limit 100 W, against 60 W for Balanced; power LED red). Fn+Q changes the mode and `lenovo-wmi-gamezone` follows within about 1 s | [Performance profile on battery](/legion/performance-profile-on-battery/) |
| Performance power profile on battery | Partial: gets Balanced limits (CPU 50 W, NVIDIA 55 W). Data added to an existing upstream issue (Omarchy #22926) | [Performance profile on battery](/legion/performance-profile-on-battery/) |
| NVIDIA GPU runtime suspend | Partial: the GPU does reach `suspended` (`power/control` is `auto`), but reading `nvidia_0/actual_brightness` wakes it (about 0.87–0.92 s each time, re-checked 2026-12-16). Data added to an existing upstream issue (NVIDIA #1413) | [Backlight read wakes the dGPU](/legion/backlight-read-wakes-dgpu/) |
| Hardware video decode in Chrome, hybrid mode | Black video fixed with a workaround; hardware decode not yet confirmed | [Chrome plays black video on hybrid AMD + NVIDIA](/legion/chrome-black-video-hybrid-gpu/) |
| `powerprofilesctl` after resume | Partial: aborts on resume; a busctl wrapper handles `get` and `set` (`get` re-checked 2026-12-16) | [powerprofilesctl aborts on resume](/legion/powerprofilesctl-aborts-on-resume/) |

Wi-Fi 7, USB4 docking, external displays and audio have no note yet, so they are not rated here.

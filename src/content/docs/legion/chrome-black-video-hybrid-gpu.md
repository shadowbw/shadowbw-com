---
title: "Google Chrome plays black video on hybrid AMD + NVIDIA (Legion 5 15AGP11)"
description: "On the Legion 5 15AGP11 in hybrid mode, Omarchy sets
  LIBVA_DRIVER_NAME=nvidia because the Radeon 880M iGPU reports PCI class 0x0380
  with no boot_vga, and Google Chrome video plays black with audio."
approved: true
bench: legion
type: casebook
date: 2026-12-01
updated: 2026-12-16
last_verified: 2026-12-16
verification: from-logs
status: workaround
area: [ gpu, chrome, video ]
upstream:
  - { project: omacom/omarchy, url: "", state: not-filed }
authorship: ai-drafted
shadowbw_line: ""
publish_after: 2026-12-16
hardware: legion-5-15agp11
versions:
  omarchy: "4.6.1-1 (first seen on 4.5.0-3)"
  kernel: "7.3.6-17-omarchy"
  nvidia: "620.85.02 open kernel modules (first seen on 615.78.08)"
  mesa: "26.3.1-3"
  hyprland: "0.57.2-12.1 (first seen on 0.56.2)"
  google-chrome: "159.0.8154.58-1 (version when first seen not recorded)"
---

## Symptom

YouTube and other hardware-decoded video in Chrome plays with sound and a black picture.

The graphical session has `LIBVA_DRIVER_NAME=nvidia` and `__GLX_VENDOR_LIBRARY_NAME=nvidia` set, although the internal panel is driven by the AMD iGPU.

## Environment

The laptop on the machine page ([`/legion/machine/`](/legion/machine/)), running in hybrid mode: the internal panel is on the AMD Radeon 880M iGPU and the NVIDIA RTX 5070 Laptop GPU is available for offload. The Legion 5 15AGP11 has a MUX, so either GPU can drive the panel.

| | When first seen (2026-12-01) | Re-checked (2026-12-16) |
|---|---|---|
| Omarchy | 4.5.0-3 | 4.6.1-1 |
| Hyprland | 0.56.2 | 0.57.2-12.1 |
| NVIDIA open kernel modules | 615.78.08 | 620.85.02 |
| Google Chrome | not recorded | 159.0.8154.58-1 |
| Kernel | not recorded | 7.3.6-17-omarchy |

## Ruled out

Not recorded. The original notes do not list other causes that were tested and excluded.

## Cause

Omarchy sets the NVIDIA video and GLX variables only when NVIDIA drives the display. In `default/hypr/nvidia.lua`, on a machine with a GSP-capable NVIDIA GPU:

```lua
local nvidia_is_display = o.shell_succeeds(o.shell_quote(nvidia_display))
if o.shell_succeeds(o.shell_quote(nvidia_gsp)) then
  hl.env("NVD_BACKEND", "direct")
  if nvidia_is_display then
    hl.env("LIBVA_DRIVER_NAME", "nvidia")
    hl.env("__GLX_VENDOR_LIBRARY_NAME", "nvidia")
  end
```

The check is `bin/omarchy-hw-nvidia-display`. It looks only at PCI devices whose class starts with `0x03` and reads each one's `boot_vga` attribute. It exits 1 (not the display GPU) only if a non-NVIDIA device has `boot_vga` set to 1. In every other case, including "no device claims boot_vga", it exits 0, which means "assume NVIDIA is the display".

On this laptop, the AMD iGPU is a "Display controller" (class `0x0380`), not a "VGA compatible controller" (`0x0300`), and it has no `boot_vga` attribute. Read from sysfs on 2026-12-16:

```text
0000:c2:00.0 class=0x030000 vendor=0x10de boot_vga=0
0000:c3:00.0 class=0x038000 vendor=0x1002 boot_vga=missing
```

No device claims `boot_vga`, so the script exits 0 and the NVIDIA variables are set. It still exits 0 on Omarchy 4.6.1-1.

The panel is on the AMD GPU. The connected internal connector belongs to the AMD card (2026-12-16; card numbers can change between boots):

```text
card0  vendor=0x10de (0000:c2:00.0)  card0-eDP-2  disconnected
card1  vendor=0x1002 (0000:c3:00.0)  card1-eDP-1  connected
```

The recorded explanation from the 2026-12-01 investigation: Chrome renders on the AMD render node, but `LIBVA_DRIVER_NAME=nvidia` tells it to load NVIDIA's VA-API driver, so hardware decode fails and the picture stays black. No decoder error line was saved, so this step is from the notes, not from a log.

## Fix or workaround

Add these two lines to the end of `~/.config/hypr/hyprland.lua`, then log out and back in:

```lua
hl.env("LIBVA_DRIVER_NAME", "radeonsi")
hl.env("__GLX_VENDOR_LIBRARY_NAME", "mesa")
```

`hyprland.lua` loads Omarchy's defaults near its top (`require("default.hypr.omarchy")`). Lines added at the end of the file run after that, so these values replace the NVIDIA ones. No sudo is needed. Make a copy of the file first, for example `cp ~/.config/hypr/hyprland.lua ~/.config/hypr/hyprland.lua.bak`.

**Check it took effect.** After logging back in, in a new terminal:

```bash
echo "$LIBVA_DRIVER_NAME $__GLX_VENDOR_LIBRARY_NAME"
systemctl --user show-environment | grep -E 'LIBVA|GLX'
```

On 2026-12-16 the first prints `radeonsi mesa` and the second shows `LIBVA_DRIVER_NAME=radeonsi` and `__GLX_VENDOR_LIBRARY_NAME=mesa`.

**Undo.** Delete the two lines (or restore the copy), then log out and back in.

**Limits.**

- The override is global. It has not been tested with the MUX set so that the NVIDIA GPU drives the panel, where the NVIDIA values would be the right ones.
- Apps launched in a way that skips the Hyprland session environment do not get the override. On 2026-12-16 one such Chrome process had neither variable and played video normally.
- If an Omarchy update rewrites `hyprland.lua`, the lines are lost and the black video returns.
- `chrome://gpu` was not checked for "Video Decode: Hardware accelerated" after the change.

## Upstream

Not filed with omacom/omarchy. An issue draft exists; it has not been checked against existing issues yet.

The draft proposes that `omarchy-hw-nvidia-display` first look for a *connected* internal panel connector (`eDP`, `LVDS`, `DSI`) under `/sys/class/drm` and use that card's vendor, falling back to the `boot_vga` logic only when no internal panel is connected. Checking "connected" rather than "present" matters on MUX laptops, where both GPUs expose an eDP connector.

The workaround can be removed when this prints `1` on the laptop in hybrid mode:

```bash
/usr/share/omarchy/bin/omarchy-hw-nvidia-display; echo $?
```

On 2026-12-16 (Omarchy 4.6.1-1) it prints `0`.

## History

- 2026-12-01: Black video found in Chrome. Workaround added to `hyprland.lua`, with a backup copy of the file.
- 2026-12-06: Workaround confirmed still in place (lines 35-36 of `hyprland.lua`).
- 2026-12-16: A Chrome process started without any of these variables in its environment (no `LIBVA_DRIVER_NAME`, no `__GLX_VENDOR_LIBRARY_NAME`) plays YouTube with a picture. Environment read from `/proc/<pid>/environ`; playback confirmed by shadowbw. This fits the cause: the black picture comes from the `nvidia` value, not from the variables being unset.
- 2026-12-16: Re-checked on Omarchy 4.6.1-1: the detector still exits 0, the AMD card still owns the connected panel, and the session still has the override values. Note drafted.

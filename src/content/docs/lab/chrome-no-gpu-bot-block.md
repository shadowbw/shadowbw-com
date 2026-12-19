---
title: "Chrome flagged as a bot after an NVIDIA driver install with no reboot"
description: "DataDome bot protection blocked Chrome on a Linux Mint PC: NVIDIA
  driver installed, no reboot, GPU process on --use-gl=disabled. A reboot fixed
  it."
approved: true
bench: lab
type: casebook
date: 2026-12-18
updated: 2026-12-18
last_verified: 2026-12-18
verification: from-logs
status: resolved
topic: other
area: [ gpu, chrome, linux ]
stack: [ linux-mint, google-chrome, nvidia ]
versions:
  linux-mint: "22"
  google-chrome: "159"
  nvidia: "580"
upstream: []
authorship: ai-drafted
shadowbw_line: "Nine days of a pending reboot showed up as a parts website
  calling the PC a bot. Reboot after a driver install, even a remote one."
fixed_on: 2026-12-18
publish_after: 2026-12-18
---

## Symptom

One desktop PC could no longer use an online parts supplier's website. The site refused it with a message about suspicious network activity. Another machine on the same network, sharing the same public IP address, loaded the site normally in Chrome.

## Environment

- Linux Mint 22 desktop with an NVIDIA GTX 960 (Maxwell), several user accounts, Google Chrome 159.
- Nine days earlier the PC had been reinstalled, and the NVIDIA 580 driver and a newer HWE kernel had been installed remotely. The first reboot to load them never happened.
- The site sits behind DataDome bot protection: its challenge page loads from a DataDome captcha host.

## Ruled out

- **The network or IP address.** The PC had no VPN or exit node. Chrome on another machine behind the same public IPv4 address loaded the site without a challenge. The site has no IPv6 address, so the PC's rotating IPv6 addresses played no part.
- **Browser extensions.** The affected Chrome profile had only Google Docs Offline, the Chrome Web Store payments helper and a password manager. There was no ad blocker or proxy extension, which is what DataDome's own block page asks people to turn off.
- **Clock and DNS.** The clock was synchronised and `/etc/hosts` was stock.

## Cause

The driver install had never taken effect. Version numbers are trimmed to the major version:

```text
$ ls -l /var/run/reboot-required
-rw-r--r-- 1 root root 0 Dec  9 14:55 /var/run/reboot-required
$ uname -r
6.[trimmed]-generic
$ lsmod | grep -E '^(nvidia|nouveau) '
nouveau              3010560  21
```

The PC was still on the old kernel with the `nouveau` kernel module, and Chrome had turned its GPU off. Its GPU process was running with:

```text
--use-gl=disabled
```

**Why the GPU was off.** `nouveau` by itself supports OpenGL on a GTX 960 through Mesa, so the old driver alone does not explain it. The likely reason is a mismatch: the install had already put NVIDIA's proprietary user-space OpenGL and EGL libraries in place, and those work only with NVIDIA's own kernel module, which was not loaded. Chrome's GPU process then fails to set up OpenGL, and Chrome falls back to drawing in software. This step is an inference: Chrome's GPU report (`chrome://gpu`) was not saved before the reboot.

**Why that looks like a bot.** Without the GPU, Chrome draws pages in software. Bot-protection services fingerprint the browser, and a desktop Chrome with no GPU looks more like an automated or headless browser than a person's. A short burst of quick searches and filter changes on the site then tipped it into a block. DataDome doesn't say why it blocks a visitor, so this is also an inference: it rests on the one difference between the blocked PC and the machine that got through, and on the block going away when that difference did.

## Fix or workaround

Reboot, so that the new kernel and the NVIDIA kernel module load:

```bash
sudo reboot
```

Afterwards (versions trimmed):

```text
$ uname -r
7.[trimmed]-generic
$ nvidia-smi --query-gpu=name,driver_version --format=csv,noheader
NVIDIA GeForce GTX 960, 580.[trimmed]
$ lsmod | grep -E '^(nvidia|nouveau) '
nvidia              105365504  110 nvidia_uvm,nvidia_drm,nvidia_modeset
```

Chrome's GPU process no longer carries `--use-gl=disabled`, and the site loads again.

To check a machine without rebooting first, open `chrome://gpu` in Chrome. If most of the "Graphics Feature Status" lines read "Software only" or "Disabled", Chrome is running without a GPU. From a shell, `ps -eo args | grep type=gpu-process` shows the GPU process's flags. A file at `/var/run/reboot-required` means an installed update is still waiting for a reboot.

**If the new driver leaves a black screen after the reboot,** picking the old kernel under **Advanced options** in the GRUB menu may not undo it. Ubuntu's NVIDIA driver packages, which Mint uses, install a modprobe file that stops `nouveau` from loading, and that applies to every kernel. Backing out the driver means removing the NVIDIA packages (for example from a text console or recovery mode, or by switching back to the open-source driver in Mint's Driver Manager) and rebooting. This was not needed here and was not tested.

## Upstream

None. The behaviour is in a third-party service, and the root cause was a missed reboot.

## History

- 2026-12-09: PC reinstalled. NVIDIA 580 and an HWE kernel installed remotely; reboot left pending.
- 2026-12-18: The site starts blocking the PC. Before the reboot: `nouveau` loaded, `reboot-required` present since 2026-12-09, Chrome GPU process on `--use-gl=disabled`. Another machine on the same network loads the site fine. Rebooted the same day: NVIDIA driver loaded, the flag gone, the site works.

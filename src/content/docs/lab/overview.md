---
title: "The lab by role and tool"
description: "The home lab by role and tool: Proxmox, a reverse proxy and
  Cloudflare Tunnel, Authentik single sign-on, restic backups. No hostnames,
  addresses, versions or setup details."
approved: true
sidebar:
  order: 1
---

Notes on this bench come from a small home lab. This page describes it by role and by the software used. Hostnames, addresses, versions of anything reachable from the internet, and the list of what is exposed are left out on purpose; see how this is written ([`/about/how-this-is-written/`](/about/how-this-is-written/)).

## Roles

| Role | Software | What it does |
|---|---|---|
| Hypervisor | Proxmox VE | Runs most of the services, in containers and a VM |
| Reverse proxy | Nginx Proxy Manager | Receives web requests and passes each one to the right service |
| Tunnel | Cloudflare Tunnel | Carries traffic from the internet to the reverse proxy |
| Single sign-on | Authentik | For apps placed behind it, asks for a login before the reverse proxy lets a request through (forward-auth) |
| Backups | restic (laptop, to object storage) | Copies data off the machines it protects, including laptop backups to object storage |
| DNS and mail records | Cloudflare DNS | Hardening for the domains in use, including domains that send no mail |
| Home network tools | Own scripts | Watching Wi-Fi quality and finding devices on the home network |

## Shape

```
  internet
     |
  [ tunnel ]
     |
  [ reverse proxy ] ---- asks ---> [ single sign-on ]
     |
  [ apps in containers on the hypervisor ]
     |
  [ backups ] ---> off-site object storage
```

The diagram shows roles, not machines. One box can be several machines, and one machine can hold several boxes.

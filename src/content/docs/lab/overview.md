---
title: "The lab by role and tool"
description: "The home lab by role and tool: Proxmox, a reverse proxy,
  Cloudflare Tunnel, Authentik single sign-on, restic. No hostnames, addresses
  or versions."
approved: true
sidebar:
  order: 1
---

Many notes on this bench come from a small home lab; others come from Linux desktops and laptops, and the tools used on them. This page describes the home lab by role and by the software used. Hostnames, addresses, versions of anything reachable from the internet, and the list of what is exposed are left out on purpose; see [how this is written](/about/how-this-is-written/).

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

How a request travels, in words: a request from the internet arrives through the tunnel at the reverse proxy. For apps behind single sign-on, the reverse proxy first asks the single sign-on service whether to let the request through. It then passes the request to the app, which runs in a container on the hypervisor. Backups copy data from there to off-site object storage. The same flow as a diagram:

```text title="Diagram: the same flow, as text"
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

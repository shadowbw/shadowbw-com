---
title: "Locking down a domain that sends no mail: null MX, SPF -all, DMARC reject"
description: "Three DNS records for a domain that never sends or receives email:
  a null MX (MX 0 .), v=spf1 -all, and v=DMARC1; p=reject; adkim=s; aspf=s, with
  dig commands to check them and how to undo."
approved: true
bench: lab
type: recipe
date: 2026-12-15
updated: 2026-12-16
last_verified: 2026-12-16
verification: reproduced
topic: dns-mail
area: [ dns, email ]
stack: [ cloudflare-dns ]
upstream: []
authorship: ai-drafted
shadowbw_line: ""
publish_after: 2026-12-16
---

## Goal

A domain that never sends or receives email should say so in DNS. Then mail servers can refuse mail addressed to it at once, and receivers can reject mail that forges it as the sender. On 2026-12-15 the lab's domains that send no mail got the three records below; `example.com` stands in for each of them.

## What you need

- A domain with no mail at all: no mailboxes, no forwarding, and nothing that sends from it (contact forms, newsletters, invoices, password resets).
- Access to edit its DNS. The records here were added in Cloudflare DNS; any DNS host works.
- `dig` (or another DNS lookup tool) to check the result.

## Steps

1. **Remove any existing MX records**, and any existing SPF record (a TXT record starting `v=spf1`) at the domain's top level. A null MX has to be the only MX record (RFC 7505, section 3), and a name must not have more than one SPF record (RFC 7208, section 3.2).

2. **Add three records:**

   | Type | Name | Content | Priority |
   |---|---|---|---|
   | MX | `@` | `.` | 0 |
   | TXT | `@` | `v=spf1 -all` | |
   | TXT | `_dmarc` | `v=DMARC1; p=reject; adkim=s; aspf=s` | |

   In zone-file form:

   ```
   example.com.          IN  MX   0 .
   example.com.          IN  TXT  "v=spf1 -all"
   _dmarc.example.com.   IN  TXT  "v=DMARC1; p=reject; adkim=s; aspf=s"
   ```

   If the DNS host lets records carry a comment, a short one such as `lockdown <date>` makes them easy to find later. That was done here.

What each record says:

- **MX 0 .** is a null MX. RFC 7505: "To indicate that a domain does not accept email, it advertises a single MX RR ... consisting of preference number 0 and a zero-length label, written in master files as '.'". A sending server can then report the failure when the message is sent, rather than retrying for hours or days (section 4.1).
- **v=spf1 -all** authorises no hosts. `all` always matches (RFC 7208, section 5.1), and the `-` qualifier makes a match return "fail" (section 4.6.2). Section 2.1 describes this use: domains "neither used in the domain part of email addresses nor expected to originate mail" can publish SPF records that say no hosts are authorised.
- **v=DMARC1; p=reject; adkim=s; aspf=s** asks receivers to reject mail that fails DMARC (`p=reject`), with strict alignment for both DKIM (`adkim=s`) and SPF (`aspf=s`) (RFC 7489, section 6.3). With no `sp` tag, the same policy applies to subdomains.

## How to check it worked

```bash
dig +short MX example.com
dig +short TXT example.com
dig +short TXT _dmarc.example.com
```

On 2026-12-16 each of the lab's no-mail domains returned, from a public resolver:

```text
0 .
"v=spf1 -all"
"v=DMARC1; p=reject; adkim=s; aspf=s"
```

On 2026-12-15 the records were also checked against the domains' authoritative name servers, which avoids waiting for cached answers to expire. To do the same, find a server with `dig +short NS example.com` and add `@<that server>` to each query.

## How to undo

Delete the three records, and put back any MX or SPF records removed in step 1. The comment from step 2 helps find them.

## Traps

- **The SPF record covers only its own name.** An SPF record "is placed in the DNS tree at the owner name it pertains to, not in a subdomain under the owner name" (RFC 7208, section 3), so `v=spf1 -all` at `@` says nothing about `www.example.com` or any other subdomain. The DMARC record does: with no `sp` tag, `p=reject` "MUST be applied for subdomains" (RFC 7489, section 6.3).
- **Something may still send as the domain.** Check for forms, apps or services that send mail from it before adding the records: the records tell every receiver that the domain sends no mail.

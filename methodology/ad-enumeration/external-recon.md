---
layout: book
title: "External Recon"
subtitle: "Map the public footprint of the organisation before touching anything internal"
permalink: /methodology/ad-enumeration/external-recon/
---

External recon answers one question: what can an outsider learn about this organisation and its directory without logging in? The output feeds three things: the scope check, a candidate list of usernames, and a set of public login portals to test.

## What we are looking for

| Data point | Why it matters |
| --- | --- |
| IP space | The ASN, netblocks and cloud providers the organisation uses, so you know what is in scope |
| Domain information | Who administers the domain, subdomains, public services (mail, DNS, VPN, web) and visible defences (SIEM, AV, IDS/IPS) |
| Naming format | Email addresses, AD username formats and password policies, which become the username list for spraying |
| Data disclosures | Public documents (PDF, PPT, DOCX, XLSX) whose metadata shows internal usernames, shares or software |
| Breach data | Leaked usernames, passwords or hashes that may still work against exposed logins |

## Where to look

| Resource | Examples |
| --- | --- |
| ASN and IP registrars | IANA, ARIN (Americas), RIPE (Europe), BGP Toolkit |
| Domain registrars and DNS | DomainTools, PTRArchive, ICANN lookup, manual queries against public resolvers such as `8.8.8.8` |
| Social media | LinkedIn, Twitter/X, Facebook, regional networks, news articles |
| Company websites | "About Us", "Contact Us", news pages, embedded documents |
| Cloud and developer storage | GitHub, public S3 buckets and Azure blob containers, GrayHatWarfare |
| Breach data sources | Have I Been Pwned, Dehashed |

## Step 1: ASN and address space

BGP Toolkit shows which address blocks and ASN an organisation holds. Large companies usually run their own ASN. Smaller companies often sit inside a hosting provider's range, which changes how you scope the test.

## Step 2: DNS

DNS validates what you found in the IP and ASN searches and shows which hosts are reachable. Public DNS history sites such as DomainTools and ViewDNS are useful for this. Query the nameservers directly to confirm:

```bash
nslookup NS1_HOSTNAME
nslookup NS2_HOSTNAME
```

## Step 3: Public documents and search dorks

Search engine operators find files and email addresses the organisation has left online:

```text
filetype:pdf inurl:CORP.LOCAL
intext:"@CORP.LOCAL" inurl:CORP.LOCAL
```

Read the metadata of any document you find. The author field often shows the internal naming format, such as `first.last`, which you can apply to the username list later.

## Step 4: Social media and staff names

LinkedIn is the main source of staff names. A tool such as `linkedin2username` turns a company's employee list into candidate usernames in several formats. Keep the list. It is the input for the user enumeration step.

## Step 5: Cloud and code storage

Look for leaked credentials and configuration in public repositories and buckets. TruffleHog scans repositories for secrets, and GrayHatWarfare indexes public storage containers.

## Step 6: Breach data

Breach data is the fastest route to a first credential. Dehashed searches leaked records by domain and returns usernames, cleartext passwords and hashes. Test every recovered password against the exposed logins the company runs (VPN, Citrix, RDS, OWA, Microsoft 365, VMware Horizon, custom portals), because many of them authenticate against AD.

```bash
sudo python3 dehashed.py -q CORP.LOCAL -p
```

> Breach records contain real people's personal data. Use them only to test the target's own accounts, do not store or share personal fields, and remove the raw output when the engagement ends.
{: .warning }

## Defensive notes

- Keep a record of what is public: DNS, certificates, documents and repositories.
- Strip metadata from published documents before they are released.
- Scan public code repositories for secrets and rotate anything found.
- Reset any password that appears in breach data, and enforce MFA on every external login portal.

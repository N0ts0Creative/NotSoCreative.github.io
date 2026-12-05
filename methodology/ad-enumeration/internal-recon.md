---
layout: book
title: "Internal Recon"
subtitle: "From a foothold on the network: find the hosts, the domain controller, the key services and the first usernames"
permalink: /methodology/ad-enumeration/internal-recon/
---

Internal recon starts with a network position: a host on the target's internal subnet, with or without credentials. The goals are to find the domain controllers, the high-value servers (file, SQL, web, Exchange) and the services that identify AD: DNS, LDAP, Kerberos, NetBIOS and SMB.

## What we are looking for

| Data point | Why it matters |
| --- | --- |
| AD users | Targets for password spraying |
| AD-joined computers | Domain controllers, file, SQL, web, Exchange and database servers |
| Key services | Kerberos (88), LDAP (389), DNS (53), NetBIOS (137/139), SMB (445) |
| Quick wins | Any host or service that gives an easy foothold |

## Approach

Start passively, then confirm actively. Passive listening shows which hosts talk on the network. Active scans confirm the services and versions on each one.

## Passive identification

Capture traffic and watch for ARP, mDNS and LLMNR. ARP replies list live hosts on the segment, and mDNS traffic often names hosts directly.

```bash
sudo tcpdump -i INTERFACE
```

Wireshark gives the same data in a GUI. Most Windows builds include `pktmon.exe` for capturing traffic on the host.

Responder can also run in analyse mode, which listens for LLMNR, NBT-NS and mDNS queries and logs them without answering. Use this to see what hosts are asking for without poisoning anything.

```bash
sudo responder -I INTERFACE -A
```

## Host discovery with fping

`fping` sends ICMP probes in a controlled way across a range without flooding one host.

```bash
fping -asgq TARGET_SUBNET/23
```

| Flag | Meaning |
| --- | --- |
| `-a` | Show targets that are alive |
| `-s` | Print statistics at the end |
| `-g` | Generate the target list from a CIDR range |
| `-q` | Do not show per-target results |

## Port and service scanning with Nmap

Scan the live hosts found above for the services that matter to AD. Save the output in every format so nothing is lost if the tool crashes.

```bash
sudo nmap -v -A -iL hosts.txt -oA host-enum
```

Look for these in the output:

- Port 53 (DNS), 88 (Kerberos), 389 and 636 (LDAP), 445 (SMB), 3268 (Global Catalog) on a DC.
- Port 1433 (MSSQL), 80/443 (web), 25 (SMTP) and 3389 (RDP) on servers.

The domain controller is the host that answers on Kerberos, LDAP and the Global Catalog ports together. Note its name and the domain name it reports, because every later command needs both.

## Kerberos username enumeration with kerbrute

Kerbrute can check whether a username exists without a password. The KDC replies differently for valid and invalid users, and this method does not generate the failed-logon event (4625) that password attempts do, so it is quieter.

```bash
kerbrute userenum -d CORP.LOCAL --dc DC_IP USERNAMES.txt -o valid_ad_users
```

Build `USERNAMES.txt` from the external naming format, from common name lists, or from a list such as the statistically-likely-usernames project. See [User enumeration](/methodology/ad-enumeration/user-enumeration/) for more sources.

## What to do with the results

- Record the DC, its domain name and every host with a role.
- Save every valid username to `valid_ad_users`.
- Look for a credential. Without one, the next steps are spraying, poisoning or breach data.

After you get SYSTEM on a domain-joined host, the same internal data becomes available from the inside: built-in tools and offensive tools such as BloodHound and PowerView, Kerberoasting and AS-REP roasting in the same domain, poisoning-based capture with Inveigh, token impersonation and ACL attacks.

## Defensive notes

- Restrict which hosts can send LLMNR and NBT-NS, and disable both protocols (see [LLMNR and NBT-NS poisoning](/methodology/ad-enumeration/llmnr-nbt-ns-poisoning/)).
- Monitor for unusual ARP and ICMP sweeps from a single host.
- Restrict anonymous and null-session access to RPC, LDAP and SMB.

---
layout: book
title: "MITRE ATT&CK map"
subtitle: "Which technique each methodology phase demonstrates, for labelling findings in a report"
permalink: /methodology/reference/mitre-attack-map/
---

Use these IDs to label what you did in a report. Each row points to the methodology section that covers the technique. Check IDs against [attack.mitre.org](https://attack.mitre.org) before publishing, because sub-techniques get renamed and split over time.

## Reconnaissance and discovery

| Technique | ID | Methodology section |
| --- | --- | --- |
| Active Scanning | T1595 | [Network scanning](/methodology/network-scanning/) |
| Search Open Websites / Domains | T1593 | [Recon](/methodology/recon/) |
| Network Service Discovery | T1046 | [Service enumeration](/methodology/service-enumeration/) |
| Remote System Discovery | T1018 | [Network scanning](/methodology/network-scanning/) |
| Domain Trust Discovery | T1482 | [Domain trusts](/methodology/active-directory/domain-trusts/) |
| Domain Groups Discovery | T1069.002 | [Credentialed enumeration](/methodology/active-directory/credentialed-enumeration/) |

## Initial access and credential access

| Technique | ID | Methodology section |
| --- | --- | --- |
| Exploit Public-Facing Application | T1190 | [Web app](/methodology/web-app/) |
| Password Spraying | T1110.003 | [Password spraying](/methodology/active-directory/password-spraying/) |
| Password Cracking | T1110.002 | [Passwords](/methodology/passwords/) |
| LLMNR/NBT-NS Poisoning and SMB Relay | T1557.001 | [LLMNR and NBT-NS poisoning](/methodology/active-directory/llmnr-nbt-ns-poisoning/) |
| Credentials in Files | T1552.001 | [Linux credential hunting](/methodology/passwords/linux-credential-hunting/) |
| LSASS Memory | T1003.001 | [LSASS attacks](/methodology/passwords/lsass-attacks/) |
| NTDS | T1003.003 | [NTDS.dit](/methodology/passwords/ntds-dit/) |
| DCSync | T1003.006 | [DCSync](/methodology/active-directory/dcsync/) |
| Kerberoasting | T1558.003 | [Kerberoasting](/methodology/active-directory/kerberoasting/) |
| Steal or Forge Authentication Certificates | T1649 | [Active Directory](/methodology/active-directory/) |

## Privilege escalation

| Technique | ID | Methodology section |
| --- | --- | --- |
| Exploitation for Privilege Escalation | T1068 | [Linux privesc](/methodology/privesc-linux/), [Windows privesc](/methodology/privesc-windows/) |
| Sudo and Sudo Caching | T1548.003 | [Sudo rights abuse](/methodology/privesc-linux/sudo-rights-abuse/) |
| Bypass User Account Control | T1548.002 | [UAC bypass](/methodology/privesc-windows/uac-bypass/) |
| Token Impersonation / Theft | T1134.001 | [SeImpersonate and potatoes](/methodology/privesc-windows/seimpersonate-potato/) |
| SID-History Injection | T1134.005 | [Active Directory](/methodology/active-directory/) |
| Windows Service | T1543.003 | [Vulnerable services](/methodology/privesc-windows/vulnerable-services/) |

## Lateral movement and command and control

| Technique | ID | Methodology section |
| --- | --- | --- |
| Pass the Hash | T1550.002 | [Pass the hash](/methodology/lateral-movement/pass-the-hash/) |
| Pass the Ticket | T1550.003 | [Pass the ticket (Windows)](/methodology/lateral-movement/pass-the-ticket-windows/) |
| Windows Admin Shares | T1021.002 | [SMB attacks](/methodology/services-attacks/smb-attacks/) |
| Remote Desktop Protocol | T1021.001 | [RDP attacks](/methodology/services-attacks/rdp-attacks/) |
| Protocol Tunneling | T1572 | [Pivoting overview](/methodology/pivoting/pivoting-overview/) |
| Proxy | T1090 | [Chisel](/methodology/pivoting/chisel/) |

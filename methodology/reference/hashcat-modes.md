---
layout: book
title: "Hashcat modes"
subtitle: "The -m values I use most, what each hash looks like, and where it comes from"
permalink: /methodology/reference/hashcat-modes/
---

Pass the mode with `-m`. Identify the hash first: a wrong mode either fails silently or cracks nothing, so check the format against the table before you start a long run.

## Windows and Active Directory

| Mode | Hash type | Where you meet it | Notes |
| --- | --- | --- | --- |
| 1000 | NTLM | SAM, NTDS.dit, LSASS output, `secretsdump` | Unsalted. The fastest mode to crack and the most common in AD |
| 3000 | LM | Legacy SAM dumps | Case-folded and split into two halves |
| 5500 | NetNTLMv1 | Captured challenge/response | Downgraded auth or old clients |
| 5600 | NetNTLMv2 | Responder captures from LLMNR and NBT-NS | Often crackable, cannot be passed |
| 2100 | DCC2 (MS Cache 2) | Cached domain logons | Slow, salted with the username |
| 13100 | Kerberos 5 TGS-REP (etype 23, RC4) | Kerberoasting, RC4 service tickets | Covered in [Kerberoasting](/methodology/active-directory/kerberoasting/) |
| 18200 | Kerberos 5 AS-REP (etype 23) | AS-REP roasting, accounts without pre-auth | Needs the user to have pre-auth disabled |
| 19600 | Kerberos 5 TGS-REP (etype 17, AES128) | AES service tickets | Much slower than RC4 |
| 19700 | Kerberos 5 TGS-REP (etype 18, AES256) | AES service tickets | Slowest of the three AES-based Kerberos modes |

## Linux and general

| Mode | Hash type | Where you meet it | Notes |
| --- | --- | --- | --- |
| 0 | MD5 | Legacy web apps | Unsalted |
| 100 | SHA-1 | Legacy web apps | Unsalted |
| 500 | md5crypt (`$1$`) | Older `/etc/shadow` entries | |
| 1800 | sha512crypt (`$6$`) | Modern `/etc/shadow` entries | Slow by design |
| 3200 | bcrypt (`$2*$`) | Web app password stores | Slow by design |
| 7500 | Kerberos 5 AS-REQ pre-auth (etype 23) | Pre-auth captures | |
| 13400 | KeePass 1/2 | KeePass database | Pair with `keepass2john` |
| 16500 | JWT | Signed tokens | Crack the HMAC secret |
| 22000 | WPA-PBKDF2-PMKID+EAPOL | Wireless captures | |

## Workflow notes

1. Confirm the format with `hashcat --example-hashes` or the `*2john` output before you commit to a mode.
2. Run a short wordlist plus rules first, then a longer run. Hashcat's `--show` returns anything already cracked.
3. Check the account is still valid against the target before you report a cracked password.

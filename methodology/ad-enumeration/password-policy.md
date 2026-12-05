---
layout: book
title: "Retrieving the Password Policy"
subtitle: "Find the lockout threshold and complexity rules before any password attempt"
permalink: /methodology/ad-enumeration/password-policy/
---

Read the password policy before you spray. The lockout threshold decides how many attempts you can make per account, and the lockout window decides how long you must wait. Get this wrong and you lock out hundreds of accounts, which an administrator then has to unlock by hand.

## Why the policy matters

| Setting | What it controls for an attacker |
| --- | --- |
| Lockout threshold | Failed attempts allowed before the account locks |
| Lockout duration | How long a locked account stays locked |
| Lockout observation window | The period over which failed attempts are counted |
| Minimum length | The shortest password you should try |
| Complexity | Which character classes a valid password needs |
| Password history | Whether you can reuse a password the user had before |

## Credentialed: NetExec

```bash
crackmapexec smb DC_IP -u USER_A -p PASS --pass-pol
```

The same command works with `nxc` (NetExec).

## Null session: rpcclient

A null session can read the domain's basic details. `querydominfo` shows the user and group counts and the role of the server:

```text
rpcclient $> querydominfo
Domain:     CORP
Total Users:    3650
Server Role:    ROLE_DOMAIN_PDC
```

Password policy is then fetched with `getdompwinfo` in the same session.

Protocol ports for the other tools used in this step:

| Tool | Ports |
| --- | --- |
| nmblookup, nbtstat | 137/UDP |
| net | 139/TCP, 135/TCP, and 49152-65535 |
| rpcclient | 135/TCP |
| smbclient | 445/TCP |

enum4linux can pull the password policy too:

```bash
enum4linux -P DC_IP
```

## Null session from Windows

Create a null session to the IPC$ share from Windows:

```text
net use \\DC01\ipc$ "" /u:""
```

The results tell you which accounts are usable:

| Error | Meaning |
| --- | --- |
| `System error 1331` | The account is disabled |
| `System error 1326` | The username or password is wrong |
| `System error 1909` | The account is locked out |

## LDAP anonymous bind

With an anonymous LDAP bind you can read the same policy attributes. `pwdHistoryLength` is the anchor for the search below:

```bash
ldapsearch -H DC_IP -x -b "DC=CORP,DC=LOCAL" -s sub "*" | grep -m 1 -B 10 pwdHistoryLength
```

Typical output:

```text
lockoutDuration: -18000000000
lockoutThreshold: 5
minPwdLength: 8
pwdProperties: 1
pwdHistoryLength: 24
```

The duration values are in 100-nanosecond intervals and negative. `-18000000000` is 30 minutes. Divide by `-600000000` to convert to minutes.

## From Windows

`net accounts` reads the local and domain policy:

```text
net accounts
```

Example output:

```text
Minimum password length:                              8
Length of password history maintained:                24
Lockout threshold:                                    5
Lockout duration (minutes):                           30
Lockout observation window (minutes):                 30
```

PowerView gives the same data plus the complexity setting:

```powershell
Import-Module .\PowerView.ps1
Get-DomainPolicy
```

The `PasswordComplexity=1` line means complexity is on.

## Reading the numbers

- **Minimum length 8** is common. Many organisations now require 10 to 14, which removes some options but does not stop spraying.
- **A lockout threshold of 5** is common. Lower values (3) and no threshold at all are both seen.
- **A 30-minute lockout duration** means a locked account returns on its own after that. Some organisations require an admin to unlock manually, which makes accidental lockouts very expensive.
- **Complexity on** means a password must include three of four character classes. `Password1` and `Welcome1` still satisfy it, so complexity alone is weak.

## Default domain policy

These are the defaults a new domain starts with. An organisation that changed nothing has these values.

| Policy | Default value |
| --- | --- |
| Enforce password history | 24 passwords |
| Maximum password age | 42 days |
| Minimum password age | 1 day |
| Minimum password length | 7 characters |
| Complexity requirements | Enabled |
| Store passwords using reversible encryption | Disabled |
| Account lockout duration | Not set |
| Account lockout threshold | 0 (never lock out) |
| Reset account lockout counter after | Not set |

## Defensive notes

- Set a lockout threshold between 3 and 10, with a lockout window that matches the threshold.
- Require 14 or more characters, and block common and seasonal passwords with a password filter.
- Remove anonymous LDAP and null session access.

---
layout: book
title: "Password Spraying"
subtitle: "Try one password across many accounts, staying under the lockout threshold"
permalink: /methodology/ad-enumeration/password-spraying/
---

Password spraying tries one common password against every account in a list, then waits before the next password. It works because most people choose a predictable password, and most accounts are never locked. Spraying one password across hundreds of accounts is much less likely to trigger lockout than many guesses against one account.

Do not spray before you have the [user list](/methodology/ad-enumeration/user-enumeration/) and the [password policy](/methodology/ad-enumeration/password-policy/). Check `badPwdCount` for each account, drop any account near the threshold, and wait out the observation window between rounds.

## Using rpcclient

rpcclient does not return a clear success or failure for a login attempt. A successful login returns an `Authority Name` line, so grep for it:

```bash
for u in $(cat valid_users.txt); do rpcclient -U "$u%Welcome1" -c "getusername;quit" DC_IP | grep Authority; done
```

Example output:

```text
Account Name: USER_E, Authority Name: CORP
Account Name: USER_F, Authority Name: CORP
```

## Using kerbrute

Kerbrute is fast and produces clear output. It uses Kerberos pre-authentication, so a wrong password produces a Kerberos error, not an SMB logon failure. A valid login prints `VALID LOGIN`:

```bash
kerbrute passwordspray -d CORP.LOCAL --dc DC_IP valid_users.txt Welcome1
```

Example result:

```text
[+] VALID LOGIN:  USER_F@CORP.LOCAL:Welcome1
Done! Tested 57 logins (1 successes) in 0.172 seconds
```

## Using NetExec

Check one password against the whole list, and filter for successes with `+`:

```bash
sudo nxc smb DC_IP -u valid_users.txt -p Password123 | grep +
```

Each line marked `[+]` is a valid login. A marker of `(Pwn3d!)` means the account is local admin on that host.

## Local administrator password reuse

Sometimes you get the local administrator password, or only its NTLM hash, from a SAM dump. Local admin accounts are often set up with the same password on many machines.

- Try the same password on another desktop, then on servers. Common targets are SQL and Exchange servers, because privileged users log on to them often.
- If you have only the hash, spray the NT hash across the whole subnet to find hosts with the same local admin account:

```bash
sudo nxc smb --local-auth TARGET_SUBNET/23 -u administrator -H NTLM_HASH | grep +
```

The `--local-auth` flag makes each machine log in only once, which removes the risk of locking the domain account.

LAPS is the standard control for this: it gives each machine a unique local admin password.

## Spraying from Windows

DomainPasswordSpray is an effective PowerShell tool. When you are authenticated to the domain it builds a user list from AD, reads the password policy, and skips accounts within one attempt of lockout:

```powershell
Import-Module .\DomainPasswordSpray.ps1
Invoke-DomainPasswordSpray -Password Welcome1 -OutFile spray_success -ErrorAction SilentlyContinue
```

## Operating safely

- Spray one password per round. Wait for the observation window to reset before the next one.
- Spray the most likely passwords first: season and year combinations, the company name, and `Welcome1`-style defaults.
- Stop as soon as you have a valid credential that gives the access you need.
- Log every attempt with a time, a username list and a result.

## Mitigations

| Control | Why it helps |
| --- | --- |
| Multi-factor authentication on all external portals | A correct password alone does not log in. Note that some MFA methods still reveal whether a password is valid, so do not reuse those credentials without thought |
| Restricting access | Only users who need an application should be able to log in to it |
| Reducing the impact of compromise | Give privileged users separate admin accounts, and segment the network so one compromised subnet stops there |
| Password hygiene | Passphrases, a password filter that blocks dictionary words, month and season names, and variations of the company name |

## Detection

- Many `4625` events (an account failed to log on) in a short time suggest an SMB spray.
- An attacker who wants to avoid SMB may spray over LDAP. Then the signal is `4771` (Kerberos pre-authentication failed), which fires for each failed attempt.
- Alert on one source IP failing against many accounts, and on failures spread across many accounts with the same password.

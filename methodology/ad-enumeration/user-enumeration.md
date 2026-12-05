---
layout: book
title: "Building a Target User List"
subtitle: "Valid usernames from SMB null sessions, LDAP anonymous binds, RPC, Kerberos and credentialed queries"
permalink: /methodology/ad-enumeration/user-enumeration/
---

Password spraying needs a list of real usernames. A wrong guess costs nothing, but a wrong username wastes attempts and can still trip the lockout. There are several ways to build the list, from unauthenticated sources to fully credentialed queries.

## Sources

- SMB null session: a complete user list from the DC, if the server allows anonymous access.
- LDAP anonymous bind: query LDAP without credentials, if the directory allows it.
- Kerberos username enumeration with kerbrute: works without credentials and does not generate failed-logon events.
- Statistically likely username lists, or a list built from LinkedIn and naming conventions.
- Credentialed queries, once you have any valid account: NetExec, windapsearch and BloodHound return the full list with `badPwdCount`.

If you have no valid domain account, SMB null sessions and LDAP anonymous binds are the only unauthenticated options. Many current domains disable both.

## SMB null session

A null session connects to the IPC$ share without a username or password. The server may return the user list.

```bash
enum4linux -U DC_IP | grep "user:" | cut -f2 -d"[" | cut -f1 -d"]"
```

Using rpcclient:

```bash
rpcclient -U "" -N DC_IP
```

```text
rpcclient $> enumdomusers
user:[administrator] rid:[0x1f4]
user:[guest] rid:[0x1f5]
user:[krbtgt] rid:[0x1f6]
```

The `rid` value is the relative identifier. RIDs from 1000 upward are normal user accounts created after the domain, and the built-in accounts sit at the low end (500 Administrator, 501 Guest, 502 krbtgt).

## Credentialed user list with badPwdCount

NetExec shows `badPwdCount` (failed attempts) and `badPwdTime` (last failed attempt) for each account. Remove any account close to the lockout threshold before spraying. This is the most important check in the whole process.

```bash
sudo nxc smb DC_IP -u USER_A -p PASS --users
```

## LDAP anonymous bind

Anonymous LDAP queries can list users, groups and computers if the DC allows them. `ldapsearch` needs a filter:

```bash
ldapsearch -h DC_IP -x -b "DC=CORP,DC=LOCAL" -s sub "(&(objectclass=user))" | grep sAMAccountName: | cut -f2 -d" "
```

windapsearch can do the same with a single flag:

```bash
./windapsearch.py --dc-ip DC_IP -u "" -U
```

Computer accounts end in `$`. Remove them from the user list, because computer accounts cannot be sprayed the same way.

## Kerberos username enumeration with kerbrute

Kerbrute sends Kerberos AS-REQs without pre-authentication data. If the KDC asks for pre-authentication, the username exists. If it returns an error, the username does not exist. No password is used, so there is no failed-logon event (4625). Pre-authentication failures can still generate Kerberos events, so the method is quieter, not invisible.

```bash
kerbrute userenum -d CORP.LOCAL --dc DC_IP /path/to/usernames.txt
```

Candidate lists:

- Statistically likely usernames (the `statistically-likely-usernames` project on GitHub).
- Names from the external recon step, in the company's naming format (`first.last`, `flast`, `firstl`).
- Names collected from LinkedIn with `linkedin2username`.

## Checking each list before spraying

1. Remove computer accounts (names ending in `$`).
2. Remove accounts close to the lockout threshold.
3. Remove obvious service accounts unless you have a reason to test them.
4. Save the final list as `valid_users.txt`, with one username per line.

## Defensive notes

- Disable null sessions for SMB and RPC. Set `RestrictAnonymous` appropriately.
- Disable anonymous LDAP binds.
- Monitor Kerberos pre-authentication failures (event 4771) for bursts of different usernames.
- Use consistent naming, but do not publish the naming format in public documents.

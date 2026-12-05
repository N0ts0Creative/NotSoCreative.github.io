---
layout: book
title: "ACL Enumeration"
subtitle: "Find which accounts and groups can change which objects, then follow the chain"
permalink: /methodology/ad-enumeration/acl-enumeration/
---

Not every user or computer in AD can reach every object. Access is controlled by Access Control Lists (ACLs). An ACL that grants the wrong right to the wrong principal is one of the most common ways to escalate in a domain, and it is often invisible to the people who own the domain.

## ACL basics

An ACL is a list of Access Control Entries (ACEs). Every AD object has an ACL, and each object can hold many ACEs, because many security principals can act on it.

There are two kinds:

- **DACL (discretionary ACL).** Says which principals are allowed or denied access. If an object has no DACL, everyone gets full access. If it has a DACL with no entries, nobody gets access.
- **SACL (system ACL).** Controls auditing. It records who tried to access an object and whether it worked.

| ACE type | Used in | Meaning |
| --- | --- | --- |
| Access denied | DACL | Explicitly denies a principal access |
| Access allowed | DACL | Explicitly grants a principal access |
| System audit | SACL | Writes an audit log when a principal accesses the object |

Each ACE has four parts:

1. The SID of the user or group.
2. The ACE type flag.
3. Inheritance flags, which say whether child objects inherit the ACE.
4. An access mask, a 32-bit value that defines the rights granted.

## Rights that matter for attacks

| Right | Abuse |
| --- | --- |
| `ForceChangePassword` | Reset a user's password without knowing it (`Set-DomainUserPassword`) |
| `AddMember` | Add a principal to a group (`Add-DomainGroupMember`) |
| `GenericAll` | Full control. Change password, change group membership, set an SPN, or read LAPS on a computer |
| `GenericWrite` | Write non-protected attributes. Set an SPN for Kerberoasting, add group members, or set `msDS-AllowedToActOnBehalfOfOtherIdentity` on a computer for RBCD (`Set-DomainObject`) |
| `WriteOwner` | Take ownership of an object, then grant yourself more rights (`Set-DomainObjectOwner`) |
| `WriteDACL` | Edit the ACL and grant yourself any right (`Add-DomainObjectACL`) |
| `AllExtendedRights` | Includes password reset and group membership rights (`Set-DomainUserPassword`, `Add-DomainGroupMember`) |
| `AddSelf` | Add yourself to a security group |
| `DS-Replication-Get-Changes` and `DS-Replication-Get-Changes-All` | Replicate secrets from the domain. Together they allow DCSync |

## Attacks in the wild

| Attack | How it happens |
| --- | --- |
| Forgotten password permissions | Help desk and IT staff often have rights to reset passwords. Taking over one of those accounts can reset the password of a more privileged account |
| Group membership management | Help desk staff who can add members to groups can sometimes add their own account to a privileged built-in group |
| Excessive user rights | Software installs (Exchange is a common one) and legacy configuration leave objects with rights nobody meant to give |

These attacks are used to move laterally, escalate, and keep access.

## Enumerating ACLs with PowerView

The scenario below starts from the account `USER_B`, which was recovered earlier by poisoning. Replace `USER_B` with your own starting account.

Get the SID of the account you control:

```powershell
Import-Module .\PowerView.ps1
$sid = Convert-NameToSid USER_B
```

List every ACE on every object that names that SID:

```powershell
Get-DomainObjectACL -Identity * | ? {$_.SecurityIdentifier -eq $sid}
```

Without `-ResolveGUIDs` the output shows GUIDs, which are not readable. The `ObjectAceType` field holds a GUID for the right. To translate it, look up the GUID in the Extended-Rights container. For example, `00299570-246d-11d0-a768-00aa006e0529` is `User-Force-Change-Password`:

```powershell
$guid = "00299570-246d-11d0-a768-00aa006e0529"
Get-ADObject -SearchBase "CN=Extended-Rights,$((Get-ADRootDSE).ConfigurationNamingContext)" -Filter {ObjectClass -like 'ControlAccessRight'} -Properties * | Select Name,DisplayName,DistinguishedName,rightsGuid | ?{$_.rightsGuid -eq $guid} | fl
```

The simpler route is to add `-ResolveGUIDs`:

```powershell
Get-DomainObjectACL -ResolveGUIDs -Identity * | ? {$_.SecurityIdentifier -eq $sid}
```

## Walking the chain with a loop

Build a list of every domain user, then check the ACL on each one for the account you control:

```powershell
Get-ADUser -Filter * | Select-Object -ExpandProperty SamAccountName > ad_users.txt
```

```powershell
foreach($line in [System.IO.File]::ReadLines("C:\Users\LOW_USER\Desktop\ad_users.txt")) {get-acl "AD:\$(Get-ADUser $line)" | Select-Object Path -ExpandProperty Access | Where-Object {$_.IdentityReference -match 'CORP\\USER_B'}}
```

This reads each line, fetches the object's ACL with `Get-Acl`, and keeps only the entries that name `USER_B`. In the lab, this found that `USER_B` could force a password change on `USER_C`.

## Continuing from the new account

Repeat the search for each account you take over. In the lab, `USER_C` had `GenericWrite` over the `Help Desk Level 1` group:

```powershell
$sid2 = Convert-NameToSid USER_C
Get-DomainObjectACL -ResolveGUIDs -Identity * | ? {$_.SecurityIdentifier -eq $sid2} -Verbose
```

Check the group's own memberships. `Help Desk Level 1` was nested inside `Information Technology`, so every right granted to Information Technology applied to its members too:

```powershell
Get-DomainGroup -Identity "Help Desk Level 1" | select memberof
```

Then check the rights of the nested group:

```powershell
$itgroupsid = Convert-NameToSid "Information Technology"
Get-DomainObjectACL -ResolveGUIDs -Identity * | ? {$_.SecurityIdentifier -eq $itgroupsid} -Verbose
```

In the lab, Information Technology had `GenericAll` over `USER_D`. Check `USER_D`'s rights next:

```powershell
$user_d_sid = Convert-NameToSid USER_D
Get-DomainObjectACL -ResolveGUIDs -Identity * | ? {$_.SecurityIdentifier -eq $user_d_sid} -Verbose
```

`USER_D` had the two replication rights on the domain object, so it could perform a DCSync. The full chain is on the [ACL abuse](/methodology/ad-enumeration/acl-abuse/) page.

## ACL enumeration in BloodHound

BloodHound shows the same chain as a graph, and is faster on large domains:

- Open the starting account, then **Outbound Object Control**. ForceChangePassword and GenericWrite edges appear here.
- Follow the edge to the next object and repeat.
- Look for nested groups. A group that inherits rights from a parent group can hide a path.
- Check a group's outbound edges to see what it controls.

## Defensive notes

- Audit ACLs regularly, with BloodHound or a similar tool, and remove rights that are not needed.
- Monitor changes to privileged groups. An attack chain often passes through a group change.
- Enable advanced security auditing. Event 5136 (a directory service object was modified) records ACL edits on the domain object and on other sensitive objects.
- Keep the Help Desk out of groups that control other privileged groups.

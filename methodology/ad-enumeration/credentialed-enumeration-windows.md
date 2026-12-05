---
layout: book
title: "Credentialed Enumeration from Windows"
subtitle: "The AD PowerShell module, PowerView, SharpView, Snaffler and SharpHound from a domain-joined Windows host"
permalink: /methodology/ad-enumeration/credentialed-enumeration-windows/
---

From a domain-joined Windows host the built-in tools and PowerShell modules give the same view as the Linux tools, with fewer obvious artefacts. Windows enumeration is also the only way to see things such as the default local group memberships on each machine, which Linux tools only partly expose.

## Active Directory PowerShell module

The AD module is included with the RSAT tools and is often already present on servers. Using it from the host is quieter than loading a third-party script, because it is a standard administrative component.

```powershell
Get-Module -ListAvailable
Import-Module ActiveDirectory
```

`Get-Module` lists available modules and their versions. Run `Import-Module` if the module is not loaded.

### Domain information

Returns the domain SID, functional level, child domains and more:

```powershell
Get-ADDomain
```

### Accounts with SPNs (Kerberoasting candidates)

Accounts with a Service Principal Name are Kerberoastable. This filter lists them:

```powershell
Get-ADUser -Filter {ServicePrincipalName -ne "$null"} -Properties ServicePrincipalName
```

### Trust relationships

Shows trusts within the forest and with other forests, the trust type, the direction and the partner domain. This is the first input for child-to-parent and cross-forest attacks.

```powershell
Get-ADTrust -Filter *
```

### Groups and membership

List every group, then get details for one of them:

```powershell
Get-ADGroup -Filter * | select name
Get-ADGroup -Identity "Backup Operators"
```

List the members of a group. Membership in a built-in group such as Backup Operators can be enough to take over the domain, so check every privileged group you find:

```powershell
Get-ADGroupMember -Identity "Backup Operators"
```

Using the AD module from the host is often stealthier than dropping or loading a tool, because the commands look like normal administration.

## PowerView

PowerView gives situational awareness across the domain: where users are logged on, users, computers, groups, ACLs, trusts, file shares, passwords in shares, and Kerberoasting. Load it once per session:

```powershell
Import-Module .\PowerView.ps1
```

### Common PowerView functions

| Function | What it returns |
| --- | --- |
| `Export-PowerViewCSV` | Appends results to a CSV file |
| `ConvertTo-SID` | Converts a user or group name to its SID |
| `Get-DomainSPNTicket` | Requests the Kerberos ticket for an SPN account |
| `Get-Domain` | The AD object for the current or a specified domain |
| `Get-DomainController` | The domain controllers for a domain |
| `Get-DomainUser` | All users, or specific user objects |
| `Get-DomainComputer` | All computers, or specific computer objects |
| `Get-DomainGroup` | All groups, or specific group objects |
| `Get-DomainOU` | All or specific OU objects |
| `Find-InterestingDomainAcl` | ACLs on domain objects that grant modify rights to non-built-in principals |
| `Get-DomainGroupMember` | Members of a group |
| `Get-DomainFileServer` | Servers that are likely file servers |
| `Get-DomainDFSShare` | Distributed file system shares |
| `Get-DomainGPO` | All GPOs, or specific GPO objects |
| `Get-DomainPolicy` | The default domain policy or the DC policy |
| `Get-NetLocalGroup` | Local groups on the local or a remote machine |
| `Get-NetLocalGroupMember` | Members of a specific local group |
| `Get-NetShare` | Open shares on a machine |
| `Get-NetSession` | Session information for a machine |
| `Test-AdminAccess` | Whether you have local admin on the local or a remote machine |
| `Find-DomainUserLocation` | Machines where specific users are logged on |
| `Find-DomainShare` | Reachable shares on domain machines |
| `Find-InterestingDomainShareFile` | Files matching criteria on readable shares |
| `Find-LocalAdminAccess` | Machines where the current user is local admin |
| `Get-DomainTrust` | Trusts for the current or a specified domain |
| `Get-ForestTrust` | Forest trusts |
| `Get-DomainForeignUser` | Users who are members of groups outside their own domain |
| `Get-DomainForeignGroupMember` | Groups with members from outside the group's domain |
| `Get-DomainTrustMapping` | Every trust for the current domain and any others it sees |

### Domain user details

Pull the attributes that matter for an account: description, groups, creation date, password age, expiry, and the SPN and UAC flags:

```powershell
Get-DomainUser -Identity USER_X -Domain CORP.LOCAL | Select-Object -Property name,samaccountname,description,memberof,whencreated,pwdlastset,lastlogontimestamp,accountexpires,admincount,userprincipalname,serviceprincipalname,useraccountcontrol
```

### Recursive group membership

Nested groups hide privileged members. `-Recurse` follows every nested group:

```powershell
Get-DomainGroupMember -Identity "Domain Admins" -Recurse
```

In one lab this showed a group nested inside Domain Admins, which meant its members inherited Domain Admin rights. Always check nested groups, not only direct members.

### Trust mapping

```powershell
Get-DomainTrustMapping
```

### Local admin access

Check whether your current user has local admin on a host. The result is `True` or `False`:

```powershell
Test-AdminAccess -ComputerName MS01
```

### Accounts with SPNs

```powershell
Get-DomainUser -SPN -Properties samaccountname,ServicePrincipalName
```

## SharpView

SharpView is a .NET port of PowerView. Many of the same functions work with the same parameters, and it runs without PowerShell, which helps where PowerShell is monitored or restricted.

```powershell
.\SharpView.exe Get-DomainUser -Identity USER_X
```

## Shares

Domain shares need domain authentication. PowerView can find shares and then search them, or you can search by hand for common names such as `pass`, `cred`, `config` and `backup`.

## Snaffler

Snaffler finds credentials and sensitive data. It lists the domain's hosts, then enumerates their shares and readable directories, and flags likely secrets: passwords, SSH keys and configuration files.

```powershell
.\Snaffler.exe -s -d CORP.LOCAL -o snaffler.log -v data
```

| Flag | Meaning |
| --- | --- |
| `-s` | Print to the console |
| `-d` | The domain to search |
| `-o` | Write the results to a log file |
| `-v` | Verbosity level (`data` shows only the data findings) |

## SharpHound and BloodHound

SharpHound is the Windows collector for BloodHound. Run it as a domain user from a host inside the network. `-c All` collects every data type.

```powershell
.\SharpHound.exe -c All --zipfilename CORP
```

Useful queries once the data is loaded:

- **Find Computers with Unsupported Operating Systems.** Shows legacy hosts that run old, unpatched software.
- **Find Computers Where Domain Users are Local Admin.** Shows hosts where every user has admin rights.
- **Map Domain Trusts.** Shows the trust graph.

In practice you usually find several groups in IT with local admin over whole server fleets, or the Domain Users group with local admin on one or more hosts. Both are high-impact findings.

## Defensive notes

- Limit the AD module and PowerView to administrators. Log script block execution so tool use leaves a trace.
- Review local admin membership regularly. Remove Domain Users and broad IT groups from local admin on servers.
- Deploy a LAPS-style solution so local admin passwords are unique per host.
- Find and remove plaintext secrets from shares and scripts before someone else does.

---
layout: book
title: "Privileged Access and Lateral Movement"
subtitle: "Move between hosts with RDP, WinRM and MSSQL rights, and handle the Kerberos double hop"
permalink: /methodology/ad-enumeration/privileged-access/
---

Local admin is not the only way to move in a domain. If you do not have local admin anywhere yet, check how your accounts can reach other hosts. The three common routes are Remote Desktop, WinRM and SQL Server. BloodHound shows each one as an edge: `CanRDP`, `CanPSRemote` and `SQLAdmin`.

## Remote Desktop

Check who can RDP to a host by listing the members of its local **Remote Desktop Users** group:

```powershell
Get-NetLocalGroupMember -ComputerName MS01 -GroupName "Remote Desktop Users"
```

If the group contains `CORP\Domain Users`, every domain user can RDP to that host. That is a finding.

## WinRM

Check the **Remote Management Users** group for the same reason:

```powershell
Get-NetLocalGroupMember -ComputerName MS01 -GroupName "Remote Management Users"
```

Find accounts with WinRM rights, through BloodHound, with this Cypher query:

```cypher
MATCH p1=shortestPath((u1:User)-[r1:MemberOf*1..]->(g1:Group)) MATCH p2=(u1)-[:CanPSRemote*1..]->(c:Computer) RETURN p2
```

### Connecting from Windows

Build a credential object and start a remote session:

```powershell
$password = ConvertTo-SecureString "PASSWORD" -AsPlainText -Force
$cred = new-object System.Management.Automation.PSCredential ("CORP\USER_A", $password)
Enter-PSSession -ComputerName MS01 -Credential $cred
```

Run commands on the remote host. Leave with `Exit-PSSession`:

```text
[MS01]: PS C:\Users\USER_A\Documents> hostname
MS01
[MS01]: PS C:\Users\USER_A\Documents> Exit-PSSession
```

### Connecting from Linux with Evil-WinRM

```bash
evil-winrm -i TARGET_IP -u USER_A -p PASSWORD
```

## SQL Server admin

An account with the `sysadmin` role on a SQL Server instance can run queries on that instance, and often run operating system commands too. Service and user accounts with this role are common. You can find the credentials through Kerberoasting, LLMNR/NBT-NS poisoning or Snaffler.

BloodHound query for SQL admin rights:

```cypher
MATCH p1=shortestPath((u1:User)-[r1:MemberOf*1..]->(g1:Group)) MATCH p2=(u1)-[:SQLAdmin*1..]->(c:Computer) RETURN p2
```

### Enumerating SQL instances with PowerUpSQL

PowerUpSQL finds SQL instances registered in AD through their SPNs:

```powershell
cd .\PowerUpSQL\
Import-Module .\PowerUpSQL.ps1
Get-SQLInstanceDomain
```

The output shows each instance, the service account it runs as, and its SPN. This is the list of MSSQLSvc SPNs in the domain.

Query the server with the credentials you have:

```powershell
Get-SQLQuery -Verbose -Instance "SQL_IP,1433" -username "CORP\USER_E" -password "PASSWORD" -query 'Select @@version'
```

### Connecting with mssqlclient.py

```bash
mssqlclient.py CORP/USER_E@SQL_IP -windows-auth
```

Once connected, the `enable_xp_cmdshell` procedure turns on command execution through the database, if the account has the rights to do it. Enabling it changes the server's configuration, so record it and disable it afterwards with `sp_configure`.

## The Kerberos double hop

The double hop problem stops you from using a credential on a second remote machine after you have already used it on the first. It happens most often with WinRM and PowerShell, because the default authentication only gives a ticket for the specific service you connected to.

Kerberos tickets are not passwords. They are signed data from the KDC that says what an account may access. When you connect with Kerberos over WinRM, your TGT is not forwarded to the remote host. The remote host can use your service ticket for itself, but it has no way to request a ticket for the DC on your behalf.

### Example setup

- An attack host that is not domain-joined.
- Credentials for a domain user who is in Remote Management Users on `DEV01`.
- The goal: query the domain (`DC01`) from inside the `DEV01` session.

Connecting to `DEV01` with Evil-WinRM uses network logon. Your password is not stored in memory on `DEV01`, so there is nothing to present to `DC01`. Running PowerView there fails:

```text
get-domainuser -spn
Exception calling "FindAll" with "0" argument(s): "An operations error occurred."
```

`klist` shows only a cached ticket for the current server. There is no TGT for the DC:

```text
klist
Cached Tickets: (1)
#0> Client: backup_adm @ CORP.LOCAL
    Server: MS01$ @
```

### Workaround 1: a PSCredential object

Create a credential object inside the session and pass it to the tool explicitly. PowerView then authenticates to the DC as the account you give it.

```powershell
$SecPassword = ConvertTo-SecureString 'PASSWORD' -AsPlainText -Force
$Cred = New-Object System.Management.Automation.PSCredential('CORP\backup_adm', $SecPassword)
get-domainuser -spn -credential $Cred | select samaccountname
```

The query now returns the SPN accounts. The `-credential` flag is the important part.

### Workaround 2: register a session configuration

If you are on a domain-joined Windows host, or working from a Windows attack host, you can register a session configuration that runs as the other account. Sessions opened with that configuration get a TGT, so the second hop works.

```powershell
Register-PSSessionConfiguration -Name backup_admsess -RunAsCredential CORP\backup_adm
Restart-Service WinRM
```

Connect with the configuration name:

```powershell
Enter-PSSession -ComputerName DEV01 -Credential CORP\backup_adm -ConfigurationName backup_admsess
```

`klist` in this session now shows a TGT (`krbtgt/CORP.LOCAL`), so Kerberos can reach the DC.

Limits of this method:

- `Register-PSSessionConfiguration` must run from an elevated PowerShell console. It cannot run from an Evil-WinRM shell, because it needs a credential prompt.
- `-RunAsCredential` is only accepted from an elevated console.
- On Linux, PowerShell's Kerberos support limits what this method can do. It works best from a Windows host.

### Unconstrained delegation

If a server has unconstrained delegation enabled, the double hop usually does not happen. When a user connects to that server, their TGT is sent along with the request. The server can then use it to request tickets on the user's behalf for the next hop.

## Defensive notes

- Limit the Remote Desktop Users and Remote Management Users groups to the accounts that need them. Remove Domain Users from both.
- Give privileged users separate admin accounts, used only for admin work.
- Restrict sysadmin on SQL instances, and disable `xp_cmdshell` unless it is needed.
- Use Protected Users and authentication silos for the most privileged accounts, to stop them from being delegated or cached on less secure hosts.

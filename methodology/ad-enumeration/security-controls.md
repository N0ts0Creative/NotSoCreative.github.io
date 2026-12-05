---
layout: book
title: "Enumerating Security Controls"
subtitle: "Find out what will stop your tools before you run them: Defender, AppLocker, Constrained Language Mode and LAPS"
permalink: /methodology/ad-enumeration/security-controls/
---

Before running tools on a host, check what is watching and what is blocking. An unexpected block means a failed tool, a noisy alert, or an attempt that gets your account locked or flagged. This check takes a minute and prevents most of those problems.

## Windows Defender

```powershell
Get-MpComputerStatus
```

Look at `RealTimeProtectionEnabled`. `True` means real-time scanning is on and a loaded tool will probably be scanned.

## AppLocker

AppLocker is an allow-list. It permits only approved executables and scripts to run. Many organisations block `cmd.exe` and `powershell.exe` by path but forget the other copies of PowerShell on the same disk, such as the `SysWOW64` version:

```text
%SystemRoot%\SysWOW64\WindowsPowerShell\v1.0\powershell.exe
```

Show the effective policy:

```powershell
Get-AppLockerPolicy -Effective | select -ExpandProperty RuleCollections
```

## PowerShell Constrained Language Mode

Constrained Language Mode blocks many features that make PowerShell useful: COM objects, arbitrary .NET types and XAML. It is often applied with AppLocker.

```powershell
$ExecutionContext.SessionState.LanguageMode
```

The output `ConstrainedLanguage` means the restriction is active. If you see it, switch to a tool that does not depend on PowerShell, such as SharpView or a Windows binary.

## LAPS

The Local Administrator Password Solution (LAPS) gives each computer a unique, rotated local admin password, stored in an AD attribute. It stops one local admin password from working on every host, which blocks many lateral-movement paths. LAPS can still leave gaps. Check three things.

**Which groups can read the LAPS passwords.** These groups are often ordinary users or service accounts in protected groups:

```powershell
Find-LAPSDelegatedGroups
```

**Which principals have extended rights on computers with LAPS.** `All Extended Rights` on a computer object is enough to read its password:

```powershell
Find-AdmPwdExtendedRights
```

**Which computers have LAPS, and when the passwords expire.** Some password values can be recovered directly if you have read access:

```powershell
Get-LAPSComputers
```

Example output format:

```text
ComputerName                 Password       Expiration
------------                 --------       ----------
DC01.CORP.LOCAL              <PASSWORD>     MM/DD/YYYY HH:MM:SS
MS01.CORP.LOCAL              <PASSWORD>     MM/DD/YYYY HH:MM:SS
```

Treat any password recovered this way as a secret. Record it in your evidence store, not in the report body.

## Defensive notes

- Keep Defender real-time protection on and tamper protection enabled.
- Use AppLocker or WDAC allow-lists that cover every PowerShell and cmd path, not only the default location.
- Apply Constrained Language Mode to users who do not need full PowerShell.
- Deploy LAPS (or Windows LAPS) on every workstation and server. Audit who has extended rights on computer objects, and restrict reads of the LAPS attribute.

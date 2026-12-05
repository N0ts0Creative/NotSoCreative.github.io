---
layout: book
title: "LLMNR and NBT-NS Poisoning"
subtitle: "Answer name-resolution broadcasts to capture Net-NTLMv2 hashes, then crack them offline or relay them"
permalink: /methodology/ad-enumeration/llmnr-nbt-ns-poisoning/
---

Link-Local Multicast Name Resolution (LLMNR, UDP 5355) and NetBIOS Name Service (NBT-NS, UDP 137) are fallbacks. When a Windows host cannot resolve a name through DNS, it broadcasts the question to the local network. Any machine can answer, and the requester sends its NTLM authentication to whoever answers first.

That behaviour is the attack. A host on the same segment answers the broadcast and pretends to be the server. The victim then sends its NTLM challenge response, which can be cracked offline or relayed to another service.

## Tools

| Tool | Description |
| --- | --- |
| Responder | Purpose-built to poison LLMNR, NBT-NS and mDNS, with many options |
| Inveigh | PowerShell and C# man-in-the-middle platform for spoofing and poisoning (IPv4, IPv6, LLMNR, DNS, mDNS, NBNS, HTTP, SMB, LDAP) |
| Metasploit | Built-in scanners and spoofing modules |

## Responder

Responder in analyse mode (`-A`) shows the requests without answering them. Start here to confirm the traffic exists before you poison anything:

```bash
sudo responder -I INTERFACE -A
```

Poison and capture on the interface:

```bash
sudo responder -I INTERFACE
```

Common options:

| Flag | Meaning |
| --- | --- |
| `-A` | Analyse mode: log requests only, do not poison |
| `-wf` | Start the rogue WPAD proxy server |
| `-f` | Fingerprint the remote host's OS and version |
| `-F`, `-P` | Force NTLM or basic authentication, and force proxy authentication. May show a login prompt to the user |
| `-w` | Use the WPAD proxy to capture HTTP requests from browsers |

Captured hashes are written to Responder's log directory. Crack them with hashcat mode `5600` (NetNTLMv2):

```bash
hashcat -m 5600 captured_hashes.txt /path/to/wordlist.txt
```

## Inveigh

Inveigh is written in PowerShell and C#. It needs to be imported or compiled first. Invoke it with the protocols you want:

```powershell
Import-Module .\Inveigh.ps1
(Get-Command Invoke-Inveigh).Parameters
Invoke-Inveigh Y -NBNS Y -ConsoleOutput Y -FileOutput Y
```

Items prefixed with `[+]` are enabled by default. Items prefixed with `[ ]` are disabled.

In the console, read captured data with:

```text
GET NTLMV2UNIQUE
GET NTLMV2USERNAMES
```

The C# version of Inveigh must be compiled before use.

## Relaying

Captured NTLM authentication can be relayed to another host that accepts NTLM, which gets you an authenticated session without cracking anything. Relaying only works when SMB signing is off on the target. Check the signing status first with the enumeration tools in the [command reference](/methodology/ad-enumeration/command-reference/).

## Remediation

MITRE lists this technique as adversary-in-the-middle, under *LLMNR/NBT-NS Poisoning and SMB Relay*. To stop it:

- Disable LLMNR using Group Policy (Computer Configuration → Administrative Templates → Network → DNS Client → Turn off multicast name resolution).
- NBT-NS cannot be disabled directly with Group Policy. Disable it per adapter with a script:

```powershell
$regkey = "HKLM:SYSTEM\CurrentControlSet\services\NetBT\Parameters\Interfaces"
Get-ChildItem $regkey | foreach { Set-ItemProperty -Path "$regkey\$($_.pschildname)" -Name NetbiosOptions -Value 2 -Verbose }
```

- Require SMB signing on every host, to block relay.
- Enable SMB signing and LDAP signing and channel binding on the domain controllers.
- Monitor for multiple NTLM authentications from unexpected sources.

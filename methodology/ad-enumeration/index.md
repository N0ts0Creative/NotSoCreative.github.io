---
layout: book
title: "Active Directory Enumeration and Attacks"
subtitle: "The full AD workflow in one place: recon, credentialed enumeration, password attacks, ACL abuse, DCSync, trusts and bleeding-edge flaws"
permalink: /methodology/ad-enumeration/
---

Active Directory (AD) is the identity system behind most Windows networks, so one weak account can expose the whole domain. This section walks through the attack path in the order you would normally work it: find the domain, collect valid users, get a first credential, map what that credential can reach, escalate, and move across trusts. Each page covers one stage. The [command reference](/methodology/ad-enumeration/command-reference/) lists every command in one place.

> Every technique here changes or exposes credentials. Run each one only inside the agreed scope and rules of engagement. Record every account you touch, every change you make and every cleanup step so the environment can be restored.
{: .warning }

## The attack path at a glance

```text
External recon (OSINT, DNS, breach data)
  └── Internal recon (live hosts, DC, services, valid usernames)
        └── Initial foothold
              ├── Password spraying (valid users, safe policy window)
              ├── LLMNR / NBT-NS poisoning (capture Net-NTLMv2, crack offline)
              └── Breach data / reused credentials
                    └── Credentialed enumeration (users, groups, shares, ACLs, BloodHound)
                          ├── Kerberoasting / AS-REP roasting  -> more credentials
                          ├── ACL abuse chains                 -> control of more accounts
                          ├── Privileged access (RDP, WinRM, MSSQL, local admin reuse)
                          ├── Misconfigurations (GPP, GPO, delegation, descriptions)
                          ├── Trust attacks (child to parent, cross-forest)
                          └── DCSync / NTDS dump                -> domain compromise
```

## Phases and where to read

| Phase | Goal | Pages |
| --- | --- | --- |
| External recon | Map public exposure, staff names, leaked credentials | [External recon](/methodology/ad-enumeration/external-recon/) |
| Internal recon | Find the DC, hosts, services and valid usernames | [Internal recon](/methodology/ad-enumeration/internal-recon/), [User enumeration](/methodology/ad-enumeration/user-enumeration/) |
| Initial foothold | Get the first valid password or hash | [Password policy](/methodology/ad-enumeration/password-policy/), [Password spraying](/methodology/ad-enumeration/password-spraying/), [LLMNR and NBT-NS poisoning](/methodology/ad-enumeration/llmnr-nbt-ns-poisoning/) |
| Credentialed enumeration | Map users, groups, shares, sessions and attack paths | [Linux](/methodology/ad-enumeration/credentialed-enumeration-linux/), [Windows](/methodology/ad-enumeration/credentialed-enumeration-windows/), [Living off the land](/methodology/ad-enumeration/living-off-the-land/), [Security controls](/methodology/ad-enumeration/security-controls/) |
| Post-compromise | Escalate and move laterally | [Kerberoasting](/methodology/ad-enumeration/kerberoasting/), [ACL enumeration](/methodology/ad-enumeration/acl-enumeration/), [ACL abuse](/methodology/ad-enumeration/acl-abuse/), [DCSync](/methodology/ad-enumeration/dcsync/), [Privileged access](/methodology/ad-enumeration/privileged-access/), [Misconfigurations](/methodology/ad-enumeration/misconfigurations/) |
| Trust attacks | Cross domain and forest boundaries | [Trusts](/methodology/ad-enumeration/trusts/), [Cross-forest trust abuse](/methodology/ad-enumeration/cross-forest-trusts/) |
| Known CVEs | Check for unpatched, well-known flaws | [Bleeding-edge vulnerabilities](/methodology/ad-enumeration/bleeding-edge/) |

## Placeholder legend

The lab hosts, accounts and secrets are replaced with generic names on this site. Use the same placeholders in your own writeups.

| Placeholder | Meaning |
| --- | --- |
| `CORP.LOCAL` | The domain you are testing |
| `CHILD.CORP.LOCAL` | A child domain of `CORP.LOCAL` |
| `PARTNER.LOCAL` | A separate forest that has a trust with `CORP.LOCAL` |
| `DC_IP`, `CHILD_DC_IP`, `PARTNER_DC_IP` | Domain controller addresses |
| `TARGET_IP`, `ATTACKER_IP`, `TARGET_SUBNET` | Target host, your attack host, and the subnet being scanned |
| `DC01`, `MS01`, `WEB01`, `SQL01`, `CA01` | Host names |
| `USER_A` | Low-privilege account used for early enumeration |
| `USER_B`, `USER_C`, `USER_D` | Accounts taken over during the ACL chain, in order |
| `PASSWORD`, `NTLM_HASH`, `AES_KEY`, `KRBTGT_HASH` | Secrets, never shown in full |

## Golden rules

1. Enumerate before you exploit. Most failed attacks came from an incomplete picture of the domain.
2. Watch the lockout threshold. Check `badPwdCount` before any password attempt, and keep a margin.
3. Prefer read-only enumeration. Write to the directory only when the attack needs it, and clean up afterwards.
4. Map every credential against every service, then retest after each new finding.
5. Note what a defender would see (event IDs, network traffic, EDR alerts) as you go. The report needs it.
6. Confirm scope and written permission before each technique, especially anything that changes passwords, group membership or SPNs.

## Checklist

- [ ] Scope and rules of engagement confirmed in writing
- [ ] External data collected: IP space, DNS, staff names, leaked credentials
- [ ] DC, DNS, LDAP, Kerberos and SMB identified on the internal network
- [ ] Valid usernames built from SMB, LDAP, RPC or Kerberos checks
- [ ] Password policy and lockout threshold recorded before any spraying
- [ ] First credential validated against several services
- [ ] BloodHound collection run and attack paths reviewed
- [ ] Kerberoastable and AS-REP-roastable accounts checked
- [ ] Shares, GPP files and SYSVOL scripts searched for secrets
- [ ] ACL chains and delegation checked before any change
- [ ] Trusts mapped; foreign group membership checked
- [ ] Every change reverted and recorded

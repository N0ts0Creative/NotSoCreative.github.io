---
layout: book
title: "Port reference"
subtitle: "Common ports, the service behind each, and the first checks to run"
permalink: /methodology/reference/ports/
---

These are the well-known assignments from IANA. A port number is a hint, not proof: always confirm the service with a version scan, because services run on non-standard ports all the time.

## Remote access and admin

| Port | Proto | Service | First checks | Open |
| --- | --- | --- | --- | --- |
| 22 | TCP | SSH | Banner and version, weak or reused keys, `authorized_keys` on any shell you own | [Remote management (Linux)](/methodology/service-enumeration/remote-management-linux/) |
| 23 | TCP | Telnet | Default credentials, cleartext login | [Service enumeration](/methodology/service-enumeration/) |
| 3389 | TCP | RDP | NLA setting, valid credentials, clipboard and drive redirection | [RDP attacks](/methodology/services-attacks/rdp-attacks/) |
| 5985 / 5986 | TCP | WinRM (HTTP / HTTPS) | Valid credentials for remote shell, local admin group membership | [Remote management (Windows)](/methodology/service-enumeration/remote-management-windows/) |
| 5900 | TCP | VNC | Authentication type, no-auth configs | [Service enumeration](/methodology/service-enumeration/) |
| 623 | UDP | IPMI | Cipher 0 and hash dumping on RAKP | [IPMI](/methodology/service-enumeration/ipmi/) |

## File sharing

| Port | Proto | Service | First checks | Open |
| --- | --- | --- | --- | --- |
| 21 | TCP | FTP | Anonymous login, writable directories | [FTP](/methodology/service-enumeration/ftp/) |
| 139 / 445 | TCP | SMB / NetBIOS-SSN | Null and guest sessions, share listing, signing status | [SMB](/methodology/service-enumeration/smb/) |
| 2049 | TCP/UDP | NFS | Exported shares, `no_root_squash` | [NFS](/methodology/service-enumeration/nfs/) |

## Name, directory and identity

| Port | Proto | Service | First checks | Open |
| --- | --- | --- | --- | --- |
| 53 | TCP/UDP | DNS | Zone transfer (AXFR), recursion, subdomain records | [DNS](/methodology/service-enumeration/dns/) |
| 88 | TCP/UDP | Kerberos | AS-REP roasting candidates, user enumeration | [Kerberos, DNS, LDAP, MSRPC](/methodology/active-directory/kerberos-dns-ldap-msrpc/) |
| 135 | TCP | MS-RPC | Endpoint mapper, anonymous RPC binds | [Kerberos, DNS, LDAP, MSRPC](/methodology/active-directory/kerberos-dns-ldap-msrpc/) |
| 389 / 636 | TCP | LDAP / LDAPS | Anonymous bind, naming contexts, user and group dumps | [LDAP](/methodology/common-apps/ldap/) |
| 3268 / 3269 | TCP | Global Catalog | Forest-wide enumeration | [Credentialed enumeration](/methodology/active-directory/credentialed-enumeration/) |
| 161 | UDP | SNMP | Community strings (`public`, `private`), writable OIDs | [SNMP](/methodology/service-enumeration/snmp/) |

## Mail

| Port | Proto | Service | First checks | Open |
| --- | --- | --- | --- | --- |
| 25 | TCP | SMTP | `VRFY` and `EXPN` user checks, open relay | [SMTP](/methodology/service-enumeration/smtp/) |
| 110 / 995 | TCP | POP3 (plain / TLS) | Credentials, mailbox contents | [IMAP and POP3](/methodology/service-enumeration/imap-pop3/) |
| 143 / 993 | TCP | IMAP (plain / TLS) | Credentials, mailbox contents | [IMAP and POP3](/methodology/service-enumeration/imap-pop3/) |

## Web

| Port | Proto | Service | First checks | Open |
| --- | --- | --- | --- | --- |
| 80 / 443 | TCP | HTTP / HTTPS | Fingerprint, `robots.txt`, content discovery, vhosts | [Web app](/methodology/web-app/) |
| 8080 / 8443 | TCP | Alternate HTTP(S) | Tomcat, Jenkins and admin consoles | [Common apps](/methodology/common-apps/) |

## Databases and other services

| Port | Proto | Service | First checks | Open |
| --- | --- | --- | --- | --- |
| 1433 | TCP | MSSQL | Default `sa` login, `xp_cmdshell`, linked servers | [MSSQL](/methodology/service-enumeration/mssql/) |
| 1521 | TCP | Oracle TNS | SID guessing, default accounts | [Oracle TNS](/methodology/service-enumeration/oracle-tns/) |
| 3306 | TCP | MySQL | Anonymous or weak root login, FILE privilege | [MySQL](/methodology/service-enumeration/mysql/) |
| 5432 | TCP | PostgreSQL | Default `postgres` login, `COPY` to program | [Database attacks](/methodology/services-attacks/database-attacks/) |
| 6379 | TCP | Redis | No auth, writable config, module loading | [Database attacks](/methodology/services-attacks/database-attacks/) |
| 27017 | TCP | MongoDB | No auth, exposed databases | [Database attacks](/methodology/services-attacks/database-attacks/) |

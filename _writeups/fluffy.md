---
layout: writeup
title: "Fluffy"
subtitle: "How a writable share and weak identity controls exposed a Windows domain."
description: "A Hack The Box case study on SMB credential exposure, excessive Active Directory permissions, and certificate mapping in AD CS."
permalink: /writeups/fluffy/
date: 2026-12-05
platform: Hack The Box
os: Windows
tags: [Active Directory, AD CS, SMB]
---

## Starting point

Fluffy began with a standard domain account. An authenticated directory query identified service accounts for certificate services, LDAP, and remote management. That query established which services were present. The first additional credential documented in my notes came from activity on a writable SMB share.

## What the share exposed

The share allowed a low-privilege user to place content that triggered an outbound Windows authentication attempt when another user browsed it. The resulting NTLMv2 challenge-response was captured, and the lab notes record recovery of the second user's password. These were two separate observations. The captured response itself was not the plaintext password.

For a defender, the share permissions and outbound authentication policy each matter. Restricting who can write to a commonly browsed folder reduces who can affect its visitors. Limiting outbound SMB to approved destinations reduces where those visitors can send authentication traffic.

## Where directory permissions mattered

The report records a change in membership of a service-accounts group, followed by a change to the key credentials of the certificate-services account. Those are useful points to audit separately. One changes who belongs to a group. The other changes which credentials an account can use to authenticate.

Review delegated rights on both the group and its service accounts. For a retest, compare group membership and registered key credentials against their approved values and confirm that routine users cannot modify either.

## The certificate authority finding

The report identifies **ESC16** on the enterprise certificate authority. The security concern is the binding between an issued certificate and the directory account it represents. In this lab, changes to account identity information and the CA configuration allowed certificate authentication to resolve to the domain Administrator identity.

Web enrollment was disabled on the CA. Enrollment over RPC was still available. A review limited to the web enrollment interface would therefore have missed a relevant part of the deployment.

## Outcome and lessons

The report ends with administrator-level remote access. The widest impact came from several permissions crossing boundaries between ordinary users, service identities, and the certificate authority.

- **File services:** Review write access on shared folders and check where client systems are permitted to authenticate.
- **Directory services:** Audit service-group membership, key-credential changes, and changes to user principal names. Preserve the sequence and timestamps during an investigation.
- **Certificate services:** Review certificate-to-account binding with the CA and domain administrators. Verify the identity a certificate maps to during retesting.
- **Evidence quality:** Record time synchronization, the enrollment interface, and the account identity observed at authentication. These details helped distinguish environmental errors from evidence of the underlying finding.

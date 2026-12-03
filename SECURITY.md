# Security Policy

SmartPOS stores sales, customer and payment records, so security reports are taken seriously.

## Supported versions

Security fixes go into the latest release only. The app updates itself, so please make sure you are on the newest version before reporting.

## Reporting a vulnerability

**Do not open a public issue, discussion or pull request for a security problem.**

Report it privately through GitHub: go to the [Security tab](https://github.com/MianSaleem/SmartPOS/security) and click **Report a vulnerability**, or open [a new advisory](https://github.com/MianSaleem/SmartPOS/security/advisories/new) directly.

Please include:

- the SmartPOS version and operating system
- what the problem is and what an attacker could do with it
- steps to reproduce, or a proof of concept
- any suggested fix

## What happens next

- You'll get an acknowledgement within 5 working days.
- The report is investigated and you're kept updated on progress.
- Once a fix is released, the advisory is published and you're credited, unless you'd rather stay anonymous.

Please give us reasonable time to release a fix before disclosing the issue publicly.

## Scope

In scope: the SmartPOS desktop app, its auto-updater, and the release build pipeline in this repository.

Out of scope: vulnerabilities in your own CouchDB server or Google Cloud project configuration, and issues that need physical access to an unlocked computer that's already signed in to SmartPOS.

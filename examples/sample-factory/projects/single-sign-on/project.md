---
id: SSO
name: Single sign-on
status: active
products: [web-app, api]
started: 2026-11-02
target: 2026-12-15
closed:
---

# Single sign-on

## Outcome
Users sign in once with the company identity provider (OpenID Connect) and stay signed in
across the web app and the API, with sessions that expire after 8 hours of inactivity.

## Context
The API issues and checks sessions; the web app only redirects and shows the login page.
Password login stays available until every customer has moved over.

---
sidebar_position: 1
sidebar_label: Version 26.0.9
last_update:
  date: '2026-12-04'
---

# Version 26.0.9

![image (34)](https://github.com/user-attachments/assets/85c87717-94ed-4dcf-bc81-6af108fe3591)

## 1. Security fixes:

**SAML authentication**  
Fixed a SAML authentication bypass in `service-authorization`: the assertion-consumer endpoint previously accepted unsigned `SAMLResponse` payloads. Responses are now verified against the IdP signing certificate before a user session is created (signature, issuer, success status, and assertion validity window). Affects instances using SAML on the 5.14.0–5.15.3 authorization line.

## 2. Released services and plugins:

| Service Name | Repository | Tag |
| ------------ | ---------- | --- |
| Authorization | reportportal/service-authorization | 5.15.4 |

Rest of services and plugins have the same version as in 26.0.8:

| Service Name | Repository | Tag |
| ------------ | ---------- | --- |
| API | reportportal/service-api | 5.15.7 |
| UI | reportportal/service-ui | 5.15.7 |
| Jobs | reportportal/service-jobs | 5.15.4 |
| Migrations | reportportal/migrations | 5.15.6 |
| Index | reportportal/service-index | 5.15.2 |
| Auto Analyzer | reportportal/service-auto-analyzer | 5.15.6 |

| Plugin Name | Repository | Tag |
| ----------- | ---------- | --- |
| Test Executions | Premium feature | 1.0.5 |
| Import Plugin (RobotFramework) | reportportal/plugin-import-robot | 1.1.4 |
| Import Plugin (JUnit) | reportportal/plugin-import-junit | 1.1.2 |
| Jira Cloud | reportportal/plugin-bts-jira-cloud | 5.13.10 |
| Gitlab Plugin | reportportal/plugin-bts-gitlab | 5.13.2 |
| Rally | reportportal/plugin-bts-rally | 5.13.1 |
| Monday | reportportal/plugin-bts-monday | 1.1.1 |
| Azure | reportportal/plugin-bts-azure | 5.13.2 |
| Jira | reportportal/plugin-bts-jira | 5.15.0 |
| Telegram | reportportal/plugin-telegram | 1.1.0 |
| Slack | reportportal/plugin-slack | 1.1.2 |
| Sauce Labs | reportportal/plugin-saucelabs | 5.13.1 |


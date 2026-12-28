---
sidebar_position: 3
sidebar_label: Version 26.0.10
last_update:
  date: '2026-12-23'
---

# Version 26.0.10

> [!NOTE]
> Use [26.0.11](https://github.com/reportportal/reportportal/releases/tag/26.0.11): it pins `reportportal/service-authorization` 5.15.4 in `docker-compose.yml` (see [GHSA-jx3f-x7j5-652v](https://github.com/reportportal/reportportal/security/advisories/GHSA-jx3f-x7j5-652v)).

![Component Update 26 0 10](https://github.com/user-attachments/assets/1eaee41e-3f40-4c1d-8726-f843f0826b72)


## 1. Security fixes:

**Attachment storage (path traversal)**  
Fixed a path traversal vulnerability in the attachment pipeline of `service-api` (`commons-dao`): a user could write an attachment to an arbitrary location on the file system. Attachment storage keys are now generated server-side (the multipart part name is no longer used), the launch UUID is sanitized to a single safe path segment, and the local datastore rejects `..` and leading `/` in keys. Affects instances on the 5.15.x line up to 5.15.7.

## 2. Released services and plugins:

| Service Name  | Repository                         | Tag    |
| ------------- | ---------------------------------- | ------ |
| API           | reportportal/service-api           | 5.15.8 |
| Auto Analyzer | reportportal/service-auto-analyzer | 5.15.8 |

Rest of services and plugins have the same version as in 26.0.9:

| Service Name  | Repository                         | Tag    |
| ------------- | ---------------------------------- | ------ |
| Authorization | reportportal/service-authorization | 5.15.4 |
| UI            | reportportal/service-ui            | 5.15.7 |
| Jobs          | reportportal/service-jobs          | 5.15.4 |
| Migrations    | reportportal/migrations            | 5.15.6 |
| Index         | reportportal/service-index         | 5.15.2 |

| Plugin Name                    | Repository                         | Tag     |
| ------------------------------ | ---------------------------------- | ------- |
| Test Executions                | Premium feature                    | 1.0.5   |
| Import Plugin (RobotFramework) | reportportal/plugin-import-robot   | 1.1.4   |
| Import Plugin (JUnit)          | reportportal/plugin-import-junit   | 1.1.2   |
| Jira Cloud                     | reportportal/plugin-bts-jira-cloud | 5.13.10 |
| Gitlab Plugin                  | reportportal/plugin-bts-gitlab     | 5.13.2  |
| Rally                          | reportportal/plugin-bts-rally      | 5.13.1  |
| Monday                         | reportportal/plugin-bts-monday     | 1.1.1   |
| Azure                          | reportportal/plugin-bts-azure      | 5.13.2  |
| Jira                           | reportportal/plugin-bts-jira       | 5.15.0  |
| Telegram                       | reportportal/plugin-telegram       | 1.1.0   |
| Slack                          | reportportal/plugin-slack          | 1.1.2   |
| Sauce Labs                     | reportportal/plugin-saucelabs      | 1.1.0   |



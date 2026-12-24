---
sidebar_position: 2
sidebar_label: Version 26.0.11
last_update:
  date: '2026-12-24'
---

# Version 26.0.11

## 1. Security fixes:

**docker-compose: Authorization service 5.15.4**  
`docker-compose.yml` pins `reportportal/service-authorization` 5.15.4 (#2721), the version with the fix for [GHSA-jx3f-x7j5-652v](https://github.com/reportportal/reportportal/security/advisories/GHSA-jx3f-x7j5-652v). If you run 26.0.10 with Docker Compose, update to 26.0.11 or check that the `uat` service runs 5.15.4. Helm installs are not affected.

No other changes from 26.0.10.

## 2. Released services and plugins:

All services and plugins have the same version as in 26.0.10:

| Service Name  | Repository                         | Tag    |
| ------------- | ---------------------------------- | ------ |
| API           | reportportal/service-api           | 5.15.8 |
| Auto Analyzer | reportportal/service-auto-analyzer | 5.15.8 |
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



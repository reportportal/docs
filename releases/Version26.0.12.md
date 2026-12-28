---
sidebar_position: 2
sidebar_label: Version 26.0.12
last_update:
  date: '2026-12-28'
---

# Version 26.0.12

## 1. Security fixes:

**API service 5.15.9**  
`docker-compose.yml` and the Helm chart use `reportportal/service-api` 5.15.9 (#2722). It contains security fixes for widgets and for statistics sort and filter parameters, see the [5.15.9 release notes](https://github.com/reportportal/service-api/releases/tag/5.15.9). We recommend all 26.0.x users to update.

No other changes from 26.0.11.

## 2. Released services and plugins:

All other services and plugins have the same version as in 26.0.11:


| Service Name  | Repository                         | Tag    |
| ------------- | ---------------------------------- | ------ |
| API           | reportportal/service-api           | 5.15.9 |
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




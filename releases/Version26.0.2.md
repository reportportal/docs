---
sidebar_position: 10
sidebar_label: Version 26.0.2
last_update:
  date: '2026-03-12'
---

# Version 26.0.2

## 1.What's new:

**1. [Lock dashboards feature](/26.0.7/dashboards-and-widgets/WorkWithDashboards#lock-dashboard)**<br />
Admins and Project Managers can now lock dashboards to prevent unwanted changes and keep important views consistent for the whole team. When a dashboard is locked, Members, Customers, and Operators can still view data, refresh widgets, and work with filters, but cannot edit or delete dashboards or widgets. Admins and Project Managers retain full control regardless of lock status.

**2. [Increased description filter limit](/26.0.7/work-with-reports/FilteringLaunches)**<br />
Increased the Description filter limit to 256 characters across Launches, Suites, Tests, and Steps. This allows users to enter more detailed search criteria, making it easier to find relevant items with greater precision.

**3. [Export report with nested step attachments](/26.0.7/work-with-reports/OperationsUnderLaunches#export-with-attachments)**<br />
Improved Launch Report export to include attachments from nested steps. This applies to all export formats when "Include Attachments" is enabled.

## 2.Premium updates for subscribers:
**1. [Premium feature (Subscribers-only): Test Executions page — statistics](/26.0.7/test-executions#launches-reported)**<br />
Added execution statistics to the Test Executions page to help users quickly understand the status distribution of the current search results without reviewing individual items one by one. Statistics update automatically whenever filters change, so the summary always reflects the latest search results.

**2. [Premium feature (Subscribers-only): Test Executions page — saved filters](/26.0.7/test-executions#saved-filters)**<br />
Added Saved Filters to the Test Executions page so users can save frequently used filter combinations and switch between them faster without rebuilding search criteria each time. Saved filters are stored per user and per project, so each user can keep a personalized set of filters without affecting others.

## 3. Released services and plugins:
|Service Name|Repository|Tag|
|---|---| --- |
|API|reportportal/service-api|5.15.1|
|UI|reportportal/service-ui|5.15.2|
|Migrations|reportportal/migrations|5.15.1|


|Plugin Name|Repository|Tag|
|---|---| --- |
|Jira Cloud|reportportal/plugin-bts-jira-cloud|5.13.9|
|Import Plugin (RobotFramework)|reportportal/plugin-import-robot|1.1.2|


**Rest of services and plugins have the same version as before:**
|Service Name|Repository|Tag|
|---|---| --- |
|Index|reportportal/service-index|5.15.0|
|Authorization|reportportal/service-authorization|5.15.0|
|Auto Analyzer|reportportal/service-auto-analyzer|5.15.1|
|Jobs|reportportal/service-jobs|5.15.0|


|Plugin Name|Repository|Tag|
|---|---| --- |
|Rally|reportportal/plugin-bts-rally|5.13.1|
|Monday|reportportal/plugin-bts-monday|1.1.1|
|Azure|reportportal/plugin-bts-azure|5.13.2|
|Jira|reportportal/plugin-bts-jira|5.15.0|
|Gitlab Plugin|reportportal/plugin-bts-gitlab|5.13.1|
|Import Plugin (JUnit)|reportportal/plugin-import-junit|1.1.0|
|Telegram|reportportal/plugin-telegram|1.1.0|
|Slack|reportportal/plugin-slack|1.1.2|
|Sauce Labs|reportportal/plugin-saucelabs|5.13.1|

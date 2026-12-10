---
sidebar_label: Go
sidebar_position: 6 
description: Integrate Go test frameworks with ReportPortal to report results in real time, and use goRP and the Ginkgo agent for test analysis.
---

# Go

ReportPortal provides robust integration with Go testing frameworks, helping you manage tests better with a real-time test results dashboard. By connecting ReportPortal to your Go tests, you can collect all your test results in one place to track issues, see patterns, and improve test performance.

[goRP](https://github.com/reportportal/goRP) is a Go client library and CLI reporter for ReportPortal. It can report standard `go test` results without requiring Ginkgo. It also supports managing launches and working with quality gates.

ReportPortal supports seamless integration with the following Go test framework:

- [Ginkgo](./Ginkgo.md)<br />
A behavior-driven development (BDD) testing framework for Go. The ReportPortal agent for [Ginkgo v2](https://github.com/onsi/ginkgo), built on goRP, sends test results, logs, and attachments to ReportPortal in real time. It also supports parallel execution across multiple Ginkgo processes.

# AcmeCorp Engineering Handbook

## 1. Code Review and Architectural Principles
Engineering at AcmeCorp prioritizes simplicity, testability, security, and reproducibility. All code changes must be submitted via GitHub Pull Requests (PRs). Every PR requires at least one approval from a senior staff engineer before merging. Small, incremental PRs under 400 lines of code are strongly preferred over large monolithic updates.

## 2. Testing and Continuous Integration
All services must maintain minimum test coverage of 80% for unit and integration testing. Pull Requests automatically trigger the CI pipeline, executing unit tests, linter checks, and security vulnerability scanners. Merging to the `main` branch is blocked if CI checks fail.

## 3. Incident Management and On-Call Rotations
Engineering teams operate a rotating weekly primary and secondary on-call roster. On-call engineers are compensated with a flat weekly stipend of $300 plus 1.5x hourly pay for off-hours incident response time. PagerDuty handles alert dispatching, and high-severity incidents (SEV-1 and SEV-2) require a post-mortem review within 5 business days.

## 4. API Standard and Versioning
All public and internal microservice APIs must follow RESTful standards and use JSON payloadd formats. Semantic versioning (v1, v2) is mandatory. Path-based versioning (e.g., `/api/v1/resource`) must be used for breaking changes. Deprecation warnings must be declared at least 90 days before an older API version is sunset.

## 5. Deployment and Feature Flags
Deployments to production occur twice daily using zero-downtime rolling updates. All new product features must be guarded by launch feature flags (configured via LaunchDarkly). Feature flags enable progressive canary deployment to 5%, 25%, and 100% of user traffic.

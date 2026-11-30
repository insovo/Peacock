# Product analytics

This build disables product analytics and agent feedback at the delivery boundary.
`AnalyticsService` returns without collecting identifiers, retaining events, or
making network requests. Older settings and environment variables cannot re-enable
product analytics.

Provider sign-in files, provider account IDs, and device identifiers must stay
out of analytics and connection attribution. Provider account setup and
explicit account actions handle provider authentication in their own adapters.

Local diagnostics use the [local trace pipeline](../operations/04_observability.md).

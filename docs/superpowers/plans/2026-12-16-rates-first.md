# DinarLive Rates First Implementation Plan

> **For agentic workers:** Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Put the market quote, history and working converter on the first screen.

**Architecture:** App keeps the existing exchange hook, manages navigation and owns converter state. A responsive dashboard composes focused React components with shared CSS and localized text.

**Tech Stack:** React, TypeScript, Vite, SVG, CSS, Vitest and Testing Library.

**Spec:** [Rates-first design](../specs/2026-12-16-rates-first-design.md)

## Global constraints

Keep all rate math and backend behavior. Support ku, ar and en, both themes, reduced motion and keyboard access. Start with 100 USD to IQD.

## Review focus

1. Switching views preserves edited amounts and currencies.
2. One observation cannot produce a trend line.
3. A failed refresh keeps cached prices readable.
4. Long Arabic and Kurdish labels fit the smallest viewport.
5. Movement stops under reduced motion.

### 1. Market dashboard and calculator

- [x] Add App.test.tsx cases for shared amount, swap, single-day data and cached errors. Assert that the initial textbox value is '100', changing it to '250' survives navigation and the chart preview only appears for multiple days.
- [x] Run rtk npm test -- App.test.tsx and verify the new assertions fail.
- [x] Update App.tsx, components/Calculator.tsx, RateDisplay.tsx, MarketTicker.tsx and translations.ts. Supply the calculator with shared amount, fromCurrency and toCurrency strings. Use rateHistory entries to render an SVG preview, retaining the full history view. Group refresh, share and snapshot age. Preserve dialogs and replace startup blocking with placeholders.
- [x] Run rtk npm test and verify the suite passes. Commit the working dashboard.

### 2. Visual design and interaction

- [x] Inspect the previous production desktop and 390px views for overlap.
- [x] Style index.css, index.html, comparison, metals, history, language, dialog and navigation components using the approved palette. Use a two-column desktop grid, single mobile column and motion limited to chart entrance, interaction and rate changes.
- [x] Verify no persistent ticker animation, reduced-motion overrides, calculator input, keyboard focus, short history, error handling and refresh. Check compiled responsive rules from 320px to 1440px with `node tests/verify-responsive.cjs` and exercise both themes and all languages in component tests. The user selected automated verification only for the redesign.
- [x] Run rtk npm test, rtk npm run build, rtk npx tsc --noEmit and rtk git diff --check. Resolve regressions, review and commit.

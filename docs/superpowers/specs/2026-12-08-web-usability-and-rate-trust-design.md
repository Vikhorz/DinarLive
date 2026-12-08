# Web Usability and Rate Trust Design

## Intent

Improve the web version’s accessibility, small-screen usability, and clarity about the age and provenance of displayed rates. The goal is to make the core experience easier to operate and easier to trust without replacing its existing design or adding unsupported claims about rate accuracy.

## Current State

- The web app is a React/Vite single-page app with Home, Calculator, and Chart views, Kurdish/Arabic/English localization, a black-and-white theme, and a fixed mobile bottom navigation.
- The calculator’s visible From/To labels are not programmatically associated with their `<select>` elements. Several control accessible names remain hard-coded in English.
- The custom `Dialog` supports Escape and backdrop dismissal but does not move focus into the dialog, constrain tab focus, or restore focus on close.
- The seven-day chart is rendered on a `<canvas>` and has only an `aria-label`; the plotted daily values are not available as a text alternative. Its High/Low/Avg captions are hard-coded in English.
- The API response includes `rate.updated` and `fetchedAt`; `composeRatesResponse` currently assigns both the same response-generation timestamp. `useExchangeRate` ignores `fetchedAt` and stores a client receipt timestamp for refresh timing. `LastUpdated` labels a price “Cached” when `rate.updated` is over 35 minutes old. Per-source publication timestamps are not available for the market and Central Bank rates in the current response; gold and metals already carry their own “as of” dates.
- `package.json` defines no test script or browser test framework.

## Goals

### Phase 1 — Accessibility

- Associate calculator labels with their inputs and selects.
- Localize accessible names for the core controls and navigation.
- Make the custom dialog keyboard-usable with initial focus, focus containment, Escape behavior, and focus restoration.
- Provide both a concise textual chart summary and an accessible compact table of daily date/rate values.
- Preserve visible behavior and the existing monochrome design.

### Phase 2 — Mobile Usability

- Verify Home, Calculator, Chart, dialogs, and fixed navigation at narrow phone widths and common mobile viewport heights.
- Address observed clipping, overlap, difficult tap targets, or scroll obstruction with small responsive changes.
- Preserve the existing responsive layout and navigation model; do not redesign the app.

### Phase 3 — Rate Freshness and Sources

- Preserve the API-provided `fetchedAt` value in the client state/cache rather than replacing it with only the browser receipt time.
- Describe the age of the generated rate snapshot accurately; do not present `rate.updated` or `fetchedAt` as the publication time of individual sources.
- Keep source links discoverable, preserve the existing gold/metals “as of” dates, and ensure stale/cached wording reflects the snapshot timestamp.
- Retain the existing 35-minute age policy unless implementation evidence shows it is inconsistent with the API’s actual semantics; do not invent new market-rate guarantees.

## Non-goals

- Changing exchange-rate formulas, backend source selection, API response shape, or data providers.
- Redesigning the site’s visual identity, adding accent colors, or changing the three-view navigation.
- Claiming rates are guaranteed live or independently verified.
- Enabling the currently disabled chat assistant.

## Approaches

1. **Phased quality improvement across all three areas — selected.** Implement accessibility first, then verify/fix mobile usability, then improve freshness/source clarity. This gives each concern a focused validation pass while delivering the complete agreed scope.
2. **One combined cross-cutting pass.** Touch all areas in a single implementation batch. This could feel more cohesive but makes regressions harder to isolate across interaction, layout, and data-state changes.
3. **Separate projects.** Complete one area and defer the others. This minimizes each change but leaves the overall experience uneven and does not meet the user’s request to improve all three.

The user selected the phased approach. The chart alternative includes both a concise summary and a compact daily data table.

## Constraints and Design Decisions

- Retain React, TypeScript, Vite, existing translation dictionaries, current CSS variables, and existing data contracts where possible.
- Add only a small focused test setup if needed to exercise accessible interactions and timestamp interpretation; do not introduce a full end-to-end browser platform solely for this work.
- Use semantic HTML and native keyboard behavior where possible instead of adding accessibility dependencies.
- On mobile, verify behavior before changing styles; make only evidence-driven layout adjustments.
- Use localized wording for new visible or assistive text in Kurdish, Arabic, and English.
- Keep the API snapshot timestamp (`fetchedAt`) separate from the browser receipt timestamp; do not imply that either is a source publication timestamp.

## Validation

- Run the production Vite build.
- Add focused tests for dialog keyboard/focus behavior and freshness-state interpretation if an appropriate lightweight test setup is selected.
- Validate the chart summary/table content against the history data and preserve keyboard access to navigation, calculator, and dialogs.
- Check layout at 320px, 375px, tablet, and desktop widths, in both themes and all supported languages.
- Review the final diff to ensure backend calculations and unrelated native app files are unchanged.

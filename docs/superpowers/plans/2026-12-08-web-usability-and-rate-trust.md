# Web Usability and Rate Trust Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Improve the web app’s accessibility, small-screen usability, and transparency about the age and sources of its rate snapshot.

**Architecture:** Add a lightweight React/Vitest test setup and improve the existing components rather than replacing their design or navigation. Implement the work in the agreed order: accessible controls/dialog/chart, mobile verification and evidence-driven fixes, then explicit snapshot-age handling using the API’s `fetchedAt` timestamp.

**Tech Stack:** React 19, TypeScript, Vite 6, Vitest, React Testing Library, jsdom, existing translation dictionaries and CSS variables.

**Spec:** `docs/superpowers/specs/2026-12-08-web-usability-and-rate-trust-design.md`

## Global Constraints

- Retain React, TypeScript, Vite, existing translation dictionaries, current CSS variables, and existing data contracts where possible.
- Use semantic HTML and native keyboard behavior where possible instead of adding accessibility dependencies.
- On mobile, verify behavior before changing styles; make only evidence-driven layout adjustments.
- Use localized wording for new visible or assistive text in Kurdish, Arabic, and English.
- Keep the API snapshot timestamp (`fetchedAt`) separate from the browser receipt timestamp; do not imply that either is a source publication timestamp.
- Do not change exchange-rate formulas, backend source selection, API response shape, or data providers.
- Preserve the current three-view navigation and black-and-white visual identity.

## Review Focus

- **RTL and language switching:** All newly accessible labels and chart disclosures remain localized and usable after changing among Kurdish, Arabic, and English. Test the Calculator labels and navigation names with each translation.
- **Dialog keyboard use:** Focus enters the dialog, remains contained while tabbing, Escape closes it, and focus returns to the opener. Cover these transitions in the Dialog tests.
- **History cardinality:** Zero, one, and multiple history entries do not cause a crash or a misleading table/summary. Cover empty and one-entry cases in chart tests and verify the multi-row case.
- **Narrow/short viewports:** At 320×568 and 375×667, fixed header/navigation do not cover the active content or prevent dialog actions. Verify in the browser preview.
- **Snapshot age edge cases:** The existing 35-minute threshold, a missing legacy cached timestamp, an invalid server timestamp, and a future timestamp do not produce a false “fresh” claim. Cover age boundaries in freshness helper tests and cache migration in hook tests where feasible.

---

### Task 1: Establish Focused UI Tests and Label Calculator Controls

**Files:**
- Create: `vitest.config.ts`
- Create: `tests/setup.ts`
- Create: `components/Calculator.test.tsx`
- Create: `App.test.tsx`
- Modify: `package.json`
- Modify: `components/Calculator.tsx`
- Modify: `components/ThemeToggle.tsx`
- Modify: `components/LanguageSelector.tsx`
- Modify: `components/MarketTicker.tsx`
- Modify: `App.tsx`
- Modify: `types.ts`
- Modify: `translations.ts`

**Interfaces:**
- Consumes: Existing `Translation` dictionaries and `Calculator`, `ThemeToggle`, `LanguageSelector`, `MarketTicker`, and navigation components.
- Produces: `npm test` using Vitest/jsdom; all calculator controls have programmatic labels; the core refresh, theme, language, swap, ticker-region, scroll-to-top, and bottom-navigation accessible names come from localized translation keys.

- [ ] **Step 1: Add Vitest and Testing Library dependencies, test script, and config; write the calculator accessibility tests**

Add dev dependencies `vitest`, `jsdom`, `@testing-library/react`, `@testing-library/user-event`, and `@testing-library/jest-dom`. Configure a separate `vitest.config.ts` with the React plugin, jsdom, and `tests/setup.ts`. Add `"test": "vitest run"` to `package.json`.

In `components/Calculator.test.tsx`, add cases for each language:

```tsx
it.each(['ku', 'ar', 'en'] as const)('labels calculator controls in %s', (language) => {
  const t = translations[language];
  render(<Calculator rates={rates} t={t} onCurrencySelect={() => {}} />);
  expect(screen.getByRole('combobox', { name: t.from })).toBeInTheDocument();
  expect(screen.getByRole('combobox', { name: t.to })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: t.swapCurrencies })).toBeInTheDocument();
});
```

In `App.test.tsx`, render the app with its rates hook controlled and verify the localized navigation landmark and refresh control names in Kurdish, Arabic, and English. Add focused component checks for the theme toggle, language selector, and ticker region names. The custom language menu must remain usable by keyboard: opening it focuses the first item, ArrowUp/ArrowDown move between items, Escape closes it and restores focus to its trigger.

- [ ] **Step 2: Run the calculator tests and verify the expected failures**

Run: `npm test -- --reporter=verbose components/Calculator.test.tsx`

Expected: Vitest starts, then tests fail because the currency selectors lack associated labels, the localized control-name keys are absent, and the language menu does not yet support the specified keyboard behavior.

- [ ] **Step 3: Implement labels and localize core control names**

Associate the From/To `<label>` elements with stable select IDs. Add typed translation entries in `types.ts` and all three dictionaries in `translations.ts` for `swapCurrencies`, `refreshRates`, `switchToLightMode`, `switchToDarkMode`, `selectLanguage`, `scrollToTop`, `liveMarketPrices`, and `mainNavigation`.

Pass translations into `ThemeToggle`; use localized names for the refresh button, language selector, ticker region, scroll-to-top button, and bottom navigation landmark. Implement focus and ArrowUp/ArrowDown/Escape behavior for the existing language menu. Keep visible text and existing behavior unchanged.

- [ ] **Step 4: Run focused tests and production build**

Run: `npm test -- --reporter=verbose components/Calculator.test.tsx`

Expected: both tests pass.

Run: `npm run build`

Expected: Vite production build succeeds.

- [ ] **Step 5: Commit**

```bash
git add package.json package-lock.json vitest.config.ts tests/setup.ts components/Calculator.test.tsx App.test.tsx components/Calculator.tsx components/ThemeToggle.tsx components/LanguageSelector.tsx components/MarketTicker.tsx App.tsx types.ts translations.ts
git commit -m "feat: improve accessible web controls"
```

### Task 2: Make the Shared Dialog Keyboard-Accessible

**Files:**
- Create: `components/Dialog.test.tsx`
- Modify: `components/Dialog.tsx`

**Interfaces:**
- Consumes: Existing `Dialog` props and localized close-button copy.
- Produces: A shared modal that moves focus inside when opened, traps Tab/Shift+Tab among its focusable controls, closes on Escape, and restores focus to the previously focused element when closed.

- [ ] **Step 1: Write failing focus-management tests**

In `components/Dialog.test.tsx`, cover:

- Opening focuses the dialog (or its first focusable control).
- Tab from the last focusable control wraps to the first, and Shift+Tab from the first wraps to the last.
- Escape invokes `onClose`.
- Closing and unmounting restores focus to the trigger that was active before opening.

- [ ] **Step 2: Run the Dialog tests and verify the expected failures**

Run: `npm test -- --reporter=verbose components/Dialog.test.tsx`

Expected: current Escape behavior passes; focus entry, trapping, and restoration tests fail.

- [ ] **Step 3: Implement focus entry, containment, and restoration**

Use the existing dialog ref and a saved active-element ref. On open, focus the first appropriate dialog target; handle Tab and Shift+Tab at the focusable boundaries; on close/unmount restore focus only if the saved element remains connected. Preserve backdrop and Escape dismissal.

- [ ] **Step 4: Run Dialog tests and production build**

Run: `npm test -- --reporter=verbose components/Dialog.test.tsx`

Expected: all Dialog tests pass.

Run: `npm run build`

Expected: Vite production build succeeds.

- [ ] **Step 5: Commit**

```bash
git add components/Dialog.tsx components/Dialog.test.tsx
git commit -m "fix: manage keyboard focus in dialogs"
```

### Task 3: Provide an Accessible Chart Summary and Daily Table

**Files:**
- Create: `components/RateHistoryChart.test.tsx`
- Modify: `components/RateHistoryChart.tsx`
- Modify: `types.ts`
- Modify: `translations.ts`

**Interfaces:**
- Consumes: Existing `history: RateHistoryEntry[]` and chart statistics.
- Produces: A concise localized textual summary, localized High/Low/Average labels, and a keyboard-accessible disclosure containing a semantic table with every supplied date and rate.

- [ ] **Step 1: Write failing tests for chart summary and table**

Test a multi-entry history and assert that:

- The chart summary exposes its range and average.
- The accessible disclosure opens and contains the exact date/rate rows.
- Table column names and High/Low/Average captions use the active language.

Also test zero and one history entry: zero entries show the existing no-data state without chart/table statistics; one entry produces a one-row table without implying a multi-day trend or dividing by zero.

- [ ] **Step 2: Run the chart tests and verify the expected failures**

Run: `npm test -- --reporter=verbose components/RateHistoryChart.test.tsx`

Expected: tests fail because the component currently offers only a canvas and hard-coded English stat captions, without a textual summary or table.

- [ ] **Step 3: Implement the chart text alternative**

Add localized translation keys for chart summary, daily-data disclosure, date/rate columns, High, Low, and Average. Render a concise summary using the already calculated stats and a native `<details>/<summary>` disclosure with a semantic table derived from `processedData`. Preserve the existing canvas chart and tooltip interaction.

- [ ] **Step 4: Run chart tests and production build**

Run: `npm test -- --reporter=verbose components/RateHistoryChart.test.tsx`

Expected: all chart tests pass.

Run: `npm run build`

Expected: Vite production build succeeds.

- [ ] **Step 5: Commit**

```bash
git add components/RateHistoryChart.tsx components/RateHistoryChart.test.tsx types.ts translations.ts
git commit -m "feat: add accessible rate history data"
```

### Task 4: Verify and Refine Mobile Usability

**Files:**
- Inspect: `App.tsx`
- Inspect: `index.css`
- Modify only if reproduced: the relevant component or style source

**Interfaces:**
- Consumes: The three existing views, fixed header and bottom navigation, dialogs, and responsive CSS.
- Produces: Verified core flows at narrow phone, tablet, and desktop viewport sizes, with only reproduced clipping, overlap, undersized touch targets, or scroll obstruction corrected.

- [ ] **Step 1: Start the web app for responsive inspection**

Run: `npm run dev -- --host 0.0.0.0`

Expected: Vite serves the app and `/api/rates` responds through the existing development middleware.

- [ ] **Step 2: Inspect agreed viewports and flows**

Use the browser preview at 320×568, 375×667, 768×1024, and 1280×800. Check Home, Calculator, Chart, each shared dialog, language selection, dark/light themes, and all three languages. Verify no horizontal overflow, fixed controls do not obscure content/actions, and touch targets remain practical.

- [ ] **Step 3: If an issue reproduces, add a focused regression test before changing styles**

For each observed issue, capture the failing viewport or interaction in a focused test if the existing test setup can represent it. Otherwise record the exact viewport and visible failure for browser-based red/green verification.

- [ ] **Step 4: Make the smallest evidence-driven responsive correction and re-check**

Do not redesign the layout. If no defects reproduce, make no production-code change in this task and record the clean viewport verification.

- [ ] **Step 5: Commit only an actual responsive fix**

```bash
git add <only-the-responsive-files-and-tests-that-changed>
git commit -m "fix: improve mobile web layout"
```

Skip this commit when verification finds no required code change.

### Task 5: Clarify Rate Snapshot Freshness

**Files:**
- Create: `utils/rateFreshness.ts`
- Create: `utils/rateFreshness.test.ts`
- Modify: `hooks/useExchangeRate.ts`
- Modify: `components/LastUpdated.tsx`
- Modify: `types.ts`
- Modify: `translations.ts`
- Modify: `App.tsx`

**Interfaces:**
- Consumes: `RatesApiResponse.fetchedAt`, the existing rate cache and `rate.updated`, and the 35-minute existing age threshold.
- Produces: `snapshotFetchedAt` from `useExchangeRate`; a pure freshness helper `getSnapshotAgeMs(snapshotFetchedAt: string, now?: number): number | null` and `isSnapshotStale(snapshotFetchedAt: string, now?: number): boolean`; localized UI that accurately calls this the age of DinarLive’s generated snapshot, not an individual source’s publication time.

- [ ] **Step 1: Write failing freshness helper tests**

In `utils/rateFreshness.test.ts`, cover a timestamp just inside the 35-minute threshold, exactly at the threshold, just beyond it, invalid/missing input, and a future timestamp. Confirm stale is true only when age is greater than 35 minutes; invalid input is not reported as fresh.

- [ ] **Step 2: Run helper tests and verify expected failures**

Run: `npm test -- --reporter=verbose utils/rateFreshness.test.ts`

Expected: fail because the helper does not exist.

- [ ] **Step 3: Implement the pure snapshot-age helpers**

Implement `getSnapshotAgeMs` with finite timestamp validation and non-negative age. `isSnapshotStale` returns true when the age is invalid or greater than the existing 35-minute threshold; the UI separately uses a null age to render the localized unknown-age state.

- [ ] **Step 4: Add failing hook/cache tests for API timestamp preservation**

Test that the hook state and local cache preserve the exact API `fetchedAt` on success, that the existing `LAST_REFRESH_KEY` continues to use browser receipt time for cooldown/refresh timing, and that an older cache without a fetched-at key migrates from its cached `rate.updated` value.

- [ ] **Step 5: Run hook tests and verify expected failures**

Run: `npm test -- --reporter=verbose hooks/useExchangeRate.test.tsx`

Expected: fail because the hook does not yet expose or cache `fetchedAt`.

- [ ] **Step 6: Preserve API snapshot time through the hook and UI**

Add the `CACHED_FETCHED_AT_KEY` localStorage key and `snapshotFetchedAt` hook state. On a successful response, require a parseable `payload.fetchedAt` and preserve it exactly; malformed or missing timestamps follow the existing fetch failure path. Keep `LAST_REFRESH_KEY` unchanged for client refresh cooldown. For legacy cache entries, derive the initial snapshot time from cached `rate.updated` only when the new key is absent. Pass `snapshotFetchedAt` into `LastUpdated`.

Replace ambiguous “Cached” wording with localized snapshot-age wording and an “older snapshot” indication after the existing 35-minute threshold. If no valid timestamp is available, show a localized unknown-age state rather than a fresh state. Format dates using the active document language. Do not label the snapshot timestamp as a source publication time; retain existing source links and gold/metals as-of dates.

- [ ] **Step 7: Run focused freshness and hook tests**

Run: `npm test -- --reporter=verbose utils/rateFreshness.test.ts hooks/useExchangeRate.test.tsx`

Expected: all tests pass, including the 35-minute boundary and legacy-cache migration.

- [ ] **Step 8: Commit**

```bash
git add utils/rateFreshness.ts utils/rateFreshness.test.ts hooks/useExchangeRate.ts hooks/useExchangeRate.test.tsx components/LastUpdated.tsx types.ts translations.ts App.tsx
git commit -m "feat: clarify rate snapshot freshness"
```

### Task 6: Final Verification

**Files:**
- Verify all files changed by Tasks 1–5.

**Interfaces:**
- Consumes: Completed accessible controls, dialog focus management, chart alternative, responsive verification/fixes, and snapshot freshness UI.
- Produces: A passing full focused test suite and production build.

- [ ] **Step 1: Run the full test suite**

Run: `npm test`

Expected: all tests pass.

- [ ] **Step 2: Run the production build and diff checks**

Run: `npm run build` and `git diff --check`.

Expected: Vite production build succeeds and no whitespace errors are reported.

- [ ] **Step 3: Re-check localization and responsive behavior**

Repeat the critical keyboard and chart checks in Kurdish, Arabic, and English; repeat browser viewport checks at 320×568 and 375×667, including a dialog open.

- [ ] **Step 4: Review changed files**

Confirm no exchange calculations, backend source selection, API response shape, or unrelated native-app files changed.

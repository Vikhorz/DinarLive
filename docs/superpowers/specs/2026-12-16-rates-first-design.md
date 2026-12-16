# DinarLive rates-first redesign

## Intent and approaches

People opening DinarLive should see what 100 USD buys in Iraqi dinars and how recently the quote changed. The current large rotating title delays that answer on phones. The desktop bottom bar covers the scrolling ticker.

The selected rates-first approach places the local quote, emerald history graph, official comparison and regional prices together, with conversion immediately available on wide screens. A converter-first opening would shorten the path for a custom amount but push city comparisons down the page. Keeping the existing title and refreshing the colors alone would leave the repeated quote and scrolling in place.

## Layout

The following is the proposed English desktop order. Mirror the layout for Kurdish and Arabic, keeping currency codes and numbers legible and chart time chronological.

    DinarLive      Markets   Calculator   History       Language   Theme
    Market overview                       Updated time   Refresh   Share
    100 USD → IQD                 | Currency converter
    Market price and movement     | Amount and source currency
    Emerald history line          | Swap currencies
    Official rate and city quotes | Result and destination currency
    Other currencies              | Gold and metals
    About   Sources

On smaller screens, show the quote and official comparison immediately, then the short chart, regional quotes, conversion and lists. Keep the three existing destinations within reach using bottom navigation with safe-area clearance on phones. Put them in the header on desktop. Preserve the dedicated calculator and detailed history views. Share amount and selections between both calculator views. Start with 100 USD to IQD. Retain digit normalization and existing rounding rules. Keep the currency information, purchase calculation, gold details, sources, sharing and about dialogs accessible.

## Visual and motion decisions

Use a quiet cool background (#F5F8F8), white surfaces, ink (#102B2C), emerald (#007B60), and restrained gold (#996316) for metals. Use deep blue-green (#0C191B) and lighter foregrounds in dark mode. Use clear tabular figures, a modern Latin sans and Arabic-script typography with comfortable line height. Keep the dinar mark. Separate prices with aligned rows and fine rules. Remove the decorative grid, duplicate summary and rotating heading. Replace the running ticker with a compact, manually scrollable price strip retaining its quotes.

Introduce the chart with a single short reveal. Crossfade updates while keeping exact prices readable. Animate the swap icon once per action, give controls brief press feedback, and ease dialogs and page changes in about 150–250 ms. Under reduced motion, disable movement and smooth scrolling. Avoid repeated animations on countdown ticks or hovering static content.

## Constraints and verification

Keep the existing React app, data sources, API, cache, refresh intervals and rate calculations. Keep Kurdish as default, all three translations, both themes and existing preferences. Use actual available history only, up to seven observations. Omit the line when fewer than two points exist. Preserve history statistics and the accessible daily table. Show in-place loading placeholders, missing values, retry and cached-data warnings without hiding usable prices. Keep focus visible and preserve keyboard operation, dialog focus return and localized labels.

The implementer chooses exact breakpoints, typefaces, icons and styling techniques. Verify builds and automated tests, keyboard access, conversion and swaps, refresh and error states, graph behavior and responsive layouts in both directions and themes. Check that controls stay clear of content and long labels fit narrow screens. Leave backend changes and new financial features outside this redesign.

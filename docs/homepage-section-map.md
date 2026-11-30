# Homepage section map

[Webskitters Redesign — Home](https://www.figma.com/design/4KJc5F77BY49yzmxGomcWK/Webskitters-Redesign?node-id=345-10)

Use one DA section per row below. For each named block, the first table row is the block name, merged across the columns. A slash in a cell below separates paragraphs or other elements within that cell. Repeat item rows as needed. Use a separate **Section Metadata** table with `Style` set to the theme where the section needs one.

| Order | Figma section | EDS block | DA authoring structure |
| --- | --- | --- | --- |
| 1 | Digital Solutions hero and ratings · 345:1510, 348:1686 | `hero` (extend in a dedicated variant) and `rating-badges` | **Hero (brand)** — one row with heading, accented heading text, paragraph, and strong CTA in the text cell, with the background media or poster in the media cell. **Rating Badges** — one row per platform with its logo and rating together, plus an optional review link. |
| 2 | Awards and accreditation logo strip | `logo-strip` | **Logo Strip** — one row per logo. Put the image with descriptive alt text and an optional link in the same cell. |
| 3 | Expertise to transform business with Technology and Marketing · 345:313 | `stats-grid` plus default content | **Stats Grid** — one cell per card row with value and label together. Author the eyebrow, heading, and description as default content in the same section. |
| 4 | Our Services to Grow Your Brand · 345:156 | `service-selector` | Use default eyebrow, heading, and View All Services CTA. **Service Selector** — one row per service with heading, copy, and link in one cell and an optional image in another. The block displays the selected service image and derives the numbers from row order. |
| 5 | Build the Future With Our AI Intelligent Tech · 345:382 | `feature-split` | **Feature Split** — one row with media and optional supporting callouts in the first cell. Add eyebrow, heading, paragraph, capability list, and CTA in the second cell. |
| 6 | Remarkable Portfolio · 345:328 | `case-study-carousel` | Author the eyebrow, heading, and all-case-studies CTA as default content. **Case Study Carousel** — one row per entry, with image in one cell and heading, optional summary, and case-study link in the other. |
| 7 | What Our Client Says About Webskitters · 345:318 | `testimonial-carousel` | Author the section heading and intro as default content. **Testimonial Carousel** — one row per testimonial containing quote, customer name and role together, and an optional portrait in a second cell. Replace the placeholder quotes in Figma before authoring. |
| 8 | The ROI of Intelligence · 345:462 | `benefit-cards` | Default content supplies the eyebrow and heading above the block and a CTA below. **Benefit Cards** — one row per card with category icon and label, card heading, and description in one cell. The three Figma descriptions repeat and need final copy. |
| 9 | A Word From Atanu Sarkar · 345:456 | `feature-split` | **Feature Split (portrait)** — one row with the portrait in the first cell and eyebrow, heading, message paragraphs, and optional signature image in the second. |
| 10 | Our Tech Capabilities · 345:603 | `logo-strip` | Default content supplies the eyebrow and heading. **Logo Strip (grid)** — one row per technology with its logo and visible label in one cell. |
| 11 | Webskitters Global Presence · 345:728 | `locations-map` | Default content supplies the eyebrow and heading. **Locations Map** — one introductory row with the map image, then one row per region with a heading and a city list in one cell. Group development centers and international offices by heading. |
| 12 | Frequently Asked Questions · 345:680 | `accordion` | Default content supplies the eyebrow and heading. **Accordion (two-column)** — one row per entry with a question heading in the first cell and rich-text answer in the second. Supply approved answers for the six closed questions. |
| 13 | Let's Build Something Great Together / Ready to Get Started? · 345:1328 | `contact-panel` with the existing `widget` integration if compatible | **Contact Panel** — one row with heading, intro, trust stats, social links, and response-time copy together in the first cell. Put the form heading and form endpoint or widget URL in the second. Confirm the form integration and replace its placeholder intro before staging. |

The announcement, navigation, office addresses, operating-city lists, footer links, and legal row are authored in the global `/nav` and `/footer` fragments. The map above covers the homepage body between those fragments.

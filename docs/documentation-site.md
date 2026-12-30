# Should TwangLab have a separate documentation site?

**Decision on 30 December 2026 · Keep the guides on GitHub.** Both first-time reader simulations hit the same detour on the way to a full MP4. A direct link fixes that detour. A separate site would give us control over search and navigation, but our small prototype still missed two everyday search phrases.

[Current guides](README.md) · [Product roadmap](roadmap.md) · [Assessment scope](https://github.com/CambridgeMonorail/TwangLab/issues/118)

## Could a newcomer find the answer in two clicks?

Start at the top of the [repository README before these changes](https://github.com/CambridgeMonorail/TwangLab/tree/25642c159b101bab91ad90bd4b3addce3facad68) for each task. Allow scrolling. Count each link, including jumps within a page, and stop after two. Require the instructions themselves, including a full export command for the video task.

Two independent AI readers followed visible link labels in Markdown, one reading eight lines at a time. Neither had project context. These are proxies for first impressions. No human usability test was conducted.

| Task | Routes chosen by the readers | Outcome before the change |
| --- | --- | --- |
| Install and start the app | Both chose **Run the app locally**. One continued to **five-minute guide to your first loop**. | Both found install and launch commands. A fresh machine still needs the tool versions. |
| Repeat part of a recording at 75% | Both scrolled to **Loop a few bars**. | Both found Set A, Set B, Loop and Speed in one click. |
| Save a written lesson as a full video | Both chose **Make a lesson** then **Export a play-along**. | Both reached a recording section with only a preview command. The full command took a third click. |

The [installation section](../README.md#installation) now links directly to tool versions. In [Make a lesson](recording.md), **Export the full MP4** now leads straight to [the complete command](export-play-along.md#export-each-song). The recording section remains available for live capture. The practice link still needs scrolling, especially on phones. Readers may also confuse downloading a render chart with creating the final movie.

### Browser checks

In Playwright Chromium at 1440 × 900 and an emulated Pixel 5 at 393 × 727, all seven scripted routes below reached the expected instructions on GitHub at both widths. We followed the links and checked the destination content. These scripted checks establish which routes work. The reader exercise above tests which links newcomers might choose.

| Answer | Direct README link | Second click after **Documentation** |
| --- | --- | --- |
| Install and launch | Run the app locally | Set up the local app and play your first loop in five minutes |
| Set loop markers | Loop a few bars | Play a recording and loop a difficult passage |
| Render a lesson | Export an MP4 | Export a written study to MP4 |

The seventh route was **Make a lesson** → **offline export guide**. It worked when the tester knew to scroll past the tablet instructions. Both readers chose the earlier link instead.

## What a small site changes

We rendered the [setup](quick-start.md), [practice](practice.md) and [export](export-play-along.md) guides locally with the repository’s Markdown parser and GitHub heading slugger. Each page had a skip link, three navigation links and a labelled search box. A shared JavaScript file filtered heading sections by case-insensitive substring. Other guides linked back to GitHub. Nothing was deployed.

| Concern | GitHub Markdown | Static pilot |
| --- | --- | --- |
| Search | Browser Find covers one page. Repository search also surfaces source files and archived experiments. | Searching only the three guides found `pnpm serve`, `Set B` and `ffprobe`. “slow down” and “save a video” returned nothing. “Set B” ranked quick start above the practice guide. Try clearer wording and synonyms first. |
| Accessibility | On desktop, Tab from the library link followed by Enter opened the practice section. GitHub supplies the surrounding navigation. Guide authors still control headings, link labels and image descriptions. | At 390 px all three pages fit without page-level horizontal scrolling. Keyboard testing reached the main guide via the skip link and the second “Set B” result via Tab and Enter. Search needs JavaScript. Test screen readers, zoom and focus before rollout. |
| Maintenance | One edit on main goes through [the existing link checks](testing.md#check-documentation). | Keep Markdown as the sole source. Someone must maintain templates, index generation, route rewriting, build checks and deployment alongside the separately published lesson site. |
| Existing links | Current files and heading anchors keep working. | Keep the originals, map each published path and fragment, and test bookmarks. Give moved HTML pages a forwarding page with a visible fallback link. |
| Hosting | Reading guides on GitHub adds no traffic or files to our Pages site. | Search, HTML and images share the lesson site’s allowance if hosted under the same project. |

### Storage and transfer

The [gh-pages tree](https://github.com/CambridgeMonorail/TwangLab/tree/4c1115217fd977569dbecf4e74345b7ecf5177d5) contained 26 files totalling 443,999 bytes including workflow and support files. The deployed size and actual monthly traffic remain unmeasured.

| Pilot resource | Bytes on disk | Estimated transfer |
| --- | ---: | ---: |
| Three HTML files with inline styles | 19,126 | 7,812 |
| Shared search script and index | 13,378 | 5,216 |
| Setup screenshot | 76,308 | 76,308 |
| **Total** | **108,812** | **89,336** |

Transfer assumes gzip per text file, the original PNG and one fetch per resource. At 10,000 cold visits reading all three guides, that is about 0.89 GB per month before headers and retries. Actual transfer depends on caching and readership. The image alone outweighs the rest of the pilot. Keep recordings and videos external.

[GitHub Pages limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits) allow a 1 GB published site and set a soft 100 GB monthly transfer limit. Capacity looks adequate for this pilot. Recheck the actual build, traffic and planned lesson assets before publishing. This assessment adds zero bytes to Pages.

## When to reconsider

1. Retest the same tasks with five new guitarists, including phone and keyboard users. Record the first wrong turn, search terms and whether each person found the full answer in two clicks.
2. Reopen the site question if two or more people still miss the same task after a wording change, or repeated support requests reveal a need to search across guides.
3. Compare the same tasks on a pilot. Require at least four of five successes per task, improvement on the failing task, no new keyboard or screen-reader barriers, a named maintainer and a measured hosting budget.

If those conditions hold, scope migration in a separate issue. Start under `/TwangLab/docs/`, keep the lesson publisher intact and test [Start here](https://cambridgemonorail.github.io/TwangLab/lessons/start-here/index.html), [Leave Four Open](https://cambridgemonorail.github.io/TwangLab/lessons/leave-four-open/index.html) and [Half a Step From Home](https://cambridgemonorail.github.io/TwangLab/lessons/half-a-step-from-home/index.html) before and after deployment. Roll back only the docs subtree if links break.

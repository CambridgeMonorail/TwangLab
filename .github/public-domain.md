# TwangLab public address

Keep [the lesson library](https://cambridgemonorail.github.io/TwangLab/) on
GitHub Pages for now. Use this base for [search and sharing work](https://github.com/CambridgeMonorail/TwangLab/issues/32).
It has enforced HTTPS, a verified [Search Console property](google-visibility.md)
and no additional domain fee. Preserve the capital letters and trailing slash.

## Before publishing a lesson or other content

We publish from `gh-pages` on GitHub Pages. At the December 2026 review,
the site files totalled about 0.4 MB before CI files. Check the storage
estimate in each Lesson layout run and include proposed assets in the budget.
The estimate sums tracked files on this branch including CI files. It excludes
Git history and externally hosted media.

[GitHub Pages limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits)
include a 1 GB published site and a soft 100 GB monthly bandwidth limit.
Keep audio, exported movies and source recordings outside Git and Pages.
Embed hosted videos, optimise new images and estimate transfer at expected
traffic before adding large downloads. Recheck these limits before changing
how lessons are delivered.

## Options checked on 27 December 2026

| Candidate | Registry result | Annual renewal in USD | Brand fit |
| --- | --- | ---: | --- |
| [twanglab.com](https://rdap.verisign.com/com/v1/domain/twanglab.com) | No record | $11.81 | Exact brand, easy to say in a video, works internationally |
| [twanglab.co.uk](https://rdap.nominet.uk/uk/domain/twanglab.co.uk) | No record | $5.66 | Exact brand with a UK focus, longer to dictate |

Prefer the .com for a future international launch. “Twang” suggests guitar tone
and “Lab” suggests practice and experimentation. Keep “guitar lessons” in the
page titles and channel description so players can identify the subject.
This is a brand assessment, without trademark clearance.

Both registries returned 404. Recheck availability, premium status, taxes and
the renewal quote at checkout before committing funds. The figures above use
[Porkbun standard renewals](https://porkbun.com/products/domains/com).
No name has been reserved by this review.

## Before a future move

1. Confirm the owner, renewal budget and recovery contact. After registration,
   [verify the domain for the GitHub organisation](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/verifying-your-custom-domain-for-github-pages)
   and retain the verification record. Save the working Pages settings and DNS.
2. [Configure the project custom domain](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site)
   before pointing DNS. Verify the certificate, enforce HTTPS and choose one
   preferred host for apex and www. Avoid wildcard records.
3. Test the old HTTP and HTTPS homepage and all three lesson paths. Expect the
   same lesson at the new root with the project prefix removed, no loop and a
   final HTTPS 200. Open each of the eight bookmarks in
   [the redirect test](lesson-layout.spec.js) in a browser. For example,
   [Leave Four Open](https://cambridgemonorail.github.io/TwangLab/lessons/leave-four-open/index.html#MjjSE-QgpR0-130)
   must select the 75% guide at 2:10 and link to YouTube at 130 seconds.
   CI simulates a 301 locally. Repeat against real DNS before announcing a move.
4. Publish matching internal, canonical, social and sitemap URLs. Exclude
   chapter fragments from canonicals and the sitemap. Preserve fragments on
   share links. Inventory video descriptions and QR artwork, regenerate new
   codes and scan samples of old and new ones on phones. No QR assets,
   canonical tags or sitemap existed in the reviewed Pages tree at `35ff688`.
5. Keep the old Search Console property and verification file. Verify the new
   property, submit the new sitemap, inspect all four URLs and compare coverage
   and traffic across both properties. Record the date against the baseline.
6. If certificates, redirects or playback fail, stop publishing new links.
   Restore the saved DNS safely before removing the Pages binding to avoid
   dangling records. Restore the previous URL metadata and retest old links.

## Protect saved songs separately

The public lessons use no persistent first-party browser storage. Keep the
authoring app on its existing origin. Its [song library](https://github.com/CambridgeMonorail/TwangLab/blob/c2d15bbfe9d7f04dcdb6ebb63b800b25a2008199/apps/chord-overlay-maker/src/app/utils/songLibrary.ts)
uses IndexedDB database `twangerwang-library`, version 1, store `songs`.
A new origin cannot read those records directly.

Before moving the app, provide a versioned local export from the old origin.
Include media files, IDs, timestamps, analysis, corrections, beats, practice
loops and playback rates. Test import on the new origin with a disposable
library, including duplicate IDs, quota failure and cancellation. Validate
counts, media playback, edited charts and loops after a reload. Keep the old
origin accessible for export and rollback until users have confirmed recovery.
Never commit exports or silently upload a library.

## Pair a public guitar and bass lesson

Keep the original guitar slug and all its chapter fragments. Give the bass
lesson its own folder and share image. In `.github/publish.cjs` use the same
`song` key on both entries and a distinct `slug` for each. Set `instrument`
to `guitar` or `bass`. Use a thumbnail ID from that version's public videos.
Keep the instrument markers from an existing lesson template.

Only add a version with `visibility: "public"` after release approval. Keep
private drafts, unlisted IDs and held material out of the branch entirely.
A hidden link cannot protect a file on Pages.

Run `node .github/publish.cjs` to refresh the shelf, switch links, metadata
and sitemap. Use `--cards` for new share images. Preview at mobile and
desktop widths and check the storage estimate before merging. The first
public bass release also needs updated library intro and share copy.
The paired preview in `.github/lesson-layout.spec.js` uses text fixtures
in memory and never opens a recording.

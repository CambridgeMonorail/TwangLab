# Google visibility for TwangLab

Track results in [issue 29](https://github.com/CambridgeMonorail/TwangLab/issues/29).
Use the [URL-prefix property](https://search.google.com/search-console?resource_id=https%3A%2F%2Fcambridgemonorail.github.io%2FTwangLab%2F)
for `https://cambridgemonorail.github.io/TwangLab/`. Once verified by HTML file, keep that file
at the site root across deployments.

## Public baseline on 27 December 2026

| URL relative to the property | HTTP GET | Page heading |
| --- | --- | --- |
| [./](https://cambridgemonorail.github.io/TwangLab/) | 200 | Your guitar. A whole band. |
| [lessons/start-here/index.html](https://cambridgemonorail.github.io/TwangLab/lessons/start-here/index.html) | 200 | Start here |
| [lessons/half-a-step-from-home/index.html](https://cambridgemonorail.github.io/TwangLab/lessons/half-a-step-from-home/index.html) | 200 | Half a Step From Home |
| [lessons/leave-four-open/index.html](https://cambridgemonorail.github.io/TwangLab/lessons/leave-four-open/index.html) | 200 | Leave Four Open |

The four responses at revision `a88fc2f` had no robots meta tag,
X-Robots-Tag header or declared canonical. Preferred URLs and the sitemap
are tracked in [issue 32](https://github.com/CambridgeMonorail/TwangLab/issues/32).

The [host robots file](https://cambridgemonorail.github.io/robots.txt)
returned HTTP 404. [Google treats this as unrestricted crawling](https://developers.google.com/crawling/docs/robots-txt/robots-txt-spec).
A file under `/TwangLab/` cannot govern the host. A successful fetch alone
does not establish indexing.

## Repeat the inspection

After verification, inspect each linked URL without chapter fragments in
[URL Inspection](https://support.google.com/webmasters/answer/9012289).
Record the date, index verdict, reason, last crawl and Google-selected canonical
from the indexed report. Mark missing values unavailable. Run a live test and
check the rendered HTML for the title, heading and links to lessons or video
chapters. Record the source of each observation and any missing content.
Keep raw reports and account details private.

## Review after 28 complete days

In Performance → Search results, select Web and the first 28 complete days
after verification. Wait until reporting covers the final day. Exclude queries
matching the case-insensitive brand pattern `twang[ -]*lab` using the custom
regex exclusion. Record the dates, filtered impressions and clicks, and the
leading non-brand queries with both metrics. Record unavailable data separately
from measured zeros. Google may omit low-volume queries.

"""Bridge Pages PRs to GitHub's issue status sync. Main PRs use native linking."""

import json
import os
import re
import subprocess
from pathlib import Path


def references(body):
    """Only accept explicit standalone directives, never examples or prose."""
    result = {}
    fence = None
    for line in re.sub(r"<!--.*?(?:-->|$)", "", body or "", flags=re.S).splitlines():
        if fence:
            if re.fullmatch(r" {0,3}" + fence + r"\s*", line):
                fence = None
            continue
        block = re.match(r" {0,3}(`{3,}|~{3,})", line)
        if block:
            marker = block[1]
            fence = marker[0] + "{%d,}" % len(marker)
            continue
        match = re.fullmatch(r"(Closes|Fixes|Resolves|Refs) #([1-9][0-9]*)[ \t]*", line, re.I)
        if match:
            number = match[2]
            closes = match[1].lower() != "refs"
            if number in result and result[number] != closes:
                raise ValueError(f"Conflicting directives for #{number}")
            result[number] = closes
    return result


def api(path, *args):
    repo = os.environ["GITHUB_REPOSITORY"]
    return json.loads(subprocess.check_output(["gh", "api", f"repos/{repo}/{path}", *args]))


def sync(event):
    # Re-read the PR so an old event cannot undo a newer review or merge.
    pr = api(f"pulls/{event['number']}")
    repo = event["repository"]["full_name"]
    if pr["base"]["ref"] != "gh-pages" or (pr["head"]["repo"] or {}).get("full_name") != repo:
        return
    current = references(pr["body"])
    previous = references(event.get("changes", {}).get("body", {}).get("from"))
    for number in sorted(current.keys() | previous.keys()):
        issue = api(f"issues/{number}")
        if issue["state"] != "open" or "pull_request" in issue:
            continue
        status = (issue.get("status") or {}).get("name")
        if pr["merged"] and current.get(number):
            target = "Done"
        elif number in current and pr["state"] == "open" and not pr["draft"]:
            target = "In review"
        else:
            # Refs never closes an issue. Dropping a link or closing a PR
            # without merging releases it from review unless another PR needs it.
            if number not in current and status != "In review":
                continue
            if status == "In review" and another_review(pr["number"], number, repo):
                continue
            target = "In progress"
        if status == target:
            continue
        updated = api(f"issues/{number}", "--method", "PATCH", "-f", f"status={target}")
        if (updated.get("status") or {}).get("name") != target:
            raise RuntimeError(f"GitHub did not apply {target} to #{number}")
        print(f"#{number}: {status} -> {target}")


def another_review(pr_number, number, repo):
    pages = api("pulls?state=open&per_page=100", "--paginate", "--slurp")
    return any(
        other["number"] != pr_number and not other["draft"]
        and (other["head"]["repo"] or {}).get("full_name") == repo
        and other["base"]["ref"] in ("main", "gh-pages")
        and number in references(other["body"])
        for page in pages for other in page
    )


if __name__ == "__main__":
    sync(json.loads(Path(os.environ["GITHUB_EVENT_PATH"]).read_text()))

import unittest
from unittest.mock import patch

from pages_issue_status import references, sync


class PagesStatusTests(unittest.TestCase):
    def setUp(self):
        self.repo = {"full_name": "owner/site"}
        self.event = {"repository": self.repo, "number": 87}
        self.pr = dict(number=87, head={"repo": self.repo}, base={"ref": "gh-pages"},
                       draft=False, state="open", merged=False, body="Closes #26")
        self.issue = {"state": "open", "status": {"name": "In progress"}}
        self.others = []
        self.writes = []

    def request(self, path, *args):
        if path == "pulls/87":
            return self.pr
        if path.startswith("pulls?"):
            return [[], self.others]
        if not args:
            return self.issue
        self.assertEqual(args[:3], ("--method", "PATCH", "-f"))
        self.writes.append((path, args[3]))
        return {"status": {"name": args[3].removeprefix("status=")}}

    def run_sync(self, *expected):
        with patch("pages_issue_status.api", side_effect=self.request):
            sync(self.event)
        self.assertEqual(self.writes, list(expected))
        self.writes.clear()

    def test_ready_draft_review_and_merge(self):
        self.issue["status"] = None
        self.pr["draft"] = True
        self.run_sync(("issues/26", "status=In progress"))
        self.pr["draft"] = False
        self.run_sync(("issues/26", "status=In review"))
        self.pr.update(state="closed", merged=True, body="Closes #26\r\nRefs #27")
        self.run_sync(("issues/26", "status=Done"), ("issues/27", "status=In progress"))

    def test_no_premature_closure_or_reopening(self):
        self.issue["status"]["name"] = "In review"
        self.pr["state"] = "closed"
        self.run_sync(("issues/26", "status=In progress"))
        self.pr.update(merged=True, body="Refs #26")
        self.run_sync(("issues/26", "status=In progress"))
        self.issue["state"] = "closed"
        self.run_sync()

    def test_reverting_to_draft_and_failed_update(self):
        self.issue["status"]["name"] = "In review"
        self.pr["draft"] = True
        self.run_sync(("issues/26", "status=In progress"))
        with patch("pages_issue_status.api", side_effect=[self.pr, self.issue, [], {}]):
            with self.assertRaisesRegex(RuntimeError, "did not apply"):
                sync(self.event)

    def test_removed_reference_and_other_review(self):
        self.issue["status"]["name"] = "In review"
        self.others = [dict(self.pr, number=90)]
        self.event["changes"] = {"body": {"from": self.pr["body"]}}
        self.pr["body"] = ""
        self.run_sync()
        self.others.clear()
        self.run_sync(("issues/26", "status=In progress"))

    def test_ignore_main_forks_pr_numbers_and_unchanged_status(self):
        self.pr["base"]["ref"] = "main"
        self.run_sync()
        self.pr["base"]["ref"] = "gh-pages"
        self.pr["head"]["repo"] = {"full_name": "fork/site"}
        self.run_sync()
        self.pr["head"]["repo"] = self.repo
        self.issue["pull_request"] = {}
        self.run_sync()
        del self.issue["pull_request"]
        self.issue["status"]["name"] = "In review"
        self.run_sync()

    def test_ignore_examples_and_reject_ambiguous_closure(self):
        body = """Example closes #1
> Closes #2
<!--
Closes #3
-->
```md
Closes #4
```
Closes other/repo#5
    Closes #6
Closes #7
closes #7"""
        self.assertEqual(references(body), {"7": True})
        with self.assertRaises(ValueError):
            references("Refs #26\nCloses #26")

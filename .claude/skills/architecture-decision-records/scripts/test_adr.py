import tempfile
import unittest
from pathlib import Path

import adr


class AdrTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.dir = Path(self.tmp.name) / "docs" / "adr"

    def tearDown(self):
        self.tmp.cleanup()

    def test_next_number_empty_and_missing_dir(self):
        self.assertEqual(adr.next_number(self.dir), 1)

    def test_new_increments_and_never_overwrites(self):
        p1 = adr.cmd_new(self.dir, "Use PostgreSQL over MongoDB", "accepted", "2026-01-20")
        p2 = adr.cmd_new(self.dir, "Use PostgreSQL over MongoDB", "proposed", "2026-01-21")
        self.assertEqual(p1.name, "0001-use-postgresql-over-mongodb.md")
        self.assertEqual(p2.name, "0002-use-postgresql-over-mongodb.md")
        text = p1.read_text(encoding="utf-8")
        self.assertIn("# ADR-0001: Use PostgreSQL over MongoDB", text)
        self.assertIn("**Status**: accepted", text)
        self.assertIn("**Date**: 2026-01-20", text)

    def test_gaps_and_non_adr_files_ignored(self):
        self.dir.mkdir(parents=True)
        (self.dir / "0007-old.md").write_text("# ADR-0007: Old\n", encoding="utf-8")
        (self.dir / "template.md").write_text("x", encoding="utf-8")
        (self.dir / "README.md").write_text("x", encoding="utf-8")
        self.assertEqual(adr.next_number(self.dir), 8)

    def test_slugify_unicode_and_symbols(self):
        self.assertEqual(adr.slugify("Usar Árvore / REST > GraphQL!"), "usar-arvore-rest-graphql")
        self.assertEqual(adr.slugify("!!!"), "decision")

    def test_index_and_check(self):
        adr.cmd_new(self.dir, "Use Next.js", "accepted", "2026-01-15")
        self.assertEqual(adr.main(["index", "--dir", str(self.dir), "--check"]), 1)
        self.assertEqual(adr.main(["index", "--dir", str(self.dir)]), 0)
        self.assertEqual(adr.main(["index", "--dir", str(self.dir), "--check"]), 0)
        readme = (self.dir / "README.md").read_text(encoding="utf-8")
        self.assertIn("| [0001](0001-use-next-js.md) | Use Next.js | accepted | 2026-01-15 |", readme)


if __name__ == "__main__":
    unittest.main()

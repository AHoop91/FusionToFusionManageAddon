"""The Product Portfolio page is wired together by names, and a name that does not match fails only in a browser: the scripts the page loads, and
the elements its scripts ask for by id.

Run: python -m unittest discover -s tests -t .
"""

import re
import unittest
from pathlib import Path

PAGE = Path(__file__).resolve().parent.parent / "src" / "ui" / "web" / "products"
HTML = (PAGE / "index.html").read_text(encoding="utf-8")
SCRIPTS = sorted((PAGE / "js").glob("*.js"))


class PageWiringTests(unittest.TestCase):
    def test_every_script_the_page_loads_is_there_and_every_script_of_the_page_is_loaded(self):
        loaded = {(PAGE / src).resolve() for src in re.findall(r'<script src="([^"]+)"', HTML)}
        self.assertEqual([str(path) for path in sorted(loaded) if not path.is_file()], [], "scripts the page loads that are not there")
        self.assertEqual([path.name for path in SCRIPTS if path.resolve() not in loaded], [], "scripts in js/ that the page does not load")

    def test_every_element_the_scripts_ask_for_by_id_is_in_the_page(self):
        ids = set(re.findall(r'\bid="([^"]+)"', HTML))
        asked = {}
        for script in SCRIPTS:
            for found in re.findall(r"\$\(\s*'([^']+)'\s*\)", script.read_text(encoding="utf-8")):   # a literal id: one built from parts is not asked here
                asked.setdefault(found, script.name)
        self.assertEqual({found: script for found, script in asked.items() if found not in ids}, {}, "ids the scripts ask for that the page does not have")


if __name__ == "__main__":
    unittest.main()

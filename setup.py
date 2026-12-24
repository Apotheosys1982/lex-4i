"""Keep the original CLI preflight available in standalone installations."""
from pathlib import Path
from setuptools import setup
from setuptools.command.build_py import build_py

class BuildWithBoundaries(build_py):
    def run(self):
        super().run()
        for name in ("README.md", "docs/LEGAL_ADVICE_BOUNDARY.md", "docs/HUMAN_REVIEW_BOUNDARIES.md"):
            dest = Path(self.build_lib) / "lex_4i" / "boundaries" / name
            dest.parent.mkdir(parents=True, exist_ok=True)
            self.copy_file(name, str(dest))

setup(cmdclass={"build_py": BuildWithBoundaries})

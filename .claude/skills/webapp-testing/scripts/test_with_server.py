"""Tests for with_server.py. Run: python -m unittest discover -s scripts -p "test_*.py" """

import os
import socket
import sys
import unittest

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import with_server  # noqa: E402


def free_port():
    with socket.socket() as s:
        s.bind(("localhost", 0))
        return s.getsockname()[1]


PY = f'"{sys.executable}"'


class WithServerTests(unittest.TestCase):
    def test_runs_command_and_returns_its_exit_code(self):
        port = free_port()
        server = f"{PY} -m http.server {port} --bind localhost"
        probe = [sys.executable, "-c",
                 f"import urllib.request,sys; sys.exit(0 if urllib.request.urlopen('http://localhost:{port}/').status == 200 else 5)"]
        self.assertEqual(with_server.main(["--server", server, "--port", str(port), "--"] + probe), 0)
        # Server stopped afterwards
        self.assertFalse(with_server.port_open("localhost", port))

    def test_propagates_failing_exit_code(self):
        port = free_port()
        server = f"{PY} -m http.server {port} --bind localhost"
        code = with_server.main(["--server", server, "--port", str(port), "--",
                                 sys.executable, "-c", "import sys; sys.exit(7)"])
        self.assertEqual(code, 7)

    def test_server_that_dies_fails_fast(self):
        port = free_port()
        code = with_server.main(["--server", f"{PY} -c \"import sys; sys.exit(3)\"", "--port", str(port),
                                 "--timeout", "20", "--", sys.executable, "-c", "pass"])
        self.assertEqual(code, 1)

    def test_mismatched_server_and_port_counts(self):
        code = with_server.main(["--server", "a", "--server", "b", "--port", "1", "--", "x"])
        self.assertEqual(code, 1)

    def test_missing_command(self):
        self.assertEqual(with_server.main(["--server", "a", "--port", "1"]), 1)

    def test_busy_port_without_reuse_fails_and_with_reuse_runs(self):
        with socket.socket() as s:
            s.bind(("localhost", 0))
            s.listen()
            port = s.getsockname()[1]
            base = ["--server", f"{PY} -c pass", "--port", str(port)]
            self.assertEqual(with_server.main(base + ["--", sys.executable, "-c", "pass"]), 1)
            self.assertEqual(with_server.main(base + ["--reuse", "--", sys.executable, "-c", "pass"]), 0)


if __name__ == "__main__":
    unittest.main()

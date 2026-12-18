#!/usr/bin/env python
"""
Start one or more servers, wait until each one accepts TCP connections, run a
command, then stop every server (and its child processes). Standard library only;
works on Windows, macOS and Linux.

Usage:
    # Single server
    python scripts/with_server.py --server "npm run dev" --port 5173 -- python automation.py
    python scripts/with_server.py --server "npm start" --port 3000 -- python test.py

    # Multiple servers (started in order; each must be ready before the next starts)
    python scripts/with_server.py \
      --server "cd backend && python server.py" --port 3000 \
      --server "cd frontend && npm run dev" --port 5173 \
      -- python test.py

    # Reuse a server that is already running instead of failing
    python scripts/with_server.py --server "npm run dev" --port 5173 --reuse -- python test.py

Exit code: the command's exit code; 1 on setup errors (bad arguments, server died,
server not ready within --timeout); 2 for argparse usage errors.
"""

import argparse
import os
import signal
import socket
import subprocess
import sys
import tempfile
import time


def port_open(host, port):
    """True if something accepts a TCP connection on host:port right now."""
    try:
        with socket.create_connection((host, port), timeout=1):
            return True
    except OSError:
        return False


def wait_ready(host, port, timeout, process=None, interval=0.5):
    """Poll host:port until it accepts connections.

    Returns "ready", "timeout", or "exited" (the server process died first, so
    waiting longer is pointless)."""
    deadline = time.monotonic() + timeout
    while time.monotonic() < deadline:
        if port_open(host, port):
            return "ready"
        if process is not None and process.poll() is not None:
            return "exited"
        time.sleep(interval)
    return "timeout"


def start_server(cmd, log_file):
    """Start cmd in a shell (so `cd x && y` works) in its own process group."""
    kwargs = dict(shell=True, stdout=log_file, stderr=subprocess.STDOUT, stdin=subprocess.DEVNULL)
    if os.name == "nt":
        kwargs["creationflags"] = subprocess.CREATE_NEW_PROCESS_GROUP
    else:
        kwargs["start_new_session"] = True
    return subprocess.Popen(cmd, **kwargs)


def stop_server(process, grace=5):
    """Stop the shell and everything it spawned (npm -> node -> vite, etc.)."""
    if process.poll() is not None:
        return
    if os.name == "nt":
        # taskkill /T kills the whole tree; terminate() alone would orphan node.exe.
        subprocess.run(["taskkill", "/PID", str(process.pid), "/T", "/F"],
                       stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        try:
            process.wait(timeout=grace)
        except subprocess.TimeoutExpired:
            process.kill()
            process.wait()
        return
    try:
        os.killpg(process.pid, signal.SIGTERM)
    except (ProcessLookupError, PermissionError):
        process.terminate()
    try:
        process.wait(timeout=grace)
    except subprocess.TimeoutExpired:
        try:
            os.killpg(process.pid, signal.SIGKILL)
        except (ProcessLookupError, PermissionError):
            process.kill()
        process.wait()


def tail(path, lines=20):
    try:
        with open(path, "r", encoding="utf-8", errors="replace") as fh:
            return "".join(fh.readlines()[-lines:])
    except OSError:
        return ""


def parse_args(argv):
    parser = argparse.ArgumentParser(
        description="Run a command with one or more servers started and ready; stop them afterwards.")
    parser.add_argument("--server", action="append", dest="servers", required=True,
                        help="Server command (repeatable; runs in a shell, so 'cd dir && cmd' works)")
    parser.add_argument("--port", action="append", dest="ports", type=int, required=True,
                        help="Port for each server, in the same order as --server")
    parser.add_argument("--host", default="localhost", help="Host to probe for readiness (default: localhost)")
    parser.add_argument("--timeout", type=int, default=30, help="Seconds to wait for each server (default: 30)")
    parser.add_argument("--reuse", action="store_true",
                        help="If a port is already open, use that server instead of starting a new one")
    parser.add_argument("--log-dir", default=None,
                        help="Directory for server logs (default: a temp dir; path printed on start)")
    parser.add_argument("command", nargs=argparse.REMAINDER, help="Command to run after the servers are ready")
    args = parser.parse_args(argv)
    if args.command and args.command[0] == "--":
        args.command = args.command[1:]
    return args


def main(argv=None):
    args = parse_args(sys.argv[1:] if argv is None else argv)

    if not args.command:
        print("Error: no command specified to run (put it after --)", file=sys.stderr)
        return 1
    if len(args.servers) != len(args.ports):
        print("Error: the number of --server and --port arguments must match", file=sys.stderr)
        return 1

    log_dir = args.log_dir or tempfile.mkdtemp(prefix="with_server-")
    os.makedirs(log_dir, exist_ok=True)

    started = []  # (process, log_handle)
    try:
        for i, (cmd, port) in enumerate(zip(args.servers, args.ports), start=1):
            if port_open(args.host, port):
                if args.reuse:
                    print(f"Port {port} already open; reusing the running server (--reuse)")
                    continue
                print(f"Error: port {port} is already in use. Stop that process or pass --reuse.",
                      file=sys.stderr)
                return 1

            log_path = os.path.join(log_dir, f"server-{i}-port-{port}.log")
            log_handle = open(log_path, "wb")
            print(f"Starting server {i}/{len(args.servers)}: {cmd}  (log: {log_path})")
            process = start_server(cmd, log_handle)
            started.append((process, log_handle))

            print(f"Waiting for {args.host}:{port} (up to {args.timeout}s)...")
            state = wait_ready(args.host, port, args.timeout, process)
            if state != "ready":
                reason = (f"exited with code {process.returncode} before opening the port"
                          if state == "exited" else f"did not open port {port} within {args.timeout}s")
                log_handle.flush()
                print(f"Error: server {i} {reason}. Last log lines:\n{tail(log_path)}", file=sys.stderr)
                return 1
            print(f"Server ready on port {port}")

        print(f"\nAll {len(args.servers)} server(s) ready")
        print(f"Running: {' '.join(args.command)}\n")
        sys.stdout.flush()
        return subprocess.run(args.command).returncode
    finally:
        if started:
            print(f"\nStopping {len(started)} server(s)...")
        for i, (process, log_handle) in enumerate(started, start=1):
            stop_server(process)
            log_handle.close()
            print(f"Server {i} stopped")
        if started:
            print("All servers stopped")


if __name__ == "__main__":
    sys.exit(main())

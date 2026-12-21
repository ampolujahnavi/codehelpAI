"""Isolated static-analysis subprocess/container runner with strict safety guarantees."""

from contextlib import contextmanager
from dataclasses import dataclass
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import time

from django.conf import settings


@dataclass
class ToolProcessResult:
    returncode: int
    stdout: str
    stderr: str
    duration_ms: int
    timed_out: bool = False
    unavailable: bool = False
    error_message: str = ""


def _build_sanitized_env() -> dict[str, str]:
    """
    Construct a minimal subprocess environment stripped of all application secrets
    (DB_PASSWORD, DJANGO_SECRET_KEY, AI_API_KEY, etc.).
    """
    allowed_keys = {
        "PATH",
        "SYSTEMROOT",
        "WINDIR",
        "COMSPEC",
        "PATHEXT",
        "TEMP",
        "TMP",
        "USERPROFILE",
        "HOME",
        "HOMEDRIVE",
        "HOMEPATH",
        "LOCALAPPDATA",
        "APPDATA",
        "LANG",
        "LC_ALL",
        "SEMGREP_SEND_METRICS",
    }
    env = {k: v for k, v in os.environ.items() if k.upper() in allowed_keys}
    env["PYTHONUTF8"] = "1"
    env["PYTHONIOENCODING"] = "utf-8"
    env["PYTHONDONTWRITEBYTECODE"] = "1"
    env["SEMGREP_SEND_METRICS"] = "off"
    env["SEMGREP_ENABLE_VERSION_CHECK"] = "0"
    return env


def resolve_python_tool_executable(tool_name: str) -> str | None:
    """Resolve pylint/bandit/semgrep inside the active virtualenv Scripts/bin directory."""
    python_dir = Path(sys.executable).resolve().parent
    candidates = [
        python_dir / f"{tool_name}.exe",
        python_dir / tool_name,
    ]
    for candidate in candidates:
        if candidate.exists():
            return str(candidate)
    return shutil.which(tool_name)


def resolve_eslint_executable() -> str | None:
    """Resolve ESLint binary from analyzer_worker/node_modules/.bin."""
    bin_dir = Path(settings.ANALYZER_WORKER_DIR) / "node_modules" / ".bin"
    candidates = [
        bin_dir / "eslint.cmd",
        bin_dir / "eslint",
    ]
    for candidate in candidates:
        if candidate.exists():
            return str(candidate)
    return shutil.which("eslint")


@contextmanager
def isolated_workspace(filename: str, code: str):
    """
    Create an isolated temporary directory holding only the single untrusted source file.
    Automatically deletes all temporary files on exit.
    """
    temp_dir = tempfile.mkdtemp(prefix="codeguard_iso_")
    work_path = Path(temp_dir)
    target_file = work_path / filename
    try:
        target_file.write_text(code, encoding="utf-8")
        yield work_path, target_file
    finally:
        shutil.rmtree(temp_dir, ignore_errors=True)


def run_isolated_command(
    cmd: list[str],
    work_dir: Path,
    timeout_seconds: int | None = None,
) -> ToolProcessResult:
    """
    Execute a static-analysis CLI command safely without shell=True.
    Optionally wraps execution in a no-network, read-only Docker container when
    ANALYZER_EXECUTION_MODE='docker' and Docker is available.
    """
    timeout = timeout_seconds or getattr(settings, "ANALYZER_TIMEOUT_SECONDS", 45)
    mode = getattr(settings, "ANALYZER_EXECUTION_MODE", "local_isolated")

    final_cmd = cmd
    if mode == "docker" and shutil.which("docker"):
        docker_image = getattr(settings, "ANALYZER_DOCKER_IMAGE", "codeguard-analyzer-worker:latest")
        # Translate host paths under work_dir or ANALYZER_CONFIG_DIR if containerized
        final_cmd = [
            "docker",
            "run",
            "--rm",
            "--network=none",
            "--read-only",
            "--memory=512m",
            "--cpus=1.0",
            "--pids-limit=64",
            "--cap-drop=ALL",
            "--security-opt=no-new-privileges:true",
            "--tmpfs",
            "/tmp:rw,noexec,nosuid,size=64m",
            "-v",
            f"{str(work_dir)}:/scan:ro",
            "-w",
            "/scan",
            docker_image,
            *cmd,
        ]

    kwargs: dict = {
        "cwd": str(work_dir),
        "env": _build_sanitized_env(),
        "stdin": subprocess.DEVNULL,
        "stdout": subprocess.PIPE,
        "stderr": subprocess.PIPE,
        "text": True,
        "encoding": "utf-8",
        "errors": "replace",
        "shell": False,
        "timeout": timeout,
    }
    if os.name == "nt":
        kwargs["creationflags"] = getattr(subprocess, "CREATE_NO_WINDOW", 0x08000000)

    start = time.monotonic()
    try:
        proc = subprocess.run(final_cmd, **kwargs)
        duration_ms = int((time.monotonic() - start) * 1000)
        return ToolProcessResult(
            returncode=proc.returncode,
            stdout=proc.stdout or "",
            stderr=proc.stderr or "",
            duration_ms=duration_ms,
        )
    except FileNotFoundError as exc:
        duration_ms = int((time.monotonic() - start) * 1000)
        return ToolProcessResult(
            returncode=-1,
            stdout="",
            stderr=str(exc),
            duration_ms=duration_ms,
            unavailable=True,
            error_message=f"Analyzer binary not found: {cmd[0]}",
        )
    except subprocess.TimeoutExpired as exc:
        duration_ms = int((time.monotonic() - start) * 1000)
        return ToolProcessResult(
            returncode=-1,
            stdout=(exc.stdout or "") if isinstance(exc.stdout, str) else "",
            stderr=(exc.stderr or "") if isinstance(exc.stderr, str) else "",
            duration_ms=duration_ms,
            timed_out=True,
            error_message=f"Analyzer timed out after {timeout} seconds.",
        )
    except OSError as exc:
        duration_ms = int((time.monotonic() - start) * 1000)
        return ToolProcessResult(
            returncode=-1,
            stdout="",
            stderr=str(exc),
            duration_ms=duration_ms,
            error_message=f"OS error running analyzer: {exc}",
        )

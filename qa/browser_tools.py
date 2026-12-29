"""Project-local Playwright and Chromium for the Studio browser checks."""
import os
import sys
import sysconfig
from contextlib import contextmanager
from importlib.util import find_spec
from pathlib import Path
from subprocess import PIPE, Popen, run
from tempfile import TemporaryDirectory
from urllib.request import urlretrieve

# WSL and Windows may share a checkout but need different native packages.
platform_id = f"{sysconfig.get_platform()}-py{sys.version_info.major}{sys.version_info.minor}"
root = Path(os.environ.get("PIXEL_STUDIO_BROWSER_ROOT",
                           Path(__file__).resolve().parent / ".browser-tools" / platform_id))
packages = root / "python"
browsers = root / "browsers"
playwright_version = "1.65.3"


@contextmanager
def studio_server(*, isolated=False):
    if not isolated and os.environ.get("STUDIO_URL"):
        yield os.environ["STUDIO_URL"].rstrip("/")
        return
    with Popen(["node", "tools/start.cjs"], env={**os.environ, "HOST": "127.0.0.1", "PORT": "0"},
               stdout=PIPE, text=True) as server:
        try:
            line = server.stdout.readline().strip()
            if not line.startswith("Pixel VFX Studio: http://"):
                raise RuntimeError("Studio HTTP server failed to start")
            yield line.split(": ", 1)[1].rstrip("/")
        finally:
            if server.poll() is None:
                server.terminate()


def install():
    root.mkdir(parents=True, exist_ok=True)
    with TemporaryDirectory(dir=root) as temporary:
        pip = [sys.executable, "-m", "pip"]
        if find_spec("pip") is None:
            # Minimal WSL installations can ship without pip or ensurepip.
            bootstrap = Path(temporary) / "pip.pyz"
            urlretrieve("https://bootstrap.pypa.io/pip/pip.pyz", bootstrap)
            pip = [sys.executable, str(bootstrap)]
        run([*pip, "--isolated", "--disable-pip-version-check", "install",
             "--no-cache-dir", "--upgrade", "--only-binary=:all:", "--target", str(packages),
             f"playwright=={playwright_version}"], check=True)
    env = {**os.environ, "PYTHONPATH": str(packages), "PLAYWRIGHT_BROWSERS_PATH": str(browsers)}
    run([sys.executable, "-m", "playwright", "install", "--only-shell", "chromium"], env=env, check=True)
    print(f"브라우저 테스트 설치 폴더: {root}")


def finished_card(page, effect):
    """The card of a finished effect in the library of VFX 제작: its list open and searched for this one."""
    page.click("#tab-effects")
    page.fill("#finished-query", effect)
    return f'#finished-results [data-id="{effect}"]'


def add_finished(page, effect):
    """Puts a finished effect in as it is, with the ＋ of its card."""
    finished_card(page, effect)
    page.click(f'#finished-results [data-add="{effect}"]')


@contextmanager
def chromium(system_default=None):
    if (packages / "playwright").is_dir():
        sys.path.insert(0, str(packages))
        os.environ["PLAYWRIGHT_BROWSERS_PATH"] = str(browsers)
        system_default = None
    try:
        from playwright.sync_api import sync_playwright
    except ModuleNotFoundError as error:
        if error.name != "playwright":
            raise
        raise SystemExit("먼저 npm run setup:browser 명령을 실행하세요.") from error
    with sync_playwright() as driver:
        with driver.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH") or system_default) as browser:
            yield browser


if __name__ == "__main__":
    install()

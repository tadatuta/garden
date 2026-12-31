"""Build and launch the garden trial using a local installation of Unreal Engine."""
import argparse
import csv
import os
from pathlib import Path
import subprocess
import sys

root = Path(__file__).resolve().parent
project = root / "Garden.uproject"
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("engine", nargs="?", default=os.getenv("UE_ROOT"), help="UE 5.9 root containing Engine/ (or set UE_ROOT)")
parser.add_argument("--benchmark", action="store_true", help="Run at 60 Hz, validate and save the trajectory")
parser.add_argument("--decline", action="store_true", help="Withdraw the receiving hand")
parser.add_argument("--skip-build", action="store_true", help="Reuse an existing GardenEditor build")
args = parser.parse_args()
if not args.engine:
    parser.error("Provide the path to UE 5.9 or set UE_ROOT")
engine = Path(args.engine).expanduser().resolve() / "Engine"
platform = {"linux": "Linux", "darwin": "Mac", "win32": "Win64"}[sys.platform]
windows = platform == "Win64"
batch = engine / "Build/BatchFiles"
build = batch / ("Build.bat" if windows else platform + "/Build.sh")
bin_dir = engine / "Binaries" / platform
editor = bin_dir / ("UnrealEditor.exe" if windows else "UnrealEditor")
if platform == "Mac":
    editor = bin_dir / "UnrealEditor.app/Contents/MacOS/UnrealEditor"
if not editor.is_file():
    parser.error("Editor not found at " + str(editor))
if not (root / "Content/Study/transfer.bin").is_file():
    parser.error("Use the extracted Garden project with its Content/Study/transfer.bin")


def run(*command):
    subprocess.run([str(s) for s in command], cwd=root, check=True)


if not args.skip_build:
    run(build, "GardenEditor", platform, "Development", "-Project=" + str(project), "-WaitMutex")
if not (root / "Content/Study/M_Garden.uasset").is_file():
    cmd = bin_dir / "UnrealEditor-Cmd.exe" if windows else editor
    run(cmd, project, "-run=pythonscript", "-script=" + str(root / "Content/Python/init_unreal.py"),
        "-unattended", "-nullrhi", "-nop4")
    if not (root / "Content/Study/M_Garden.uasset").is_file():
        raise SystemExit("Material creation failed. See Saved/Logs/Garden.log")
flags = ["-GardenDecline"] if args.decline else []
if args.benchmark:
    flags += ["-GardenBenchmark", "-unattended"]
    report = root / "Saved" / ("GardenDecline.csv" if args.decline else "GardenTrial.csv")
    previous = report.stat().st_mtime_ns if report.exists() else None
run(editor, project, "-game", "-windowed", "-ResX=1184", "-ResY=800", "-nop4", *flags)
if args.benchmark:
    if not report.exists() or report.stat().st_mtime_ns == previous:
        raise SystemExit("No new trajectory. See Saved/Logs/Garden.log")
    with report.open(encoding="utf-8-sig", newline="") as stream:
        rows = list(csv.DictReader(stream))
    if len(rows) != 571 or any(int(r["step"]) != i or r["engine"] != "Chaos" for i, r in enumerate(rows)):
        raise SystemExit("Incomplete trajectory. See " + str(report))
    hit = int(rows[-1]["impact"])
    if (hit != 0 if args.decline else not 420 <= hit <= 570):
        raise SystemExit("Unexpected contact. See " + str(report))
    for i, row in enumerate(rows):
        owner = ("carrier" if args.decline or i < 219 else "visitor" if i < 420
                 else "falling" if i < hit else "landed")
        if row["owner"] != owner or int(row["refused"]) != int(args.decline):
            raise SystemExit("Unexpected owner on step " + str(i))
    print(report)

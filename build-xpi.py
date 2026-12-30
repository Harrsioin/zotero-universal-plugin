"""只打包运行文件，逐文件核验包内数据；不包含测试、文献或个人配置。
默认在构建并校验完成后，自动提交源码与最新 XPI，并推送 main 分支与 v<版本> 标签，
由 GitHub Actions 自动在仓库右侧 Releases 发布对应发行版与版本介绍（传 --no-push 可跳过推送）。
"""
from pathlib import Path
import argparse
import hashlib
import json
import re
import shutil
import subprocess
import zipfile

REMOTE_URL = 'https://github.com/Harrsioin/zotero-universal-plugin.git'


def run_git(root: Path, *args: str, check: bool = True):
    return subprocess.run(
        ['git', *args],
        cwd=str(root),
        text=True,
        capture_output=True,
        encoding='utf-8',
        errors='replace',
        check=check,
    )


def extract_release_notes(root: Path, version: str) -> str:
    for name in ('CHANGELOG.md', 'README.md'):
        p = root / name
        if not p.exists():
            continue
        text = p.read_text(encoding='utf-8')
        m = re.search(rf'(?ms)^##\s+v?{re.escape(version)}\b[^\n]*\n(.*?)(?=^##\s+|\Z)', text)
        if m:
            return m.group(1).strip()
    return f'Zotero 万能插件 v{version}'


def sync_to_remote(root: Path, version: str, output: Path, latest: Path) -> dict:
    if not (root / '.git').exists():
        return {'pushed': False, 'reason': 'not_a_git_repo'}
    remote = run_git(root, 'remote', 'get-url', 'origin', check=False)
    if remote.returncode != 0 or not remote.stdout.strip():
        return {'pushed': False, 'reason': 'no_origin_remote'}
    branch_res = run_git(root, 'rev-parse', '--abbrev-ref', 'HEAD', check=False)
    branch = (branch_res.stdout.strip() if branch_res.returncode == 0 else '') or 'main'

    run_git(root, 'add', '-A')
    run_git(root, 'add', '-f', output.relative_to(root).as_posix(), latest.relative_to(root).as_posix())
    diff = run_git(root, 'diff', '--cached', '--quiet', check=False)
    committed = False
    if diff.returncode != 0:
        run_git(root, 'commit', '-m', f'release: zotero-universal-plugin v{version}')
        committed = True

    tag = f'v{version}'
    notes = extract_release_notes(root, version)
    tag_msg = f'Zotero 万能插件 {tag}\n\n{notes}'
    run_git(root, 'tag', '-fa', tag, '-m', tag_msg)

    push = run_git(root, 'push', '-u', 'origin', branch, check=False)
    if push.returncode != 0:
        return {
            'pushed': False,
            'committed': committed,
            'tag': tag,
            'branch': branch,
            'remote': remote.stdout.strip(),
            'error': (push.stderr or push.stdout).strip(),
        }

    push_tag = run_git(root, 'push', '--force', 'origin', f'refs/tags/{tag}', check=False)
    if push_tag.returncode != 0:
        return {
            'pushed': False,
            'committed': committed,
            'tag': tag,
            'branch': branch,
            'remote': remote.stdout.strip(),
            'error': (push_tag.stderr or push_tag.stdout).strip(),
        }

    return {
        'pushed': True,
        'committed': committed,
        'tag': tag,
        'branch': branch,
        'remote': remote.stdout.strip(),
    }


def main():
    parser = argparse.ArgumentParser(description='构建并校验 Zotero 万能插件 XPI，并自动推送分支与发行版标签')
    parser.add_argument('--no-push', action='store_true', help='仅本地构建与校验，不执行 Git 提交和推送')
    args = parser.parse_args()

    root = Path(__file__).resolve().parent
    version = json.loads((root / 'manifest.json').read_text(encoding='utf-8'))['version']
    files = [root / 'manifest.json', root / 'LICENSE-lucide.txt']
    for pattern in ('*.js', '*.css', '*.xhtml', '*.svg'):
        files.extend(p for p in root.glob(pattern) if not p.name.startswith('test-'))
    files.extend((root / 'locale').rglob('*.ftl'))
    files = sorted(set(files))

    output = root / 'dist' / f'zotero-universal-plugin-{version}.xpi'
    latest = root / 'dist' / 'zotero-universal-plugin-latest.xpi'
    output.parent.mkdir(exist_ok=True)

    with zipfile.ZipFile(output, 'w', zipfile.ZIP_DEFLATED) as archive:
        for source in files:
            archive.write(source, source.relative_to(root).as_posix())
    with zipfile.ZipFile(output) as archive:
        assert archive.testzip() is None
        assert len(archive.namelist()) == len(files)
        for source in files:
            assert archive.read(source.relative_to(root).as_posix()) == source.read_bytes()

    shutil.copyfile(output, latest)
    assert latest.read_bytes() == output.read_bytes()

    result = {
        'file': output.name,
        'latest': latest.name,
        'files': len(files),
        'bytes': output.stat().st_size,
        'sha256': hashlib.sha256(output.read_bytes()).hexdigest(),
    }
    if not args.no_push:
        result['git'] = sync_to_remote(root, version, output, latest)
    print(json.dumps(result, indent=2, ensure_ascii=False))
    if not args.no_push and not result['git'].get('pushed'):
        raise SystemExit(1)


if __name__ == '__main__':
    main()

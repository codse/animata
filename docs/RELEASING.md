# Releasing

`main` is the only branch that receives pull requests. `production` is what the live site serves: Cloudflare Pages deploys it on every push. A release moves `production` forward to the current `main` commit, without a merge commit, and tags that commit.

## Release

1. Merge the pull requests for the release into `main`. Changelog pages (`content/docs/changelog/`) are written in those pull requests, following the [changelog guide](../content/docs/contributing/changelog.mdx).
2. Open **Actions → Release → Run workflow**, keep `main` as the branch, and enter the next version, for example `v3.5.0`.
3. Open the draft release linked from the run's summary (or under **Releases**), read the notes, edit them if needed, and press **Publish release**.

The workflow:

- stops if the tag exists, if `production` is already at `main`, or if `production` has commits that `main` does not. The one exception is a rerun of a run that stopped part way: when `production` is already at `main`, no release exists for the version, and no other tag is on that commit, it finishes the release;
- fast-forwards `production` to `main`, which starts the Cloudflare Pages deploy;
- tags that commit and writes a **draft** GitHub release. Nothing is announced until it is published.

### Release notes

`scripts/release-notes.mjs` builds the notes from two sources:

- **Highlights**: the summary paragraph for each month since the previous release, taken from `content/docs/changelog/index.mdx`. Months already moved to **All releases** use their table row. Write the changelog before releasing and the highlights come for free.
- **Pull requests**: GitHub's generated list, grouped by the type in each title (`feat: add …` → New components, `feat` → Features and improvements, `fix` → Fixes, `docs` → Docs). `chore`, `ci`, `build`, `refactor`, `test`, `style`, `revert` and dependency updates are folded into Tooling and maintenance. Titles without a type count as features.

To preview the notes for a release before running it (from a clean working tree):

```bash
(
set -euo pipefail
git fetch origin --tags
git switch --detach origin/main
previous="$(git describe --tags --abbrev=0 --exclude v3.5.0 HEAD)"
gh api repos/codse/animata/releases/generate-notes -f tag_name=v3.5.0 \
  -f target_commitish="$(git rev-parse HEAD)" -f previous_tag_name="$previous" --jq .body |
  node scripts/release-notes.mjs --since "$(git log -1 --format=%cs "$previous")"
)
```

Without the workflow, the same steps by hand, from a clean checkout of the commit being released (so the highlights come from its changelog):

```bash
# In a subshell, so a failed step stops the release without closing your terminal.
(
set -euo pipefail
git fetch origin --tags
git switch --detach origin/main
previous="$(git describe --tags --abbrev=0 --exclude v3.5.0 HEAD)"
gh api repos/codse/animata/releases/generate-notes -f tag_name=v3.5.0 \
  -f target_commitish="$(git rev-parse HEAD)" -f previous_tag_name="$previous" \
  --jq .body > generated.md
node scripts/release-notes.mjs --since "$(git log -1 --format=%cs "$previous")" \
  < generated.md > notes.md
# The push is refused unless it is a fast-forward, and set -e stops the release then.
git push origin HEAD:refs/heads/production
git tag v3.5.0 HEAD && git push origin v3.5.0
gh release create v3.5.0 --draft --verify-tag --notes-file notes.md
)
```

If a workflow run stops after production moved but before the draft was saved, run it again with the same version while `main` is unchanged: it skips what is done and saves the draft. If `main` has moved on since, finish the release by hand from the commit `production` is at:

```bash
(
set -euo pipefail
git fetch origin --tags
git fetch origin +refs/heads/production:refs/remotes/origin/production
git switch --detach origin/production
previous="$(git describe --tags --abbrev=0 --exclude v3.5.0 HEAD)"
gh api repos/codse/animata/releases/generate-notes -f tag_name=v3.5.0 \
  -f target_commitish="$(git rev-parse HEAD)" -f previous_tag_name="$previous" \
  --jq .body > generated.md
node scripts/release-notes.mjs --since "$(git log -1 --format=%cs "$previous")" \
  < generated.md > notes.md
# Tag if the remote has no tag yet; stop if its tag is on another commit.
tagged="$(git ls-remote origin 'refs/tags/v3.5.0^{}' | cut -f1)"
[ -n "$tagged" ] || tagged="$(git ls-remote origin refs/tags/v3.5.0 | cut -f1)"
if [ -z "$tagged" ]; then
  git tag -f v3.5.0 HEAD && git push origin v3.5.0
elif [ "$tagged" != "$(git rev-parse HEAD)" ]; then
  echo "v3.5.0 already points at $tagged, not production. Stopping." >&2
  exit 1
fi
gh release create v3.5.0 --draft --verify-tag --notes-file notes.md
)
```

## Rules

- Do not open pull requests into `production`, and do not merge `main` into it. Both add commits that `main` lacks, and the next fast-forward is refused.
- A fix for the live site goes into `main` through a pull request, then ships as a patch release (`v3.5.1`).
- Tags always point at commits on `main`, so the previous release is easy to find from `main` with `git describe --tags --abbrev=0`.

## Versions

Tags follow `vMAJOR.MINOR.PATCH`. A patch release holds fixes only; a minor release adds components or features; a major release changes how components are installed or used.

## Rolling back

Revert the bad change on `main` through a pull request and release again. For an urgent rollback, use **Rollback** on an earlier production deployment in the Cloudflare Pages dashboard, then fix `main` and release as usual. Do not force-push `production`; the branch is protected from it.

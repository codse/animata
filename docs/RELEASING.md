# Releasing

`main` is the only branch that receives pull requests. `production` is what the live site serves: Cloudflare Pages deploys it on every push. A release moves `production` forward to the current `main` commit, without a merge commit, and tags that commit.

## Release

1. Merge the pull requests for the release into `main`. Changelog pages (`content/docs/changelog/`) are written in those pull requests, following the [changelog guide](../content/docs/contributing/changelog.mdx).
2. Open **Actions → Release → Run workflow**, keep `main` as the branch, and enter the next version, for example `v3.5.0`.

The workflow:

- stops if the tag exists, if `production` is already at `main`, or if `production` has commits that `main` does not;
- fast-forwards `production` to `main`, which starts the Cloudflare Pages deploy;
- tags that commit and publishes a GitHub release whose notes list the pull requests merged since the previous tag.

Without the workflow, the same steps by hand:

```bash
git fetch origin --tags
# The push is refused unless it is a fast-forward; && stops the release then.
git push origin origin/main:refs/heads/production &&
  gh release create v3.5.0 --target "$(git rev-parse origin/main)" \
    --notes-start-tag "$(git describe --tags --abbrev=0 origin/main)" --generate-notes
```

## Rules

- Do not open pull requests into `production`, and do not merge `main` into it. Both add commits that `main` lacks, and the next fast-forward is refused.
- A fix for the live site goes into `main` through a pull request, then ships as a patch release (`v3.5.1`).
- Tags always point at commits on `main`, so the previous release is easy to find from `main` with `git describe --tags --abbrev=0`.

## Versions

Tags follow `vMAJOR.MINOR.PATCH`. A patch release holds fixes only; a minor release adds components or features; a major release changes how components are installed or used.

## Rolling back

Revert the bad change on `main` through a pull request and release again. For an urgent rollback, use **Rollback** on an earlier production deployment in the Cloudflare Pages dashboard, then fix `main` and release as usual. Do not force-push `production`; the branch is protected from it.

# Security Policy

This policy covers the SakuraTV website ([hackerjinuu/sakuratv](https://github.com/hackerjinuu/sakuratv))
and its API ([hackerjinuu/sakuratv-backend](https://github.com/hackerjinuu/sakuratv-backend)).

## Supported versions

Only the latest code on the `main` branch gets security fixes.

## Reporting a vulnerability

**Please don't open a public issue for security problems.**

Report it privately on GitHub instead: open the repository's **Security** tab
and choose **Report a vulnerability**.

Please include:

- what the problem is and where (page, API endpoint or file)
- steps to reproduce it
- what an attacker could do with it

You'll get a reply as soon as possible. Once it's fixed, we're happy to credit
you if you'd like.

## Scope

In scope: login and sessions, account data, comments and reviews, the admin
panel, file uploads and the API.

Out of scope: denial-of-service and spam testing, social engineering, and
problems in third-party services (AniList, Kitsu, MongoDB Atlas, Gmail).

# Changelog

## v0.2.0

- Initial public release of `chungus-agent` as a standalone, SemVer-versioned repository
- Added `--version` / `-v` CLI command and server-side release update notification handshake
- Added native `--harness anthropic` direct Anthropic Messages API backend with 1-hour prompt caching
- Included `claude-code`, `local` (OpenAI-compatible / llama.cpp), and `gpt` harnesses
- Bundled iLands door connector (`connectors/ilands/chungus`) and automated GitHub Actions release pipeline

---
'blank-translation': minor
---

The command now handles a failing model the way you would by hand. It runs on Effect, which is compiled into the command itself, so you install no new dependency and no Effect type is public.

- A wrong API key or model name stops the run once, with the model's message, and exits with 2. Before, the same error appeared under every text, with terminal color codes.
- A rate limit, a server error or a call that takes longer than 90 seconds is tried again after a pause, twice at most. Before, one failed call failed its whole batch with no retry.
- Ctrl+C aborts the model calls that are running, releases the lock and exits with 130. Before, a hung call could end the process with the lock left behind.
- Texts that fail for the same reason are listed under it once per language.
- At most 6 model calls run at once, over all languages together. Before, up to 12 could run. Set `concurrency` in your setup file to change it.
- Exit codes: 0 done, 1 a text failed, 2 a problem with the setup or the command, 130 stopped. Before, every failure exited with 1.
- The request a `Model` gets has a `signal`. `aiSdk()` passes it to the AI SDK, so a stopped run stops paying.
- `--version`, "Did you mean translate?" for a typo, and a progress line per batch on a terminal.

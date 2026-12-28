---
"blank-translation": patch
---

Find `const t = useT()` directly inside a `switch` case. A different `t` from a nested function or another `switch` case no longer stops the build.

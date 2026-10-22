# Mistakes log

## 2026-10-18
- `pnpm add -D typescript` resolved to TypeScript 7.0 (native Go port), which ships no JS compiler API, so `vue-tsc` cannot run on it. Fix: pin `typescript@~6.0.3`. Lesson: always pin TypeScript to a version supported by `vue-tsc` and check the installed major after `pnpm add`.

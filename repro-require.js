// Repro 1: native binding crashes on clean process exit.
// Expected: prints "about to exit", then exits 0.
// Actual on win32-arm64 + 2.0.1: prints "about to exit", then segfaults
// with exit 139 (STATUS_ACCESS_VIOLATION / 0xC0000005).
require('@rspack/binding-win32-arm64-msvc');
console.log('about to exit');

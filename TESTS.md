# Tests

## Client

Run the client tests from the project directory:

```bash
cd client && npm test
```

The client suite has 49 tests in 5 files and does not require a database or network access.

## Server

The server test runner and its development dependencies have been removed. The existing files under `server/tests` are retained but
cannot currently be run as a test suite. Server lint and JavaScript syntax checks are still available:

```bash
cd server && npm run lint
cd server && npm run check
```

## Other checks

```bash
cd client && npm run lint
cd client && npm run build
```

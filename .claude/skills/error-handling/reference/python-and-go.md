# Python and Go

Read this when writing an exception hierarchy or global handler in Python
(FastAPI shown; Django/Flask notes included), or sentinel errors, wrapping and
handler mapping in Go.

## Python

### Custom exception hierarchy

```python
class AppError(Exception):
    """Base application error."""
    def __init__(self, message: str, code: str, status_code: int = 500):
        super().__init__(message)
        self.code = code
        self.status_code = status_code

class NotFoundError(AppError):
    def __init__(self, resource: str, id: str):
        super().__init__(f"{resource} not found: {id}", "NOT_FOUND", 404)

class ValidationError(AppError):
    def __init__(self, message: str, details: list[dict] | None = None):
        super().__init__(message, "VALIDATION_ERROR", 422)
        self.details = details or []
```

Chain, don't replace: `raise AppError("Database error", "DB_ERROR") from e`
keeps the original traceback (`__cause__`). `raise ... from None` is the
deliberate exception, for when the cause would leak secrets.

Catch narrowly: `except KeyError:` around the one lookup, not `except Exception:`
around the whole function. A bare `except:` also catches `KeyboardInterrupt`
and `SystemExit`; never use it.

### FastAPI global exception handler

```python
import logging
from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse

logger = logging.getLogger(__name__)
app = FastAPI()

@app.exception_handler(AppError)
async def app_error_handler(request: Request, exc: AppError) -> JSONResponse:
    body = {"code": exc.code, "message": str(exc)}
    if isinstance(exc, ValidationError) and exc.details:
        body["details"] = exc.details  # the details were dropped in the original
    return JSONResponse(status_code=exc.status_code, content={"error": body})

@app.exception_handler(Exception)
async def generic_error_handler(request: Request, exc: Exception) -> JSONResponse:
    # Log full details, return generic message
    logger.exception("Unexpected error", exc_info=exc)
    return JSONResponse(
        status_code=500,
        content={"error": {"code": "INTERNAL_ERROR", "message": "An unexpected error occurred"}},
    )
```

FastAPI's own request validation raises `RequestValidationError` (422 with
its own body). To keep one format, register a handler for it too and map
`exc.errors()` to `details`. Django REST Framework: set
`REST_FRAMEWORK["EXCEPTION_HANDLER"]`. Flask: `@app.errorhandler(AppError)`.

## Go

### Sentinel errors and error wrapping

```go
package domain

import "errors"

// Sentinel errors for type-checking
var (
    ErrNotFound     = errors.New("not found")
    ErrUnauthorized = errors.New("unauthorized") // caller is not allowed: maps to 403 at the edge
    ErrConflict     = errors.New("conflict")
)

// Wrap errors with context - never lose the original
func (r *UserRepository) FindByID(ctx context.Context, id string) (*User, error) {
    var u User
    err := r.db.QueryRowContext(ctx,
        "SELECT id, email, name FROM users WHERE id = $1", id,
    ).Scan(&u.ID, &u.Email, &u.Name)
    if errors.Is(err, sql.ErrNoRows) {
        return nil, fmt.Errorf("user %s: %w", id, ErrNotFound)
    }
    if err != nil {
        return nil, fmt.Errorf("querying user %s: %w", id, err)
    }
    return &u, nil
}

// At the handler level, unwrap to determine response
func (h *Handler) GetUser(w http.ResponseWriter, r *http.Request) {
    user, err := h.service.GetUser(r.Context(), chi.URLParam(r, "id"))
    if err != nil {
        switch {
        case errors.Is(err, domain.ErrNotFound):
            writeError(w, http.StatusNotFound, "not_found", "User not found")
        case errors.Is(err, domain.ErrUnauthorized):
            writeError(w, http.StatusForbidden, "forbidden", "Access denied")
        default:
            slog.Error("unexpected error", "err", err)
            writeError(w, http.StatusInternalServerError, "internal_error", "An unexpected error occurred")
        }
        return
    }
    writeJSON(w, http.StatusOK, user)
}
```

Changes from the usual first draft, and why:

- `QueryRow` returns a `*Row`, not `(user, err)`; the error surfaces from
  `Scan`. `SELECT *` into a struct breaks silently when a column is added.
- The 404 message is a fixed string, not `err.Error()`: the wrapped chain
  ("user abc: not found", or worse, a driver message) is for logs, not clients.
- Name the sentinel for what it means to the caller. `ErrUnauthorized` mapped
  to 403 is a common confusion; `ErrForbidden` for "not allowed" and a separate
  `ErrUnauthenticated` (401) reads better if you are starting fresh.

Typed errors when the caller needs data, not just identity:

```go
type ValidationError struct {
    Fields map[string]string
}

func (e *ValidationError) Error() string { return "validation failed" }

var ve *ValidationError
if errors.As(err, &ve) {
    writeValidation(w, ve.Fields)
}
```

Rules: wrap with `%w` exactly once per layer and add the context that layer
knows; compare with `errors.Is` / `errors.As`, never by string; handle or
return an error, never both (log-and-return logs the same failure at every
layer); `panic` only for programmer bugs, and recover only at the goroutine or
request boundary.

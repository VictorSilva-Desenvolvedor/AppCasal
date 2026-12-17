# EARS requirements and acceptance criteria

Read this when writing functional requirements (forward or observed) or acceptance
criteria.

## EARS — Easy Approach to Requirements Syntax

One requirement per sentence, one `shall` per requirement, a named system, a
measurable response.

| Type | Pattern | Use when | Example |
|---|---|---|---|
| Ubiquitous | The `<system>` shall `<action>`. | Always true | The system shall hash passwords with bcrypt. |
| Event-driven | When `<trigger>`, the `<system>` shall `<action>`. | On a trigger | When the user clicks "Submit", the system shall save the form data. |
| State-driven | While `<state>`, the `<system>` shall `<action>`. | Continuous state | While the user is logged in, the system shall display the dashboard. |
| Conditional (most common) | While `<state>`, when `<trigger>`, the `<system>` shall `<action>`. | State + trigger | While the cart has items, when the user clicks "Checkout", the system shall open the payment page. |
| Optional | Where `<feature>` is enabled, the `<system>` shall `<action>`. | Feature flag / variant | Where 2FA is enabled, the system shall require a verification code. |
| Measured | The `<system>` shall `<action>` within `<measure>`. | Performance | The API shall return search results within 200 ms p95. |

Bad × good:

- Bad: "The system should be fast and secure." (no trigger, no number, two concerns)
- Good: "When `GET /search` is called, the system shall respond within 200 ms p95 for
  up to 1M indexed records." + a separate security requirement.

### Examples by domain

**Authentication**
- **FR-AUTH-001 Login** — While credentials are valid, when `POST /auth/login` is
  called, the system shall return a JWT access token (15 min) and a refresh token (7 d).
- **FR-AUTH-002 Invalid login** — When invalid credentials are provided, the system
  shall return 401 and increment the failed-login counter.
- **FR-AUTH-003 Lockout** — While the failed-login count exceeds 5, when login is
  attempted, the system shall reject it and require a password reset.
- **Token refresh** — While the refresh token is valid, when `POST /auth/refresh` is
  called, the system shall issue a new access token.
- **Invalid token** — When an expired or invalid token is provided, the system shall
  return 401 Unauthorized.

**E-commerce**
- **FR-CART-001 Add to cart** — While logged in, when the user clicks "Add to Cart",
  the system shall add the item and update the cart badge count.
- **FR-CART-002 Coupon** — While the cart has items, when a valid coupon is applied,
  the system shall reduce the total by the discount.
- **FR-ORDER-001 Checkout** — While the payment method is valid, when the user
  confirms, the system shall create the order, charge payment and send a
  confirmation email.

**Data management / users / validation**
- **FR-EXPORT-001 CSV export** — While the user has data-access permission, when they
  click "Export", the system shall generate a CSV and start the download.
- **FR-DELETE-001 Soft delete** — When a resource is deleted, the system shall set
  `deleted_at` instead of removing the record.
- **User creation** — While the email is unique, when `POST /users` is called with
  valid data, the system shall create the user with a bcrypt-hashed password
  (rounds = 12).
- **Email validation** — When the email format is invalid, the system shall return
  400 with "Invalid email format".
- **Required fields** — When required fields are missing, the system shall return 400
  with field-specific messages.

### Forward vs observed requirements

- Forward specs number requirements `FR-<AREA>-NNN`.
- Reverse specs number them `OBS-<AREA>-NNN` and attach the code location that proves
  each one (`src/auth/login.ts:42`). An inference is written as such ("inferred from
  the retry wrapper at `jobs/sync.py:88`; not exercised by tests").

## Acceptance criteria — Given / When / Then

```markdown
### AC-001: <Scenario name>
Given <context / precondition>
When <action taken>
Then <expected result>
And <further observable result>
```

### Examples by type

**Happy path**
- AC-001 Successful login — Given a registered user with valid credentials, When they
  submit the login form, Then they land on the dashboard (within 2 s), And a success
  message shows, And a session is created.
- AC-002 Add to cart — Given a logged-in user on a product, When they click "Add to
  Cart", Then the item is in the cart, And the badge count updates, And a confirmation
  toast shows.

**Error cases**
- AC-003 Invalid login — Given an incorrect password, When the form is submitted, Then
  "Invalid credentials" shows, And the password field is cleared, And the user stays
  on the login page.
- AC-004 Duplicate email — Given the email already exists, When a new user registers
  with it, Then "Email already registered" shows, And the form is not submitted.

**Edge cases**
- AC-005 Empty-cart checkout — Given an empty cart, When the user opens checkout, Then
  "Your cart is empty" shows, And a "Continue Shopping" button is displayed.
- AC-006 Session expiry — Given an expired session, When any authenticated action is
  attempted, Then the user is redirected to login, And "Session expired, please log in
  again" shows, And the intended action is preserved for after login.

**Authorization**
- AC-007 Admin only — Given a non-admin, When they open `/admin/users`, Then they get
  403, And are redirected home, And "Access denied" shows.
- AC-008 Own resource only — Given a user viewing another user's profile, When they
  try to edit, Then the edit button is hidden, And direct URL access returns 403.

**Concurrency** — Given two actors, When they act simultaneously, Then the state is
consistent (e.g. stock never goes negative; one of two concurrent edits gets 409).

### Quick reference

| Scenario | Given | When | Then |
|---|---|---|---|
| Happy path | Valid state | Valid action | Success result |
| Error | Invalid state/input | Action | Error message |
| Edge case | Boundary condition | Action | Graceful handling |
| Authorization | User role | Protected action | Appropriate access |
| Concurrency | Multiple actors | Simultaneous action | Consistent state |

### INVEST check for each criterion

| Criterion | Meaning | Check |
|---|---|---|
| Independent | Testable alone | No dependency on another AC |
| Negotiable | Details can be discussed | Not over-specified |
| Valuable | Delivers user value | Traces to a requirement |
| Estimable | Effort can be estimated | Clear scope |
| Small | Testable in one session | Not too broad |
| Testable | Pass/fail is clear | Objective, no "correctly"/"properly" |

### Test card per criterion (issue mode)

Each test in the testing plan states its card so "green" cannot be faked:
`protects=<observable it protects>; fails_when=<wrong result it rejects>;
no_claim=<what green does not prove — which fixtures or mocks stand in for what, or
"none beyond protects">`.

Bad × good:
- Bad: "Expired orders are handled."
- Good: "Orders older than 30 days return HTTP 410 for all 4 user roles"
  — `protects=410 for expired orders; fails_when=200 or 404 returned; no_claim=clock is
  frozen in the fixture, real timezone drift not covered`.

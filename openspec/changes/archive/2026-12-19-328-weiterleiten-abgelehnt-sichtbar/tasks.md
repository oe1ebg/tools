## 1. Notfunk

- [x] 1.1 `app.js`: `showForwardRefused()` writes the refusal to the form status line and adds it to the book status line (class `forward-refused`), and scrolls the book's line into view when the form's line is out of the screen; `clearForwardRefused()` removes it; `renderFormState()` calls it when the form is empty and no edit is open; from the opened message `startForward()` shows the book view (`route()`) before it places the refusal
- [x] 1.2 `style.css`: `.log-status .forward-refused` in the look of `.form-status.err`
- [x] 1.3 Manual: `logbook.de.md` (where the refusal is shown)

## 2. Tests

- [x] 2.1 "Refusal on a phone", "Refusal goes with the input": `tests/e2e/cards.spec.mjs` ("Notfunk on a phone: a refused forwarding is shown above the cards", from a card and from the opened message); fails before the change
- [x] 2.2 "Typed input stays", "Offer stays": `tests/e2e/notfunk.spec.mjs` ("forward from the status line …"), no exact wording

## 3. Checks

- [x] 3.1 `just test`
- [x] 3.2 `just stage`; the Notfunk and cards browser specs; `just vnu`
- [x] 3.3 `just spec-validate`, then archive the change

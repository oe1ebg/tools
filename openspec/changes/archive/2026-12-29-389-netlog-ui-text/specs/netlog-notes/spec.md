## MODIFIED Requirements

### Requirement: An emptied note is not saved

When the operator empties a saved note and presses Enter or leaves the field, the tool SHALL NOT save the empty text. The stored text SHALL come back and the draft of the field SHALL be removed. After Enter the tool SHALL say why. (Issue #68.)

Tests: no test.

#### Scenario: Text deleted by accident

- **WHEN** the operator deletes all text of a note and presses Enter
- **THEN** the note keeps its stored text, and the tool says "Netlog speichert keine leere Notiz. Der gespeicherte Text bleibt (× löscht die Notiz)." ("Netlog does not save an empty note. The saved text stays (× deletes the note).")

### Requirement: List of after-net tasks in Net Control

Net Control SHALL list the after-net tasks of the session: the tasks of live notes and free tasks without a note. Each task SHALL have a check box. A form SHALL add a free task. The list SHALL say that the tasks do not appear in My Turn. (Issue #68.)

Tests: `tests/e2e/netlog.spec.mjs` ("open follow-ups from earlier sessions: …", "keyboard: the Tab order of …"). Adding a free task: no test.

#### Scenario: Free task

- **WHEN** the operator adds the task "Send the minutes" under "Aufgaben nach der Runde" ("After-net tasks")
- **THEN** it is in that list and not in My Turn, and the list says "Nacharbeiten für nach der Runde. Diese Aufgaben erscheinen nicht in „Ich bin dran“." ("Follow-ups for after the net. These tasks do not appear in My Turn.")

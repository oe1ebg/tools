# adif-adx: decisions

## Context

ADX (#24) is XML with strict rules. The editor must read it without a server and without libraries, also in the single file. The editor must not load anything from the network that a file names.

## Decisions

### The XML parser of the browser

It exists in each supported browser and knows all rules of XML. Alternatives: an own parser or a library. Rejected: more code to audit for a format that the browser can read. Consequences: the parse is one step that cannot be cancelled, and the XML tree needs memory besides the QSOs.

### A broken file is refused, a broken field is an issue

XML has no rule to go on after a syntax error. Thus the editor does not load a file with an error in its structure at all. The table can show an error in the content of a field or a declaration, and the operator can correct it there. ADI is different: there the editor reports a broken QSO and reads the next ones.

### No schema check in the browser

The official schema is checked in the tests and in CI. Alternative: a schema engine in the page. Rejected: it would be a large dependency, and the schema leaves out many rules (for example double fields, and the content of application-defined fields), so the check of the editor is necessary in any case.

### The tests change the official schema in memory

Both official schemas of 3.1.8 use a look-ahead in one regular expression, which XML Schema 1.0 does not have. The test removes it only for the check of the schema and tests the original expression separately. Details: `tools/adif/README.md`, "Independent XML checks and upstream deviations".

### An own column for fields with the same joined name

`X_Y` + `Z` and `X` + `Y_Z` have the same joined name. The field whose program name has no underscore (`X` + `Y_Z`) keeps it, because ADI reads the joined name in this way. Without such a field, the first one in sorted order keeps the joined name. The other field gets a column with a longer name, and the original names stay with the QSO. Alternative: let the last one win, as ADI does. Rejected: a value would be lost at the load, without a question.

## Consequences

- ADI has no name for the field with the longer name, so an ADI export needs the decision to leave it out. ADX has the original names. CSV has the longer name in its header.
- The output keeps the content, not the bytes of the source.

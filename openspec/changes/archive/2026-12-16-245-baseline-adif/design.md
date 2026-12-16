## Context

Issue #245 asks for a baseline of the ADIF editor: specs that say what it does today. The rules go from the length of a field to the fold-away parts of the page. The reasons for the behaviour itself go to the `design.md` of each capability; this file has only the decisions about the specs.

## Decisions

### Five capabilities

Load, check, export, ADX and the table change for different reasons and are tested in different files. Alternative: one capability `adif`. Rejected: a change of the filter would have to open a spec of 1,000 lines, and a MODIFIED requirement would be hard to find.

### Import is its own capability

The issue names validation, export, ADX and the editor. The rules for encodings, lengths and limits belong to none of these: they apply before the check, and to ADI and ADX. Alternative: put them in `adif-validation`. Rejected: the check reports issues and changes nothing, but the import decides what is in the log.

### ADIF 3.1.8 is the cited version

The code, the exports and the official test files use 3.1.8. `openspec/config.yaml` and `AGENTS.md` still name 3.1.7; this is listed as a conflict.

### The table of issue codes is in the spec

The codes are stable and tests refer to them, so they are a contract, not a description of the code. Alternative: keep the table in the README and link it. Rejected: then the spec would not say what the check reports.

### The comparison with other tools and the measurements stay in the README

The page links the README section "Cross-checks with other tools", and the table there is a log of cases, not a rule. The measured times are no limits; as a requirement they would fail on another computer.

### A case that the table and the check read differently is not a requirement

Two cases (conflicts 1 and 2 of the proposal) have two answers in the code. The specs name them as open. Alternative: write down both answers as a SHALL. Rejected: a later correction would then look like a change of a rule that somebody wanted.

### Short requirements, tables in scenarios

`just spec-validate` accepts at most 500 characters for a requirement, with its `Tests:` line. So each requirement has one rule, and the tables (codes, limits, keys, decisions) are in a scenario below it. This gives 97 requirements in five files.

## Consequences

- A change of the editor now needs a delta spec for one of these capabilities.
- A conflict that is corrected later changes the spec in the same pull request.

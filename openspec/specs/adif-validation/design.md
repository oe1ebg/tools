# adif-validation: decisions

## Context

Many programs read ADIF in their own way. The check must say what the specification says, and must also find the mistakes that operators make, such as a locator in a city field. It runs after each change, also for 50,000 QSOs.

## Decisions

### The declared length decides, warnings never move a boundary (#12)

ADIF 3.1.8 IV.A.1 and IV.A.6 define a value by its length. Text that looks like a tag in a value, or text after a value, is a warning. Alternative: end a value at the next tag when the length looks wrong. Rejected: a note with `<EOR>` in it would be split into two QSOs, and the check would read another log than a strict program.

### Three severities, and only an error makes a log invalid (#56)

Inconsistent or unusual values are often correct: a contest that is not in the list, a QSO without a band. They must be visible, but they must not stop an upload. Alternative: valid and invalid only. Rejected: a log with an own contest name would be "invalid".

### A full check after each change, not an incremental one

Some results depend on the whole file. The first occurrence of an application-defined field sets its type, some codes are counted for each name, and positions are in the exported text. So a change can alter results anywhere. The check runs in steps, and a newer change stops an older check. Alternative: check only the changed QSO. Rejected: the result could differ from that of the full check.

### A changed ADI log is checked as it would be exported

The operator wants to know if the file that comes out is valid. The check therefore uses the text of the ADI export. With ADX in the log this would lose the international characters, so the editor checks the QSOs directly with the rules of their source. Consequence: an error about characters can disappear after a change although the loaded file had it. The export asks about these values.

### Field and enumeration data are generated from the official archive

The fields, types, ranges and enumerations come from the CSV files that adif.org.uk publishes for 3.1.8. Only the rules between fields are code. Alternative: tables written by hand. Rejected: the enumerations have thousands of values and change with each version.

### A disagreement with another tool is looked up in the specification first

The tests compare the results with two independent tools. When they differ, ADIF 3.1.8 decides. Either the editor is corrected, or the difference of the other tool is recorded with the section. The list is in [`tools/adif/README.md`, "Cross-checks with other tools"](../../../tools/adif/README.md#cross-checks-with-other-tools).

## Consequences

- The codes are a contract. The messages can change.
- A new ADIF version needs new generated data, and a look at the rules between fields.

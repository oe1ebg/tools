## 1. Code

- [x] 1.1 `tools/sota-alerts/js/app.js`: `framingOwed`, set by the start from its framing decision and cleared by each successful load of alerts and by a view the operator chooses (input on the map, "locate me", a date range change); the refresh frames only while it is owed
- [x] 1.2 `tools/sota-alerts/js/app.js` and `map.js`: the comments that name the framing triggers

## 2. Tests

- [x] 2.1 "Successful refresh keeps the view": "a successful refresh keeps the centre and zoom"
- [x] 2.2 "First load without a kept view": "renders stubbed alerts on the map" and "a successful refresh keeps the centre and zoom" (the start), "the first successful load frames the markers when the start failed"
- [x] 2.2a "Moved after a failed start": "after a failed start, a view the operator chose stays after the first successful refresh"
- [x] 2.2b "Moved after a failed start", "locate me": "after a failed start, "locate me" chooses a view that stays after the first successful refresh"
- [x] 2.3 "Date range change": "a kept view stays at the start; a date range change frames the markers"
- [x] 2.4 "Shared link": "a shared link frames the markers, also with a kept view"
- [x] 2.5 "Failed refresh": "a failed refresh keeps the last-known alerts, marked as such" still passes

## 3. Checks

- [x] 3.1 `sota-alerts` browser spec in the five projects
- [x] 3.2 `just spec-validate`, then archive the change

# Intake → Index → Interpret → Instrument

```mermaid
flowchart TD
  A[Temporary sandbox] --> B[ClaimsForge DocumentReader]
  A --> C[CognitionForge executive]
  D[Private Lex client] --> C
  D --> B
  D --> E[Gateway access key and passkey]
  E --> F[Lex adapter and permission checks]
  F --> H[Shared matter records]
  I[Operator CLI] --> J[Separate local evidence vault]
  J --> K[ReportLab and Poppler review]
```

The public client shares code only. It has no private destination or synchronization and no automatic record transfer. Host CLI vaults and Gateway records are separate stores in this candidate. Authorized operators must independently supply originals to the CLI. There is no implied online compilation service.

| Plane | Owner | Executed behavior |
|---|---|---|
| Presentation | Lex | React workstation, temporary revisions, scoped private editor |
| Intelligence | CognitionForge | Deterministic retrieve and check graph in the browser |
| Access | Remote Gateway | Identity, session, worker lifecycle, grant checks before commit and return |
| Authority | Lex | Evidence identity, restricted reads, original bytes, note revisions, attribution, exports |

[Reader and licensing](DEPENDENCIES.md) · [Forms](forms/README.md) · [Qualification](BLACKBOX.md)

A PDF text layer and OCR are inspected separately. A mismatch requires review. Lex uses the executive from the installed CCR package for source matching with zero generation budget. Test proposals are untrusted fixtures. No live language model, broad conversational legal reasoning or general-purpose investigative agent is advertised. The read operation is real and limited to stored evidence. The CLI preserves the original red-team and issue mapping tools alongside a second, labeled-field conflict check. Neither establishes legal authority, intent, admissions or rights.

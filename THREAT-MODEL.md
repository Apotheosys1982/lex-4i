# Trust boundaries

| Concern | Candidate control | Residual exposure |
|---|---|---|
| Broken or hostile input | Browser type, page, batch and byte limits, OCR worker cleanup, bounded external commands, no document-directed tool calls | Native parsers are not a complete sandbox. Pathological archives, PDFs and oversized decoded content need OS containment. |
| Untrusted transcription | Original digests, page locators, review state and literal quote checks | OCR, upstream providers and submitted text can be wrong. No completeness claim. |
| Sensitive derivatives | Fresh image-only output from approved rectangles, structure, text and OCR checks, limited disclosure of receipts | Unmarked regions, OCR misses, metadata in source material, downloads and logs outside Lex need human review. |
| Stale or unauthorized changes | Gateway session, scope and revocation checks, record permissions, revision compare-and-swap and operation IDs | Trusted administrators, previously seen data and local OS compromise remain risks. No instantaneous client wipe. |
| Supply chain | Pinned archives, locks, controller checks, no public destination | Build host and account compromise require independent review. |
| Source tampering | Original digest and read-only mode | Host owner can alter files. Use separately controlled immutable backups. |
| Form changes | Publisher HTTPS, pinned source hash, text widget readback, geometry and print checks | Review revision, agency instructions, applicable jurisdiction, all fields and authorization manually. No service or filing action. |

No production approval, independent security certification, sustained tenancy, remote operator channel or authentication-factor independence claim.

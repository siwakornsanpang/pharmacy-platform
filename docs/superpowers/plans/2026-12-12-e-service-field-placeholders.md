# e-Service text field placeholders implementation plan

Implement the approved field-placeholder spec in the existing React forms. Keep each editable value independent of the hint rendered by its input.

- [x] Audit the shared address and receipt dialogs in `modals.tsx` and their callers. Open new entries empty, preserve selected entries during editing, and check what each save handler receives.
- [x] Inspect each service's application fields and the search and filter controls, including imported shared controls. Keep existing examples as hints, add missing hints, and preserve stored drafts and native date controls.
- [x] Exercise mandatory and optional fields, run the web test suite and TypeScript checks, rebuild Docker, and verify the rendered controls on mobile and desktop.

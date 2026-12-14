# CMS preview and deployment

The new dashboard, article list, editor, preview, categories and preferences share the existing Supabase project and login. The temporary review site uses a separate browser-only demo adapter with sample drafts and a snapshot of published headlines. It never connects to the production CMS.

## Before deploying

- Apply `migrations/article-metadata.sql` to a staging copy first. Confirm that the status column accepts Trash and that non-published records are restricted to authorized staff. Confirm the existing scheduling job processes Scheduled stories. The calendar displays dates and does not run a scheduling service.
- Verify policies with separate reporter, editor, viewer and admin sessions. The interface hides unauthorized actions. Database and storage policies remain responsible for enforcement.
- Check a new article in English and Telugu, edit a saved article, reload after typing, restore a checkpoint, check both preview widths, upload and crop a cover, save a draft, schedule, publish, move to Trash and restore. Confirm the restored article remains a draft.
- Apply the additive migration before deploying the new pages. Old CMS code can continue to use the articles table.

## Storage

Automatic checkpoints use IndexedDB, scoped by account and article, up to ten per device. They remain in that browser profile. Use Save draft for a server copy. Clearing site data removes local history. Drafts and unpublished changes are never sent to the server by the autosave timer.

The Settings page stores theme and default language on this browser. Categories lists the existing sections and links to filtered articles. Neither page modifies global site configuration.

# Implementation notes / known MVP boundaries

- The expiry job is provided as a callable function but is not automatically scheduled yet. Add `node-cron` and invoke it every few minutes before production.
- Image uploads currently accept an image URL. Add Cloudinary signed uploads for a production upload flow.
- NGO reservation is an atomic `findOneAndUpdate` claim of the donation document. This prevents two NGOs from reserving the same available listing.
- The initial reservation flow creates an accepted reservation immediately after a successful claim.
- NGO profile verification is performed by an admin API. For local setup, promote one account to admin using the README instructions.
- The admin UI lists users and NGO registrations with Pending/Approved/Rejected tabs and approve/reject actions. Only approved NGOs can use NGO features or accept donations.
- Volunteer pickup assignment is created by an NGO using `POST /api/pickups` with `{ "requestId": "...", "volunteerId": "...", "scheduledAt": "ISO_DATE" }`.
- Meal count in the impact dashboard is currently a completed-donation count proxy. For accurate meal counts, store a verified `mealsDelivered` value on completion.
- This is an educational MVP. Add transactions or compensating actions around multi-document workflows, comprehensive validation, audit logs and integration tests before handling real donations.

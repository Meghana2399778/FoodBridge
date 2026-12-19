# FoodBridge — MERN Food Rescue Platform

A full-stack MVP connecting food donors, NGOs, volunteers, and administrators to coordinate surplus-food rescue.

## Features
- JWT authentication stored in HTTP-only cookies
- Role-based access control: donor, NGO, volunteer, admin
- NGO organization profile with admin approval workflow (pending/approved/rejected); only approved NGOs can accept donations
- Food donation CRUD, image URL support, expiry handling
- NGO reservation workflow with atomic reservation protection
- Volunteer pickup task assignment and status updates
- Notifications
- Geospatial nearby-donation search (MongoDB `2dsphere`)
- Impact dashboard
- React dashboards and role-specific workflows

## Requirements
- Node.js 20+
- MongoDB local installation or MongoDB Atlas connection
- npm

## Run locally

### 1. Backend
```bash
cd backend
cp .env.example .env
npm install
npm run dev
```
Set `MONGO_URI`, `JWT_SECRET`, and frontend URL in `backend/.env`.

Backend runs at `http://localhost:5000`.
Health check: `http://localhost:5000/api/health`.

### 2. Frontend
Open another terminal:
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```
Frontend runs at `http://localhost:5173`.

## First admin
Register normally, then promote an account to admin directly in MongoDB for local development:
```javascript
db.users.updateOne({ email: "your@email.com" }, { $set: { role: "admin" } })
```
Do not expose public admin registration in production.

## Main workflow
1. Register as `donor`, `ngo`, or `volunteer`.
2. NGO registration automatically creates a linked pending Organization record. Complete the organization profile; an admin must approve it before reservations.
3. Donors create food donations with quantity, safe-use deadline, pickup address and coordinates.
4. Verified NGOs reserve a donation.
5. The NGO assigns a volunteer to the accepted reservation.
6. Volunteer marks pickup and delivery. NGO confirms completion.
7. Impact dashboard counts delivered donations only.

## API overview
- `/api/auth` — register, login, logout, current user
- `/api/donations` — list, create, view, update, cancel
- `/api/requests` — reserve, list, accept/reject/cancel
- `/api/pickups` — create assignment, list, accept, update status
- `/api/organizations` — NGO profile and verification
- `/api/notifications` — notification list/read
- `/api/impact` — impact statistics
- `/api/admin` — admin user and NGO verification operations

## Notes before production
This is a runnable educational MVP, not a certified food-safety or logistics system. It does not independently determine whether food is safe. Donors must provide accurate preparation, storage, allergen and safe-use information; recipients/NGOs should apply local food-safety requirements. Add production-grade email/SMS, audit logs, rate limits, automated tests, monitoring, and deployment secrets before real-world use.

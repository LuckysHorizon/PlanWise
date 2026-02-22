This document defines the functional and non-functional requirements for:

AI-Powered Autonomous Task & Event Management System called PlanWise 
PlanWise (AI Powered Task & Event Management System)
The system enables users to:

Chat with an AI Task Manager

Upload invitations (image/PDF)

Automatically extract event details

Sync with Google Calendar

Receive smart push notifications

Get travel & venue intelligence

1.2 Scope

The system will:

Extract structured event data from unstructured inputs

Manage events via conversational AI

Provide smart scheduling suggestions

Integrate with Google Calendar

Provide real-time travel suggestions

Send automated push notifications

Target Users:

Working professionals

Students

Event attendees

Frequent travelers

2️⃣ Overall Description
2.1 Product Perspective

The system consists of:

Client Layer

Mobile Responsive Web App

Application Layer

FastAPI backend

AI Layer

Groq LLM (Intent detection + extraction)

Data Layer

MongoDB

External APIs

Google Calendar API

Google Places API

Google Maps API

Firebase Cloud Messaging

2.2 Product Functions

The system supports:

User Authentication

Conversational Task Management

Invitation Upload & AI Extraction

Calendar Sync

Venue Intelligence

Travel Time Estimation

Push Notifications

Conflict Detection

Smart Suggestions

Daily AI Briefing

3️⃣ Functional Requirements
3.1 User Management
FR-1: User Registration

Users must register via Google OAuth.

FR-2: Authentication

Secure JWT-based authentication.

FR-3: Session Management

Token-based authentication.

3.2 Conversational AI Task Manager
FR-4: Chat Interface

Users must be able to:

Create events via chat

Update events

Delete events

Query schedules

FR-5: Intent Recognition

Groq LLM must:

Detect user intent

Extract structured data

Trigger backend function calls

FR-6: Context Retention

System must maintain conversation memory.

3.3 Invitation Upload & AI Extraction
FR-7: File Upload

Users can upload:

JPG

PNG

PDF

FR-8: OCR Processing

System must extract raw text.

FR-9: Structured Extraction

Groq must extract:

Event Type

Date

Time

Venue

Description

Multi-day events

FR-10: Auto Event Creation

Extracted data must automatically:

Be stored in DB

Sync with Google Calendar

3.4 Event Management
FR-11: CRUD Operations

Users must:

Create

Read

Update

Delete events

FR-12: Conflict Detection

System must detect:

Overlapping events

FR-13: Multi-day Event Handling
3.5 Google Calendar Integration
FR-14: Event Sync

Events must be synced bi-directionally.

FR-15: Update Sync

Any modification must reflect in Google Calendar.

3.6 Venue Intelligence
FR-16: Venue Data Retrieval

System must fetch:

Address

Coordinates

Rating

Reviews

Opening hours

Contact details

3.7 Travel Intelligence
FR-17: Route Calculation

System must calculate:

Distance

Travel time

Traffic delay

FR-18: Departure Suggestion

AI must suggest:

Best departure time

3.8 Push Notification System
FR-19: Event Reminder

Notify:

1 day before

1 hour before

FR-20: Smart Departure Reminder

Notify:

Based on real-time traffic

FR-21: Conflict Alert
3.9 AI Smart Suggestions
FR-22: Scheduling Optimization

AI suggests:

Better time slots

FR-23: Productivity Analytics

Weekly report generation.

4️⃣ Non-Functional Requirements
4.1 Performance

API response time < 500ms (excluding LLM latency)

Support 10,000 concurrent users

4.2 Security

OAuth 2.0 authentication

Encrypted tokens

HTTPS only

Role-based access

4.3 Scalability

Stateless FastAPI services

Horizontal scaling supported

4.4 Availability

99% uptime

Automatic retry mechanisms

4.5 Usability

Fully mobile responsive UI

Minimalistic design

Accessible interface

4.6 Maintainability

Modular architecture

Clear API documentation

Versioned APIs

5️⃣ Database Design (MongoDB)
User Collection
{
  _id,
  name,
  email,
  google_token,
  firebase_token,
  created_at
}
Event Collection
{
  _id,
  user_id,
  title,
  description,
  event_type,
  date,
  start_time,
  end_time,
  venue_name,
  venue_address,
  latitude,
  longitude,
  google_event_id,
  status,
  created_at
}
Conversation Collection
{
  _id,
  user_id,
  messages: [],
  summary,
  updated_at
}
6️⃣ External Interface Requirements
6.1 Google Calendar API

Create Event

Update Event

Delete Event

6.2 Firebase Cloud Messaging

Push notification

Token management

6.3 Google Maps & Places API

Directions

Venue details

7️⃣ System Architecture (High-Level)
Frontend (Web App)
        ↓
FastAPI Backend
        ↓
Groq LLM (Intent + Extraction)
        ↓
MongoDB
        ↓
Google APIs + Firebase
8️⃣ Constraints

Requires Google API quota

Requires Groq API key

Requires Firebase project setup

9️⃣ Future Enhancements

Voice assistant integration

Geo-fencing alerts

Offline caching

iOS / Android native app

AI-powered travel booking

🔟 Acceptance Criteria

System will be considered complete when:

Invitation upload auto-creates events

Chat can fully manage tasks

Calendar sync works bidirectionally

Push notifications trigger correctly

Smart travel suggestions function correctly

🏁 Conclusion

This system is a:

Fully Autonomous AI Task & Event Intelligence Platform

It combines:

Conversational AI

Computer Vision

Calendar automation

Travel intelligence

Real-time notifications.
🔐 Authentication & Authorization (Updated SRS Section)
1️⃣ Authentication Overview

The system shall use:

Clerk Authentication Service for user identity management
Google OAuth 2.0 as the login provider

Clerk will handle:

User signup/login

Session management

Token issuance

Identity verification

Secure frontend session handling

FastAPI will:

Verify Clerk JWT tokens

Extract user identity

Enforce authorization rules

2️⃣ Functional Requirements (Authentication)
FR-A1: User Registration

Users must register via Google OAuth using Clerk.

No manual password-based registration required.

Clerk handles user account creation automatically.

FR-A2: Secure Login

Users must authenticate using Google through Clerk.

Clerk returns a secure session token (JWT).

FR-A3: Backend Token Verification

Every request to FastAPI must include:

Authorization: Bearer <Clerk_JWT>

Backend must verify JWT using Clerk’s public keys.

Invalid tokens must return 401 Unauthorized.

FR-A4: Role-Based Access (Future Ready)

System shall support:

Standard user

Admin (future feature)

FR-A5: Session Management

Clerk must:

Handle session expiration

Support automatic token refresh

Support multi-device login

3️⃣ Authorization Requirements
AR-1: Data Isolation

Users must:

Only access their own events

Only access their own conversations

Only access their own calendar sync

MongoDB queries must always filter by:

user_id = clerk_user_id
AR-2: Secure API Access

All protected endpoints require:

Valid Clerk JWT

Verified user identity

4️⃣ System Flow with Clerk
🔁 Authentication Flow
User clicks "Login with Google"
        ↓
Clerk handles OAuth
        ↓
Clerk returns session token
        ↓
Frontend stores token securely
        ↓
Frontend sends token to FastAPI
        ↓
FastAPI verifies token
        ↓
User session active
5️⃣ Updated Architecture (With Clerk)
Mobile Responsive Web App
        ↓
Clerk (Authentication Layer)
        ↓
FastAPI Backend
        ↓
Groq LLM
        ↓
MongoDB
        ↓
Google APIs + Firebase

Clerk becomes a dedicated identity layer between frontend and backend.

6️⃣ Database Changes (Updated Schema)

Since Clerk manages authentication, we do NOT store passwords.

User Collection (Updated)
{
  "_id": "mongo_id",
  "clerk_user_id": "clerk_unique_id",
  "email": "user@email.com",
  "name": "User Name",
  "google_calendar_connected": true,
  "firebase_token": "device_token",
  "created_at": "timestamp"
}
7️⃣ Security Requirements (Non-Functional)
NFR-S1: Data Encryption

HTTPS mandatory

JWT verified on every request

Sensitive tokens encrypted in DB

NFR-S2: API Protection

Rate limiting

CORS protection

Input validation

NFR-S3: OAuth Token Storage

Google Calendar tokens:

Must be encrypted before storing

Must never be exposed to frontend

8️⃣ Clerk + Google Calendar Integration Clarification

Important distinction:

Clerk handles Google login

But Google Calendar API requires separate OAuth consent

You will need:

Option A (Recommended):

Use Google OAuth via Clerk AND request:

Calendar scopes during login

OR

Option B:

Have a separate “Connect Google Calendar” button

9️⃣ Updated System Constraints

Requires Clerk account

Requires Google Cloud project

Requires OAuth consent screen approval

Requires Firebase configuration

Requires Groq API access

🔟 Advantages of Using Clerk

✅ Secure authentication
✅ No password storage
✅ Built-in session handling
✅ Production-ready security
✅ Faster development
✅ Reduced backend complexity

🚀 Your System Now Becomes

Enterprise-grade AI Autonomous Scheduling Platform
With Secure Identity Layer + AI Intelligence + Real-time Travel Intelligence
UI/UX DESIGN DOCUMENT

Project: AI Autonomous Task & Event Manager
Theme: Apple-Grade Minimal (White & Black)
Platform: Fully Responsive Web App
Animations: Framer Motion
No Emojis inside App UI

1. DESIGN PRINCIPLES
1.1 Visual Philosophy

Minimal

Clean spacing

Strong typography hierarchy

Soft shadows

Subtle motion

No visual clutter

High readability

Inspired by:

Apple Calendar

Apple Reminders

Notion (minimal clarity)

Linear.app precision UI

2. DESIGN SYSTEM
2.1 Color System
Light Theme (Default)
Purpose	Color
Background	#FFFFFF
Secondary Background	#F5F5F7
Primary Text	#111111
Secondary Text	#6E6E73
Borders	#E5E5EA
Accent	#0071E3
Success	#2ECC71
Warning	#F39C12
Error	#E74C3C
Dark Theme
Purpose	Color
Background	#000000
Secondary Background	#1C1C1E
Primary Text	#FFFFFF
Secondary Text	#A1A1A6
Borders	#2C2C2E
Accent	#0A84FF
Success	#30D158
Warning	#FFD60A
Error	#FF453A
2.2 Typography

Font: Inter / SF Pro style

Hierarchy:

H1 – 32px / 600

H2 – 24px / 600

H3 – 18px / 500

Body – 15px / 400

Caption – 13px / 400

Line height: 1.4 – 1.6

2.3 Spacing System

Use 8px grid system:

8

16

24

32

48

64

Padding inside cards: 24px
Section spacing: 48px

2.4 Border Radius

Cards: 16px

Buttons: 12px

Modals: 20px

2.5 Shadows

Light Mode:

0px 4px 20px rgba(0,0,0,0.06)

Dark Mode:

0px 4px 20px rgba(0,0,0,0.4)
3. RESPONSIVE LAYOUT STRUCTURE
Desktop (≥ 1200px)

Layout:

Sidebar | Main Content | Right Intelligence Panel
Tablet (768px – 1199px)

Layout:

Collapsible Sidebar
Main Content
Slide-over Intelligence Panel
Mobile (< 768px)

Layout:

Top Navigation
Main Content
Bottom Navigation Bar
4. PAGE-BY-PAGE UI DESIGN
4.1 Landing Page
Purpose

Marketing + Login Entry

Layout

Header:

Logo (left)

Theme toggle

Sign In (Clerk)

Hero Section:

Large headline

Subheading

Primary CTA button

Clean illustration

Features Section:

3–4 Feature cards

Minimal icons (line-based)

Footer:

Privacy

Terms

Contact

Animation:

Hero text fade-in

Feature cards staggered fade

Button hover scale (1.03)

4.2 Authentication Page (Clerk Embedded)

Clean white background
Centered card layout

Card:

480px width

Soft shadow

Rounded 20px

Google login button

Minimal text

Animation:

Card fade + slight slide up

4.3 Dashboard (Main App Screen)
Desktop Layout

Left Sidebar:

Logo

Dashboard

Calendar

Events

Chat

Settings

Main Area:

Today Overview

Upcoming events

Smart suggestions

Right Panel:

AI Insights

Travel suggestions

Conflict alerts

Visual Components

Event Card:

Clean white card

Event title

Time

Venue

Status badge

Subtle hover elevation

Calendar Widget:

Minimal grid

Dot indicators

Clean typography

Animation:

Page transition fade

Card hover lift

Staggered list animation

4.4 Chat Task Manager Page

Layout:

Full-height conversational layout

Structure:

Top:

Title: AI Task Manager

Middle:

Scrollable chat container

Clean bubble design

Left: AI

Right: User

Bottom:

Glass-style input bar

Attach file button

Send button

Message Design:

No bright colors

Neutral gray backgrounds

Clear timestamp

Animation:

New message slide up

Typing indicator subtle pulse

Auto-scroll smooth

4.5 Event Upload Page

Purpose:
Upload invitation

Layout:

Center drag-and-drop card

Large drop area

Upload progress indicator

After Upload:

Extracted info preview card

Editable fields

Confirm button

Animation:

Upload progress fill animation

Field auto-fill fade in

4.6 Event Details Page

Layout:
Header:

Event Title

Date

Edit button

Body:

Venue info card

Map preview

Travel suggestion card

Description section

Smart Section:

AI suggestions

Conflict warning

Map:

Clean embedded view

Rounded edges

4.7 Calendar Page

Layout:

Full calendar view

Month / Week toggle

Clean event chips

Click to open modal

Event Modal:

Title

Time

Location

Delete

Update

Animation:

Modal scale-in

Month transition slide

4.8 Settings Page

Sections:

Profile

Theme toggle

Notification settings

Google Calendar connection

Logout

Toggle style:

iOS-style switch

Smooth animation

5. ANIMATION DESIGN (Framer Motion)
Page Transition
initial: { opacity: 0, y: 10 }
animate: { opacity: 1, y: 0 }
transition: { duration: 0.3 }
Card Hover
whileHover: { scale: 1.02 }
Modal
initial: { scale: 0.95, opacity: 0 }
animate: { scale: 1, opacity: 1 }
Stagger Animation

Use for:

Event list

Feature cards

6. INTERACTION DESIGN
Smart AI Feedback UI

When AI suggests departure:

Inline suggestion box

Subtle accent left border

Small dismiss button

Conflict Warning

Red left border

Clear structured message

Button: Reschedule

7. ACCESSIBILITY

Contrast ratio WCAG AA

Keyboard navigation

Focus states

Screen reader labels

Reduced motion option

8. MICRO-INTERACTIONS

Button hover elevation

Toggle smooth switch

Loading skeleton screens

Subtle shimmer loading

Notification toast slide-in

9. PERFORMANCE UX

Skeleton loaders

Optimistic UI updates

Lazy loading calendar

Debounced chat typing

10. DESIGN CONSISTENCY RULES

No emojis

No bright gradients

No unnecessary icons

Consistent 16px padding

No drop shadows overload

Typography first

11. MOBILE UX DETAILS

Bottom Navigation:

Dashboard

Calendar

Chat

Upload

Settings

Sticky chat input
Swipe gestures optional

12. ERROR STATE DESIGN

Clean error card

Clear message

Retry button

No technical jargon

13. SUCCESS STATE DESIGN

Subtle green accent

Small confirmation toast

Auto dismiss

14. DESIGN GOAL SUMMARY

This UI must feel:

Calm

Intelligent

Premium

Uncluttered

Professional

Fast

System-level app (not typical web app)
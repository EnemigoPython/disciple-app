# Disciple Overview
A todo app crossed with a planner with mobile-first minimalist design.

## Features
- Tasks that can be one-off or recurring
- CRUD for tasks
- Tasks can be given one or more tags, tags have customisable name, icon, & colour
- Tasks can have a date, optional time
- Recurring tasks can be daily, weekly, monthly, yearly, or arbitrary time interval
- Single instances of recurring tasks can be reorganised to a different time or date
- Metadata is collected for recurring tasks including number of times completed, last completed, time spent (if task has length)
- Additional optional task fields like description, location, length (timebox)
- Streak metadata stored for current & best streak, by default only daily tasks have streak but can be turned on/off for recurring tasks
- Calendar view similar to Google Calendar to view and edit tasks with daily, weekly, monthly views
- Quotations stored and a random quotation shows on home page, seed is current date
- Also says "Good morning", "Good afternoon", "Good evening" on home page based on time of day
- Import and export for data, including task config and optionally history - stored as versioned JSON schema

## Requirements
- Mobile first, must always consider that it needs to look clear and good on a mobile screen with responsive layout & appropriate font size
- Where possible, use gestures for navigation
- No superflous explanation text, keep design minimalist
- No dependencies that can be created from scratch fairly easily
- Tasteful animations (slide, fade-in, fade-out, etc) are in scope
- Published on Github Pages, all data is stored locally

## Build Process
- First step: discuss this document in detail, asking questions until we have enough information to proceed
- Second step: create `spec/SPEC.md` with plan for architecture, screens, data schema
- Third step: create visual only prototypes which will be the basis for iteration to get the visual design & screens correct
- Fourth step: v1 build with all features
- During any step: the spec file will be the guideline for how we want to build but it is NOT set in stone - if we decide to deviate, or fix a bug, we will create a new change log in `spec/change-log` following the file name format of `change-X-description.md` e.g. `change-1-add-animations.md` & the file will contain a standard header with date of change, change type (bug, feature, design change), and priority (low, medium, high, critical)
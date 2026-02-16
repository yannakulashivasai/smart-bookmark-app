# Smart Bookmark App 

## Overview
A fullstack real-time bookmark management application built using:

- Next.js (App Router)
- Supabase (Auth + Database + Realtime)
- Google OAuth
- Row Level Security (RLS)
- Vercel Deployment

## Features
- Google Login Authentication
- Private bookmarks (User-specific data)
- Add / Delete bookmarks
- Real-time cross-tab sync
- Protected routes
- Row Level Security enabled
- Responsive UI

## Authentication & Security
- Google OAuth via Supabase
- RLS policies using:
  auth.uid() = user_id
- Each user can only access their own data

## Realtime Implementation
Implemented Supabase Realtime using:
- channel()
- postgres_changes listener
- instant UI update with local state
- cross-tab sync

## Deployment
- GitHub repository connected to Vercel
- Environment variables configured
- Production deployment tested

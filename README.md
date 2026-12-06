# Smart Invoice Tracker

A full-stack invoice tracking web application built with **FastAPI**, **SQLite**, and **Vanilla JavaScript, HTML, and CSS** for managing invoices, toggling payment status, filtering records, and viewing live summary totals.

## Features
- Create, view, update status (`Pending` / `Paid`), filter, and delete invoices
- Real-time summary totals for pending amounts and paid revenue
- Persistent local storage with SQLite and CORS-enabled FastAPI backend

## Tech Stack
- **Backend:** Python, FastAPI, Uvicorn
- **Database:** SQLite
- **Frontend:** HTML5, CSS3, Vanilla JavaScript

## Project Structure
```text
Invoice Tracker/
├── backend/
│   └── main.py
├── Frontend/
│   ├── index.html
│   ├── app.js
│   └── style.css
└── .gitignore
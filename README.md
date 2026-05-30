# Solar Tracking & Estimation System

A full-stack solar analysis application for estimating rooftop and open-land PV systems, visualizing simulation results, and exporting professional PDF reports.

## Overview

This project combines a Python Flask backend with a static HTML/CSS/JavaScript frontend to deliver a complete solar planning experience:

- User authentication (signup/login)
- Solar simulation analysis for fixed vs AI-tracked panel performance
- Solar estimation for home and land-based systems
- Cost, energy, ROI, and net-metering insights
- Downloadable PDF reports for estimation and simulation results
- Report history and local storage support

## Tech Stack

- Backend: Python, Flask, SQLite, Flask-CORS
- Frontend: HTML, CSS, JavaScript
- PDF export: jsPDF, html2canvas

## Folder Structure

```text
backend/
  app.py                  # Flask backend and API routes
  solar.db                # SQLite database created automatically
frontend/
  html/                   # Application HTML pages
  css/                    # Shared styles
  js/                     # Application logic and utilities
  assets/                 # Images and static assets
```

## Key Pages

- `frontend/html/login.html` — User login page
- `frontend/html/signup.html` — New user registration
- `frontend/html/dashboard.html` — Main dashboard navigation
- `frontend/html/simulation.html` — Simulation of AI-tracked vs fixed solar panel output
- `frontend/html/estimation.html` — Solar system estimation and cost analysis
- `frontend/html/estimation-result.html` — Estimation result / report page
- `frontend/html/reports.html` — Report history and download center
- `frontend/html/settings.html` — Account and report management

## Core Features

- User account creation and login via the Flask API
- Persistent report storage in SQLite and browser localStorage
- Simulation reports with panel angle, temperature, efficiency, and energy gain
- Estimation reports with required system size, installation cost, subsidy, payback, and savings
- PDF export for both report detail pages and report history downloads
- Responsive UI with modern card-based layout and clear result visualization

## API Endpoints

From `backend/app.py`, the backend exposes:

- `POST /api/signup` — Register a new user
- `POST /api/login` — Authenticate existing users
- `POST /api/save-simulation` — Save a solar simulation result
- `POST /api/save-estimation` — Save an estimation result
- `POST /api/get-simulations` — Load simulation report history
- `POST /api/get-estimations` — Load estimation report history
- `POST /api/clear-simulations` — Clear saved simulation reports
- `POST /api/clear-estimations` — Clear saved estimation reports

## Setup Instructions

1. Install Python 3.8+.
2. Open a terminal and navigate to the project root:

```powershell
cd e:\solar_tracking\backend
```

3. (Optional) Create and activate a virtual environment:

```powershell
python -m venv venv
.\venv\Scripts\activate
```

4. Install dependencies:

```powershell
pip install flask flask-cors
```

5. Start the backend server:

```powershell
python app.py
```

6. Open the app in your browser:

```text
http://localhost:5000
```

## Notes

- The SQLite database file is created automatically at `backend/solar.db` on first run.
- Frontend files are served statically by Flask from `frontend/html`, `frontend/css`, `frontend/js`, and `frontend/assets`.
- PDF download features are implemented using `jsPDF` and `html2canvas` on the client side.

## Customization

- Update styles in `frontend/css/style.css`.
- Modify page logic in `frontend/js/estimation.js`, `frontend/js/reports.js`, and `frontend/js/settings.js`.
- Extend backend endpoints or data model in `backend/app.py`.

## License

This project is provided as-is for solar estimation and reporting use. Adapt and extend it to suit your deployment needs.

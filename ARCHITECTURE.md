# System Architecture

## 🏗️ Architecture Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                         USER INTERFACE                           │
│                      (React Frontend)                            │
│                    http://localhost:3000                         │
└───────────────────────────┬─────────────────────────────────────┘
                            │
                            │ HTTP/REST API
                            │ (Axios)
                            │
┌───────────────────────────▼─────────────────────────────────────┐
│                      BACKEND API LAYER                           │
│                        (FastAPI)                                 │
│                    http://localhost:8000                         │
│                                                                  │
│  ┌──────────────┐  ┌──────────────┐  ┌───────────────────┐    │
│  │   Routes     │  │  AI Analyzer │  │  File Upload      │    │
│  │              │  │              │  │  Handler          │    │
│  │ - /report    │  │ - Keyword    │  │                   │    │
│  │ - /donate    │  │   Matching   │  │ - Image Storage   │    │
│  │ - /users     │  │ - Severity   │  │ - Validation      │    │
│  │ - /analyze   │  │   Scoring    │  │                   │    │
│  └──────────────┘  └──────────────┘  └───────────────────┘    │
│                                                                  │
└───────────────────────────┬─────────────────────────────────────┘
                            │
                            │ SQLAlchemy ORM
                            │
┌───────────────────────────▼─────────────────────────────────────┐
│                      DATABASE LAYER                              │
│                    SQLite (disaster_management.db)               │
│                                                                  │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐         │
│  │    Users     │  │   Reports    │  │  Donations   │         │
│  │              │  │              │  │              │         │
│  │ - id         │  │ - id         │  │ - id         │         │
│  │ - name       │  │ - user_id    │  │ - donor_id   │         │
│  │ - email      │  │ - description│  │ - report_id  │         │
│  │ - role       │  │ - location   │  │ - amount     │         │
│  │              │  │ - severity   │  │ - items      │         │
│  │              │  │ - needs      │  │ - status     │         │
│  └──────────────┘  └──────────────┘  └──────────────┘         │
│                                                                  │
└──────────────────────────────────────────────────────────────────┘
```

## 📊 Data Flow Diagrams

### 1. Report Submission Flow

```
Victim (Frontend)
       │
       │ 1. Submit Form
       │    (name, email, description, location, needs)
       ▼
   ReportForm.js
       │
       │ 2. Create User (if new)
       │    POST /users
       ▼
   Backend API
       │
       │ 3. Analyze Text
       │    AI Analyzer
       ▼
   Severity Analysis
   (High/Medium/Low)
       │
       │ 4. Save Report
       │    POST /report
       ▼
   SQLite Database
       │
       │ 5. Return Report + Severity
       ▼
   Frontend (Success Message)
```

### 2. Donation Flow

```
Donor (Frontend)
       │
       │ 1. Browse Reports
       │    GET /reports?verified_only=true
       ▼
   DonorDashboard.js
       │
       │ 2. Filter by Severity
       │    (High/Medium/Low)
       ▼
   Display Filtered Reports
       │
       │ 3. Click "Donate Now"
       │    Open Modal
       ▼
   Donation Form
       │
       │ 4. Submit Donation
       │    POST /donate
       ▼
   Backend API
       │
       │ 5. Validate Report Exists
       │    Create Donation Record
       │    Status = "Pending"
       ▼
   SQLite Database
       │
       │ 6. Confirmation
       ▼
   Frontend (Success Message)
```

### 3. Admin Status Update Flow

```
Admin (Frontend)
       │
       │ 1. View All Donations
       │    GET /donations
       ▼
   AdminDashboard.js
       │
       │ 2. Display Table with
       │    Status Dropdowns
       ▼
   Status Dropdown
       │
       │ 3. Select New Status
       │    (In Transit / Delivered)
       ▼
   onChange Handler
       │
       │ 4. Update Status
       │    PUT /update_status/{id}?status=...
       ▼
   Backend API
       │
       │ 5. Validate Status
       │    Update Database
       ▼
   SQLite Database
       │
       │ 6. Success Response
       ▼
   Frontend (UI Update + Alert)
```

## 🧠 AI Severity Analysis Logic

```
Input Text
    │
    │ 1. Convert to lowercase
    ▼
Text Preprocessing
    │
    │ 2. Check for keywords
    ▼
┌───────────────────────────────────────┐
│     Keyword Pattern Matching          │
│                                       │
│  High Severity Words:                 │
│  ✓ severe, collapsed, injured         │
│  ✓ critical, emergency, casualties    │
│  ✓ trapped, destroyed, death          │
│                                       │
│  Medium Severity Words:               │
│  ✓ damaged, flooded, broken           │
│  ✓ shortage, homeless, stranded       │
│  ✓ urgent, need help                  │
│                                       │
│  Low Severity Words:                  │
│  ✓ minor, slight, small               │
│  ✓ manageable                         │
└───────────────────────────────────────┘
    │
    │ 3. Count matches
    ▼
Score Calculation
    │
    │ High:   0.7 - 1.0
    │ Medium: 0.4 - 0.7
    │ Low:    0.1 - 0.4
    ▼
┌───────────────────────────────────────┐
│         Return Analysis               │
│                                       │
│  {                                    │
│    "severity": "High",                │
│    "score": 0.85,                     │
│    "confidence": 0.87,                │
│    "color": "#ef4444"                 │
│  }                                    │
└───────────────────────────────────────┘
```

## 🔄 Component Hierarchy

```
App.js
├── Router
│   └── Routes
│       ├── Home.js
│       │   └── Hero Section
│       │   └── Feature Cards
│       │   └── CTA Buttons
│       │
│       ├── ReportForm.js
│       │   ├── User Info Form
│       │   ├── Disaster Description
│       │   ├── Location Input
│       │   └── Needs Input
│       │   └── Image Upload
│       │
│       ├── DonorDashboard.js
│       │   ├── Filter Buttons
│       │   ├── Report Cards Grid
│       │   │   └── Severity Badge
│       │   │   └── Report Details
│       │   │   └── Donate Button
│       │   └── Donation Modal
│       │       └── Donation Form
│       │
│       └── AdminDashboard.js
│           ├── Statistics Cards
│           ├── Donations Table
│           │   └── Status Dropdown
│           └── Reports Overview
│               └── Report Cards
│
└── Navigation Bar
    ├── Logo
    └── Nav Links
```

## 🗂️ File Structure

```
Res4/
│
├── backend/
│   ├── main.py                 # FastAPI app + all routes
│   ├── models.py              # SQLAlchemy models (User, Report, Donation)
│   ├── schemas.py             # Pydantic validation schemas
│   ├── database.py            # Database connection & session
│   ├── ai_analyzer.py         # AI severity analysis logic
│   ├── requirements.txt       # Python dependencies
│   ├── disaster_management.db # SQLite database (auto-created)
│   └── uploads/               # Uploaded images (auto-created)
│
├── frontend/
│   ├── public/
│   │   └── index.html         # HTML template
│   │
│   ├── src/
│   │   ├── components/
│   │   │   ├── Home.js              # Landing page
│   │   │   ├── ReportForm.js        # Victim report form
│   │   │   ├── DonorDashboard.js    # Donor interface
│   │   │   └── AdminDashboard.js    # Admin panel
│   │   │
│   │   ├── services/
│   │   │   └── api.js               # Axios API client
│   │   │
│   │   ├── App.js                   # Main app + routing
│   │   ├── App.css                  # All styles
│   │   └── index.js                 # React entry point
│   │
│   └── package.json           # Node dependencies
│
├── README.md                  # Full documentation
├── QUICKSTART.md             # Quick start guide
├── SAMPLE_DATA.md            # Test data examples
├── ARCHITECTURE.md           # This file
├── start-backend.ps1         # Backend startup script
└── start-frontend.ps1        # Frontend startup script
```

## 🔐 API Endpoints Reference

### User Management
| Method | Endpoint | Description | Request Body | Response |
|--------|----------|-------------|--------------|----------|
| POST | /users | Create user | {name, email, role} | User object |
| GET | /users | Get all users | - | User array |
| GET | /users/{id} | Get user by ID | - | User object |

### Report Management
| Method | Endpoint | Description | Request Body | Response |
|--------|----------|-------------|--------------|----------|
| POST | /report | Submit report | {user_id, description, location, needs} | Report + AI severity |
| POST | /report/{id}/upload | Upload image | multipart/form-data | Upload status |
| GET | /reports | Get reports | ?verified_only=bool | Report array |
| GET | /reports/{id} | Get report by ID | - | Report object |
| PUT | /reports/{id}/verify | Verify report | - | Success message |

### Donation Management
| Method | Endpoint | Description | Request Body | Response |
|--------|----------|-------------|--------------|----------|
| POST | /donate | Create donation | {donor_id, report_id, amount, items} | Donation object |
| GET | /donations | Get all donations | - | Donation array |
| GET | /donations/{id} | Get donation by ID | - | Donation object |
| PUT | /update_status/{id} | Update status | ?status=string | Success message |

### AI Analysis
| Method | Endpoint | Description | Request Body | Response |
|--------|----------|-------------|--------------|----------|
| POST | /analyze_severity | Analyze text | {text: string} | {severity, score, confidence, color} |

## 🎨 Color Scheme

```
Primary Colors:
├── Blue (#3b82f6)      - Primary actions, links
├── Green (#10b981)     - Donate, success, low severity
├── Red (#ef4444)       - High severity alerts
├── Amber (#f59e0b)     - Medium severity, warnings
└── Gray (#6b7280)      - Text, borders, neutral

Background:
├── Light Gray (#f3f4f6) - Page background
└── White (#ffffff)      - Cards, forms

Severity Colors:
├── High:   #ef4444 (Red)
├── Medium: #f59e0b (Amber)
└── Low:    #10b981 (Green)
```

## 🚀 Technology Stack Details

### Backend Stack
- **FastAPI**: Modern, fast Python web framework
- **SQLAlchemy**: ORM for database operations
- **Pydantic**: Data validation and serialization
- **Uvicorn**: ASGI server for FastAPI
- **SQLite**: Lightweight SQL database

### Frontend Stack
- **React 18**: UI library with hooks
- **React Router v6**: Client-side routing
- **Axios**: HTTP client for API calls
- **CSS3**: Modern styling (no external frameworks)

### Development Tools
- **Hot Reload**: Both frontend and backend
- **CORS**: Enabled for local development
- **API Docs**: Auto-generated with FastAPI
- **Error Handling**: Comprehensive try-catch blocks

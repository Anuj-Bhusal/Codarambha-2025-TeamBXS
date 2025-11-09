# 🌍 AI in Disaster Risk Management - MVP

A hackathon-ready Platform-as-a-Service (PaaS) web application that connects disaster victims with donors using AI-powered severity analysis.

## 📋 Features

### Victim Side
- Report disaster situations with text, location, and optional images
- AI analyzes severity automatically (Low, Medium, High)
- Specify needs (food, water, medical supplies, shelter)

### Donor Side
- Browse all verified disaster reports
- Filter by severity level
- Donate supplies or funds to specific reports
- Track donation status

### Admin Side
- View all reports and donations
- Update donation status (Pending → In Transit → Delivered)
- Monitor AI severity predictions
- Dashboard with statistics

## 🛠️ Tech Stack

- **Frontend**: React 18, React Router, Axios
- **Backend**: FastAPI, SQLAlchemy
- **Database**: SQLite
- **AI**: Simple NLP-based keyword matching for severity analysis

## 📁 Project Structure

```
Res4/
├── backend/
│   ├── main.py              # FastAPI application and routes
│   ├── models.py            # SQLAlchemy database models
│   ├── schemas.py           # Pydantic schemas for validation
│   ├── database.py          # Database configuration
│   ├── ai_analyzer.py       # AI severity analysis logic
│   ├── requirements.txt     # Python dependencies
│   └── uploads/             # Uploaded images (auto-created)
│
└── frontend/
    ├── public/
    │   └── index.html
    ├── src/
    │   ├── components/
    │   │   ├── Home.js              # Landing page
    │   │   ├── ReportForm.js        # Disaster report form
    │   │   ├── DonorDashboard.js    # Donor view with reports
    │   │   └── AdminDashboard.js    # Admin panel
    │   ├── services/
    │   │   └── api.js               # API service layer
    │   ├── App.js                   # Main app with routing
    │   ├── App.css                  # Styles
    │   └── index.js                 # Entry point
    └── package.json
```

## 🚀 Setup Instructions

### Prerequisites
- Python 3.8+ installed
- Node.js 16+ and npm installed
- PowerShell or Command Prompt

### Backend Setup

1. Open PowerShell and navigate to the backend directory:
```powershell
cd backend
```

2. Create a virtual environment (recommended):
```powershell
python -m venv venv
.\venv\Scripts\Activate.ps1
```

3. Install Python dependencies:
```powershell
pip install -r requirements.txt
```

4. Start the FastAPI server:
```powershell
uvicorn main:app --reload
```

The backend will be running at `http://localhost:8000`

**API Documentation**: Visit `http://localhost:8000/docs` for interactive API docs

### Frontend Setup

1. Open a **new PowerShell window** and navigate to the frontend directory:
```powershell
cd frontend
```

2. Install Node dependencies:
```powershell
npm install
```

3. Start the React development server:
```powershell
npm start
```

The frontend will open automatically at `http://localhost:3000`

## 🎯 How to Use

### 1. Report a Disaster (Victim)
- Navigate to "Report Disaster"
- Fill in your details, describe the situation, and location
- The AI will automatically analyze severity
- Submit the report

### 2. Browse & Donate (Donor)
- Go to "Donate" page
- Filter reports by severity (High/Medium/Low)
- Click "Donate Now" on any report
- Enter your details and donation amount/items
- Submit donation

### 3. Manage Donations (Admin)
- Visit "Admin" page
- View statistics dashboard
- Update donation status using dropdowns
- Monitor all reports and their AI severity scores

## 🧪 Testing the Application

### Sample Test Flow

1. **Create a High-Severity Report**:
   - Name: John Doe
   - Email: john@example.com
   - Description: "Severe flooding, several buildings collapsed, people injured and trapped"
   - Location: Manila, Philippines
   - Needs: emergency medical supplies, food, water

2. **Create a Medium-Severity Report**:
   - Name: Jane Smith
   - Email: jane@example.com
   - Description: "Heavy rain damaged our homes and flooded the streets"
   - Location: Mumbai, India
   - Needs: shelter, blankets, food

3. **Make a Donation**:
   - Go to Donor Dashboard
   - Filter by "High"
   - Click donate on the first report
   - Enter donor details and amount

4. **Update Status (Admin)**:
   - Go to Admin Dashboard
   - Change donation status from "Pending" to "In Transit"
   - Observe the status update

## 🤖 AI Severity Analysis

The AI analyzer uses keyword-based NLP to classify severity:

**High Severity** (Red):
- Keywords: severe, collapsed, injured, critical, emergency, death, casualties, trapped, life-threatening, destroyed
- Score: 0.7 - 1.0
- Confidence: 75% - 95%

**Medium Severity** (Amber):
- Keywords: damaged, flooded, broken, shortage, need help, urgent, lost, homeless, stranded
- Score: 0.4 - 0.7
- Confidence: 65% - 75%

**Low Severity** (Green):
- Keywords: minor, slight, small, manageable
- Score: 0.1 - 0.4
- Confidence: 55% - 70%

## 📊 API Endpoints

### Users
- `POST /users` - Create a new user
- `GET /users` - Get all users
- `GET /users/{user_id}` - Get specific user

### Reports
- `POST /report` - Submit disaster report (auto-analyzes severity)
- `POST /report/{report_id}/upload` - Upload image for report
- `GET /reports` - Get all verified reports
- `GET /reports/{report_id}` - Get specific report
- `PUT /reports/{report_id}/verify` - Verify a report (admin)

### Donations
- `POST /donate` - Create a donation
- `GET /donations` - Get all donations
- `GET /donations/{donation_id}` - Get specific donation
- `PUT /update_status/{donation_id}` - Update donation status (admin)

### AI Analysis
- `POST /analyze_severity` - Analyze text severity

## 🎨 UI Features

- Clean, modern design with intuitive navigation
- Color-coded severity badges (Red/Amber/Green)
- Responsive layout for mobile and desktop
- Real-time filtering and search
- Modal dialogs for donations
- Admin statistics dashboard
- Loading states and error handling

## 💾 Database Schema

### Users Table
- id, name, email, role, created_at

### Reports Table
- id, user_id, description, location, latitude, longitude, image_path, severity, severity_score, needs, verified, created_at

### Donations Table
- id, donor_id, report_id, amount, items, status, created_at

## 🐛 Troubleshooting

### Backend Issues

**Error: Module not found**
```powershell
pip install -r requirements.txt
```

**Port 8000 already in use**
```powershell
uvicorn main:app --reload --port 8001
```
Then update frontend API URL in `src/services/api.js`

**Database errors**
Delete the `disaster_management.db` file and restart the backend

### Frontend Issues

**Error: Cannot find module**
```powershell
rm -r node_modules
npm install
```

**CORS errors**
Ensure backend is running on port 8000 and CORS is configured correctly

**Port 3000 already in use**
The app will prompt to use a different port (press Y)

## 📝 Sample JSON Data

### Sample Report Request
```json
{
  "user_id": 1,
  "description": "Severe earthquake, multiple buildings collapsed, urgent medical help needed",
  "location": "Tokyo, Japan",
  "latitude": 35.6762,
  "longitude": 139.6503,
  "needs": "medical supplies, search and rescue, food, water"
}
```

### Sample Donation Request
```json
{
  "donor_id": 2,
  "report_id": 1,
  "amount": 500.00,
  "items": "50 bottles of water, 30 first aid kits"
}
```

### Sample Severity Analysis Response
```json
{
  "severity": "High",
  "score": 0.85,
  "confidence": 0.87,
  "color": "#ef4444"
}
```

## 🎓 Hackathon Demo Tips

1. **Pre-load Sample Data**: Create 2-3 reports before demo
2. **Show AI in Action**: Demonstrate how different keywords affect severity
3. **Live Flow**: Report → AI Analysis → Donor → Admin tracking
4. **Highlight Features**: 
   - Real-time severity analysis
   - Color-coded priorities
   - End-to-end donation tracking
   - Admin oversight capabilities

## 🚀 Future Enhancements

- Real map integration (Google Maps/Mapbox)
- Email notifications for donors
- Advanced NLP using transformers
- Image analysis for severity
- User authentication and authorization
- Payment gateway integration
- Mobile app version
- Real-time chat support
- Multi-language support

## 📄 License

This is a hackathon MVP project. Free to use and modify.

## 👥 Support

For issues or questions during development:
1. Check the API docs at `http://localhost:8000/docs`
2. Review console logs in browser DevTools
3. Check terminal output for backend errors

---

**Built for Hackathon**: AI in Disaster Risk Management
**Version**: 1.0.0
**Ready to Demo**: ✅

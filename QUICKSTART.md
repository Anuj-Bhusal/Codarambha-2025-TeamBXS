# Quick Start Guide

## 🚀 Get Started in 5 Minutes

### Step 1: Start Backend (Terminal 1)

```powershell
cd c:\Users\ACER\OneDrive\Desktop\Res4\backend
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn main:app --reload
```

✅ Backend running at: http://localhost:8000

### Step 2: Start Frontend (Terminal 2 - New Window)

```powershell
cd c:\Users\ACER\OneDrive\Desktop\Res4\frontend
npm install
npm start
```

✅ Frontend running at: http://localhost:3000

### Step 3: Test the Application

1. **Report a Disaster**:
   - Click "Report a Disaster"
   - Fill in the form
   - Use keywords like "severe", "collapsed", "injured" for high severity
   - Submit and see AI analysis

2. **Browse as Donor**:
   - Click "Explore Donation Opportunities"
   - Filter by severity
   - Click "Donate Now" on any report

3. **Admin Panel**:
   - Click "Admin" in navigation
   - See all donations and reports
   - Update donation status using dropdowns

## 🎯 Demo Keywords for AI Testing

### High Severity (Red Badge)
Use these words in description:
- severe, collapsed, injured
- critical, emergency, casualties
- trapped, destroyed, death

### Medium Severity (Amber Badge)
Use these words:
- damaged, flooded, broken
- shortage, homeless, stranded
- urgent, need help

### Low Severity (Green Badge)
Use these words:
- minor, slight, small
- manageable

## � NEW: Authentication & Tracking

### Demo Accounts (Quick Login Available)

**Admin Account:**
- Email: admin@disasterrelief.org
- Password: admin123
- Access: Full admin control

**Donor Account:**
- Email: sarah.johnson@donor.org
- Password: donor123
- Access: Make and track donations

**Donor Account 2:**
- Email: michael.chen@donor.org
- Password: donor123

**Victim Account:**
- Email: john.doe@victim.org
- Password: victim123

### New Features

1. **Login System** - Go to `/login` and use quick login buttons
2. **Auto-Fill Forms** - Logged-in donors have info auto-filled
3. **Donation Tracking** - See progress: Pending → In Transit → Delivered
4. **My Donations Page** - Visual tracking dashboard for donors
5. **Protected Routes** - Role-based access control

### Quick Test Flow

1. Login as donor (click quick login button)
2. Go to "Donate" page
3. Click "Donate Now" - notice auto-filled name/email!
4. Submit donation
5. Redirected to "My Donations" - see progress bar
6. Login as admin
7. Update donation status in admin panel
8. Login as donor again - see updated progress!

## �📊 Quick Test Data

### Test Report 1 (High)
- **Name**: John Doe
- **Email**: john@test.com
- **Description**: "Severe earthquake, buildings collapsed, people injured and trapped"
- **Location**: Tokyo, Japan
- **Needs**: medical supplies, food, water

### Test Report 2 (Medium)
- **Name**: Jane Smith
- **Email**: jane@test.com
- **Description**: "Flooding damaged homes, families homeless and stranded"
- **Location**: Mumbai, India
- **Needs**: shelter, blankets, food

### Test Donation
- **Donor Name**: Sarah Johnson
- **Email**: sarah@donor.com
- **Amount**: $500
- **Items**: water bottles, medical kit

## 🐛 Common Issues

**Backend won't start?**
```powershell
pip install fastapi uvicorn sqlalchemy pydantic python-multipart
```

**Frontend won't start?**
```powershell
rm -r node_modules
npm install
```

**CORS error?**
- Make sure backend is running on port 8000
- Refresh the frontend page

**Database error?**
- Delete `backend/disaster_management.db`
- Restart backend

## 📱 Features to Demonstrate

1. ✅ AI-powered severity analysis
2. ✅ Color-coded priority levels
3. ✅ Donor filtering by severity
4. ✅ Admin status tracking
5. ✅ Real-time dashboard statistics
6. ✅ End-to-end donation flow

## 🎬 Perfect Demo Flow

1. **Start**: Show home page → explain the concept
2. **Victim**: Submit a high-severity report → AI assigns "High"
3. **Donor**: Browse reports → filter → make donation
4. **Admin**: Update status to "In Transit" → then "Delivered"
5. **Stats**: Show admin dashboard with live statistics

## 🔗 Important URLs

- Frontend: http://localhost:3000
- Backend API: http://localhost:8000
- API Docs: http://localhost:8000/docs
- Health Check: http://localhost:8000/health

---

**Ready to go!** 🚀 Your hackathon MVP is set up and ready to demo.

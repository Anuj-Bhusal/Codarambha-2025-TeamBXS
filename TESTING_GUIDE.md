# Testing Guide - Victim Donation Tracking

## Issue Fixed
The ReportForm now correctly uses the logged-in user's ID when creating reports, so victims can see their reports in "My Reports".

## How to Test the Complete Flow

### Step 1: Login as Victim
1. Go to the Login page
2. Click "Quick Login: John Doe (Victim)" or manually enter:
   - Email: `john.doe@victim.org`
   - Password: `victim123`

### Step 2: Report a Disaster
1. Click "Report Disaster" in the navigation
2. Notice that Name and Email are auto-filled and disabled (using your account info)
3. Fill in the disaster details:
   - **Description**: "Severe flooding in residential area. Many houses damaged and families displaced."
   - **Location**: Either:
     - Click "📍 Use My Location" to get your current location, OR
     - Type a location (e.g., "Manila, Philippines") and select from dropdown
   - **Needs**: "Food, water, medical supplies, temporary shelter"
   - **Image**: (optional) Upload a photo
4. Click "Submit Report"
5. You should see: "Report submitted successfully! Severity assessed as: High/Medium/Low"

### Step 3: Login as Donor
1. Logout (click Logout in navigation)
2. Login as donor:
   - Email: `sarah.johnson@donor.org`
   - Password: `donor123`
   - Or use "Quick Login: Sarah Johnson (Donor)"

### Step 4: Make a Donation
1. Click "Donate" in navigation
2. You'll see the disaster report you just created
3. Click "Donate" button on that report
4. Notice Name and Email are auto-filled
5. Fill in donation details:
   - **Items**: "100 bottles of water, 50 food packs, 20 blankets"
   - **Amount**: 5000
6. Click "Submit Donation"
7. You'll be redirected to "My Donations" page
8. You should see your donation with status "Pending"

### Step 5: Check Victim's View
1. Logout
2. Login as victim again (john.doe@victim.org / victim123)
3. Click "My Reports" in navigation
4. You should now see:
   - Your disaster report
   - The donation from Sarah Johnson
   - Status: Pending (yellow/orange badge)
   - Progress bar showing the donation status

### Step 6: Update Donation Status (Admin)
1. Logout
2. Login as admin:
   - Email: `admin@disasterrelief.org`
   - Password: `admin123`
3. Click "Admin" in navigation
4. Find the donation you created
5. Click "Update Status" and change from "Pending" → "In Transit"
6. Click "Update Status" again and change to "Delivered"

### Step 7: Verify Status Updates
1. Logout
2. Login as victim (john.doe@victim.org)
3. Go to "My Reports"
4. The donation should now show:
   - Status: Delivered (green badge)
   - Progress bar: 100% complete
   - Green pulsing badge showing donation count

## Demo Account Credentials

| Role   | Name           | Email                        | Password  | ID  |
|--------|----------------|------------------------------|-----------|-----|
| Admin  | Admin User     | admin@disasterrelief.org     | admin123  | 1   |
| Donor  | Sarah Johnson  | sarah.johnson@donor.org      | donor123  | 2   |
| Donor  | Michael Chen   | michael.chen@donor.org       | donor123  | 3   |
| Victim | John Doe       | john.doe@victim.org          | victim123 | 4   |

## What Changed

### 1. ReportForm.js
- Added `useAuth` hook to get logged-in user
- Auto-fills name and email for authenticated users
- Disables name/email fields when logged in
- Uses correct `user.id` when creating reports
- Shows green checkmarks for auto-filled fields

### 2. Location Features
- Added "Use My Location" button to get GPS coordinates
- Added location search with autocomplete dropdown
- Auto-fills latitude/longitude from either method
- Made lat/long fields read-only (auto-filled only)

### 3. MyReports.js
- Filters reports by `user_id === logged-in user.id`
- Shows all donations for each report
- Displays donor names
- Visual status tracking (Pending/In Transit/Delivered)
- Statistics showing total donations and amounts

## Troubleshooting

### If "My Reports" shows "No reports yet":
1. Make sure you're logged in as the victim BEFORE reporting the disaster
2. Check that the report was created with the correct user_id
3. Try creating a new report while logged in as victim

### If donations don't show:
1. Make sure the donation was created for the correct report_id
2. Check that the donor submitted the donation successfully
3. Refresh the "My Reports" page

### If backend isn't running:
```powershell
cd c:\Users\ACER\OneDrive\Desktop\Res4
.\start-backend.ps1
```

### If frontend isn't running:
```powershell
cd c:\Users\ACER\OneDrive\Desktop\Res4
.\start-frontend.ps1
```

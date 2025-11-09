# Sample Data for Testing

## Sample Users

### Victim User
```json
{
  "name": "John Doe",
  "email": "john.doe@example.com",
  "role": "victim"
}
```

### Donor User
```json
{
  "name": "Sarah Johnson",
  "email": "sarah.johnson@example.com",
  "role": "donor"
}
```

### Admin User
```json
{
  "name": "Admin User",
  "email": "admin@disasterrelief.org",
  "role": "admin"
}
```

## Sample Disaster Reports

### High Severity Report 1
```json
{
  "user_id": 1,
  "description": "Severe earthquake struck at 3 AM. Multiple buildings collapsed in downtown area. Many people are trapped under debris. Critical injuries reported. Emergency medical assistance urgently needed.",
  "location": "Tokyo, Japan",
  "latitude": 35.6762,
  "longitude": 139.6503,
  "needs": "medical supplies, search and rescue teams, heavy machinery, food, water"
}
```

**Expected AI Analysis**: Severity = High (0.8-0.9 score)

### High Severity Report 2
```json
{
  "user_id": 1,
  "description": "Hurricane destroyed our village. Homes are completely destroyed. Several casualties and many injured. Life-threatening situation with no access to clean water or medical care.",
  "location": "Florida Keys, USA",
  "latitude": 24.5551,
  "longitude": -81.7800,
  "needs": "emergency shelter, medical teams, clean water, food supplies, generators"
}
```

**Expected AI Analysis**: Severity = High (0.85-0.95 score)

### Medium Severity Report 1
```json
{
  "user_id": 1,
  "description": "Heavy flooding damaged over 200 homes in our neighborhood. Streets are flooded and we lost electricity. Many families are homeless and stranded without food.",
  "location": "Mumbai, India",
  "latitude": 19.0760,
  "longitude": 72.8777,
  "needs": "temporary shelter, blankets, dry food, drinking water, portable stoves"
}
```

**Expected AI Analysis**: Severity = Medium (0.5-0.6 score)

### Medium Severity Report 2
```json
{
  "user_id": 1,
  "description": "Wildfire damaged forest area and nearby homes. Smoke causing health issues. Several families evacuated. Urgent need for respiratory masks and temporary housing.",
  "location": "California, USA",
  "latitude": 37.7749,
  "longitude": -122.4194,
  "needs": "respiratory masks, temporary shelter, water, medical supplies"
}
```

**Expected AI Analysis**: Severity = Medium (0.55-0.65 score)

### Low Severity Report
```json
{
  "user_id": 1,
  "description": "Minor landslide blocked the main road to our village. No injuries, but we need help clearing the debris and accessing food supplies.",
  "location": "Kathmandu, Nepal",
  "latitude": 27.7172,
  "longitude": 85.3240,
  "needs": "road clearing equipment, food supplies for 2 weeks"
}
```

**Expected AI Analysis**: Severity = Low (0.3-0.4 score)

## Sample Donations

### Large Financial Donation
```json
{
  "donor_id": 2,
  "report_id": 1,
  "amount": 5000.00,
  "items": null
}
```

### Supply Donation
```json
{
  "donor_id": 2,
  "report_id": 1,
  "amount": null,
  "items": "100 bottles of water, 50 first aid kits, 30 blankets, 20 flashlights"
}
```

### Combined Donation
```json
{
  "donor_id": 2,
  "report_id": 2,
  "amount": 1500.00,
  "items": "Medical supplies kit, 10 tents, portable water purifier"
}
```

### Small Donation
```json
{
  "donor_id": 2,
  "report_id": 3,
  "amount": 250.00,
  "items": "5 sleeping bags, 10 canned food boxes"
}
```

## Testing Scenarios

### Scenario 1: Complete Victim-to-Donor Flow

1. **Create Victim User**:
   - POST /users with victim data
   - Save returned user_id

2. **Submit Report**:
   - POST /report with high severity description
   - Note the AI-assigned severity
   - Save report_id

3. **View Reports** (as Donor):
   - GET /reports?verified_only=true
   - Filter by severity = "High"

4. **Create Donor User**:
   - POST /users with donor data
   - Save donor_id

5. **Make Donation**:
   - POST /donate linking donor to report
   - Status should be "Pending"

6. **Admin Updates Status**:
   - PUT /update_status/{donation_id}?status=In Transit
   - Verify status changed

7. **Mark as Delivered**:
   - PUT /update_status/{donation_id}?status=Delivered
   - Complete the cycle

### Scenario 2: AI Severity Testing

Test different keywords to verify AI classification:

**High Severity Keywords**:
```json
{"text": "Severe building collapse with many injured and trapped victims"}
{"text": "Critical emergency - destroyed infrastructure, casualties reported"}
{"text": "Life-threatening situation with emergency medical needs"}
```

**Medium Severity Keywords**:
```json
{"text": "Homes damaged by flooding, families homeless and stranded"}
{"text": "Urgent shortage of food and water after storm damage"}
{"text": "Area flooded, broken infrastructure, need help"}
```

**Low Severity Keywords**:
```json
{"text": "Minor damage to property, small repair needed"}
{"text": "Slight flooding, manageable situation"}
{"text": "Small landslide, no major issues"}
```

### Scenario 3: Admin Dashboard Testing

1. Create 5-10 reports with varying severities
2. Create 3-5 donations linked to different reports
3. Access admin dashboard to view:
   - Total reports count
   - Total donations count
   - Pending donations count
   - Delivered donations count
4. Test status updates for each donation
5. Verify statistics update in real-time

## Quick Test Commands (using curl or PowerShell)

### Create a User
```powershell
$body = @{
    name = "Test User"
    email = "test@example.com"
    role = "victim"
} | ConvertTo-Json

Invoke-RestMethod -Uri "http://localhost:8000/users" -Method Post -Body $body -ContentType "application/json"
```

### Create a Report
```powershell
$body = @{
    user_id = 1
    description = "Severe earthquake with collapsed buildings and injured people"
    location = "San Francisco, USA"
    latitude = 37.7749
    longitude = -122.4194
    needs = "medical supplies, food, water"
} | ConvertTo-Json

Invoke-RestMethod -Uri "http://localhost:8000/report" -Method Post -Body $body -ContentType "application/json"
```

### Get All Reports
```powershell
Invoke-RestMethod -Uri "http://localhost:8000/reports" -Method Get
```

### Create a Donation
```powershell
$body = @{
    donor_id = 2
    report_id = 1
    amount = 1000.00
    items = "50 bottles of water, medical kit"
} | ConvertTo-Json

Invoke-RestMethod -Uri "http://localhost:8000/donate" -Method Post -Body $body -ContentType "application/json"
```

### Analyze Severity
```powershell
$body = @{
    text = "Severe emergency with multiple casualties and critical injuries"
} | ConvertTo-Json

Invoke-RestMethod -Uri "http://localhost:8000/analyze_severity" -Method Post -Body $body -ContentType "application/json"
```

## Database Reset

If you need to start fresh:

1. Stop the backend server (Ctrl+C)
2. Delete the `disaster_management.db` file in the backend directory
3. Restart the server - database will be recreated automatically
4. Re-add sample data

## Expected Results Summary

| Report Description | Expected Severity | Score Range | Confidence |
|-------------------|------------------|-------------|------------|
| "severe collapsed injured" | High | 0.8-0.9 | 75-90% |
| "damaged flooded homeless" | Medium | 0.5-0.6 | 65-75% |
| "minor slight small" | Low | 0.1-0.3 | 55-70% |
| Generic text without keywords | Low-Medium | 0.3-0.5 | 55-65% |

## Pro Tips for Demo

1. **Pre-populate Data**: Before your demo, add 2-3 reports with different severities
2. **Show Real-time**: Submit a new report during demo to show AI analysis live
3. **Color Coding**: Highlight the color-coded severity badges
4. **End-to-End**: Show complete flow: Report → Analysis → Donation → Status Update
5. **Statistics**: Admin dashboard shows impressive metrics
6. **Filtering**: Demonstrate severity filtering in donor dashboard

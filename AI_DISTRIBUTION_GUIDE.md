# AI-Powered Donation Distribution Setup Guide

## Overview
This feature uses **Google Gemini AI** to intelligently match donations with disaster reports based on needs analysis. When donors don't select a specific report, the AI analyzes their donation items and finds the most suitable disaster location.

## Features

### 🤖 AI Smart Distribution
- Analyzes donation items (e.g., "tents, blankets, food")
- Compares against all disaster reports
- Matches based on:
  - Item-need compatibility
  - Disaster severity
  - Description analysis
  - Practical suitability

### 💡 Examples of Smart Matching
- **Temporary shelter/tents** → Earthquake/flood victims with uninhabitable homes
- **Food & water** → High severity disasters with urgent needs
- **Medical supplies** → Disasters mentioning injuries
- **Blankets/clothing** → Cold weather or displacement situations
- **Building materials** → Structural damage from earthquakes/storms

### 🎯 Fallback System
- If AI is unavailable (no API key or error), uses rule-based keyword matching
- Ensures donations always get distributed even without AI

## Setup Instructions

### Step 1: Get Your Free Gemini API Key

1. Go to **Google AI Studio**: https://makersuite.google.com/app/apikey
2. Sign in with your Google account
3. Click **"Get API Key"** or **"Create API Key"**
4. Copy your API key (starts with `AIza...`)

**Important:** The API is FREE with generous limits:
- 60 requests per minute
- 1,500 requests per day
- No credit card required

### Step 2: Set Up Environment Variable

#### On Windows (PowerShell):

1. **Option A: Set for current session** (temporary)
```powershell
$env:GEMINI_API_KEY = "YOUR_API_KEY_HERE"
```

2. **Option B: Set permanently** (recommended)
```powershell
# Add to your PowerShell profile
notepad $PROFILE

# Add this line to the file:
$env:GEMINI_API_KEY = "YOUR_API_KEY_HERE"
```

3. **Option C: Set as system environment variable**
   - Right-click "This PC" → Properties
   - Advanced system settings → Environment Variables
   - New System Variable:
     - Name: `GEMINI_API_KEY`
     - Value: `YOUR_API_KEY_HERE`

#### On Linux/Mac (Bash):

```bash
# Add to ~/.bashrc or ~/.zshrc
export GEMINI_API_KEY="YOUR_API_KEY_HERE"

# Reload
source ~/.bashrc
```

### Step 3: Install Python Dependencies

```powershell
cd c:\Users\ACER\OneDrive\Desktop\Res4\backend
pip install google-generativeai==0.3.1
```

Or install all backend requirements:

```powershell
cd c:\Users\ACER\OneDrive\Desktop\Res4\backend
pip install -r requirements.txt
```

### Step 4: Restart Backend Server

```powershell
cd c:\Users\ACER\OneDrive\Desktop\Res4
.\start-backend.ps1
```

## How to Use

### For Donors:

1. **Login as a donor** (or use without login)
2. Go to **"Donate"** page
3. Click **"🎯 Let AI Choose for Me"** button
4. Fill in:
   - Your name and email
   - **Items to donate** (be descriptive!)
     - ✅ Good: "50 waterproof tents, 100 sleeping bags, portable generators"
     - ❌ Bad: "stuff"
5. Click **"🎯 Get AI Recommendation"**
6. AI will analyze and show the best matched disaster report
7. Review the recommendation and submit donation

### Example Workflow:

```
Donor Input:
- Items: "Medical supplies, first aid kits, antibiotics, bandages"
- Amount: $5000

AI Analysis:
- Scans all disaster reports
- Finds: "Earthquake in Manila - many injured, urgent medical needs"
- Matches based on: injury mentions + medical needs + high severity

Result:
✨ AI Matched Your Donation
Location: Manila, Philippines
Severity: High
Needs: Medical supplies, food, water, shelter
```

## Testing the Feature

### Test Scenario 1: Shelter Items
```
Items: "50 waterproof tents, 100 sleeping bags, 200 blankets"
Expected: Should match floods/earthquakes with displaced people
```

### Test Scenario 2: Medical Supplies
```
Items: "First aid kits, antibiotics, medical equipment, bandages"
Expected: Should match disasters mentioning injuries/medical needs
```

### Test Scenario 3: Food & Water
```
Items: "500 bottles of water, 200 food packs, rice, canned goods"
Expected: Should match high severity disasters or recent reports
```

## Troubleshooting

### Issue: "AI recommendation unavailable"
**Solution:** 
- Check if `GEMINI_API_KEY` is set: `echo $env:GEMINI_API_KEY`
- Verify API key is valid at https://makersuite.google.com/app/apikey
- Check backend logs for errors
- Fallback matching will still work!

### Issue: Backend won't start
**Solution:**
```powershell
# Ensure google-generativeai is installed
pip install google-generativeai==0.3.1

# Check Python can import it
python -c "import google.generativeai; print('OK')"
```

### Issue: AI gives poor recommendations
**Solution:**
- Be more descriptive with donation items
- Include quantities and types
- The AI learns from patterns, so detailed descriptions help!

## API Limits & Costs

### Free Tier (Google AI Studio):
- ✅ **60 requests per minute**
- ✅ **1,500 requests per day**
- ✅ **No credit card required**
- ✅ **No expiration**

For this hackathon demo, the free tier is MORE than sufficient!

### Upgrading:
If you ever need more (unlikely for this demo):
- Upgrade to Google Cloud Vertex AI
- Pay-as-you-go pricing
- Much higher limits

## Architecture

```
┌─────────────────┐
│  Donor enters   │
│  donation items │
└────────┬────────┘
         │
         ▼
┌─────────────────────────────────┐
│  Frontend calls                 │
│  /donations/recommend-report    │
└────────┬────────────────────────┘
         │
         ▼
┌────────────────────────────────────┐
│  Backend: ai_distribution.py       │
│  - Prepares report summaries       │
│  - Creates prompt for Gemini       │
│  - Calls Gemini API                │
│  - Parses AI response              │
└────────┬───────────────────────────┘
         │
         ▼
┌─────────────────────────────────────┐
│  Gemini AI analyzes:                │
│  1. Item-need matching              │
│  2. Severity priority               │
│  3. Description relevance           │
│  4. Practical suitability           │
└────────┬────────────────────────────┘
         │
         ▼
┌─────────────────────────────┐
│  Returns recommended        │
│  report ID + reasoning      │
└────────┬────────────────────┘
         │
         ▼
┌─────────────────────────────┐
│  Frontend shows match       │
│  Donor confirms & donates   │
└─────────────────────────────┘
```

## Files Modified

- ✅ `backend/ai_distribution.py` - NEW: AI matching logic
- ✅ `backend/requirements.txt` - Added google-generativeai
- ✅ `backend/main.py` - Added /donations/recommend-report endpoint
- ✅ `frontend/src/services/api.js` - Added getRecommendedReport()
- ✅ `frontend/src/components/DonorDashboard.js` - Added AI distribution UI

## Security Notes

- ⚠️ Never commit API keys to Git
- ⚠️ Use environment variables only
- ⚠️ For production: use secrets management (Azure Key Vault, AWS Secrets Manager)
- ✅ API key is server-side only (not exposed to frontend)

## Future Enhancements

1. **Learning from past donations** - Track which matches worked well
2. **Multi-language support** - Analyze reports in different languages
3. **Image analysis** - Use Gemini Vision to analyze disaster photos
4. **Sentiment analysis** - Prioritize based on urgency in descriptions
5. **Geographic proximity** - Consider donor location for logistics

---

**Questions?** Check the backend console logs for AI reasoning and confidence scores!

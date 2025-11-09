"""
AI-Powered Donation Distribution System
Uses Google Gemini AI to intelligently match donations with disaster reports
"""

import os
import json
from typing import List, Dict, Optional
from dotenv import load_dotenv
import google.generativeai as genai

# Load environment variables from .env file
load_dotenv()

# Configure Gemini API
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")

if GEMINI_API_KEY:
    genai.configure(api_key=GEMINI_API_KEY)
    print(f"✅ Gemini AI configured successfully (API key: {GEMINI_API_KEY[:20]}...)")
else:
    print("⚠️ No Gemini API key found. Using fallback distribution.")

def analyze_donation_for_distribution(
    donation_items: str,
    donation_amount: float,
    available_reports: List[Dict]
) -> Optional[int]:
    """
    Use Gemini AI to determine the best disaster report to send this donation to.
    
    Args:
        donation_items: Description of items being donated
        donation_amount: Monetary value of donation
        available_reports: List of disaster reports with their details
        
    Returns:
        The ID of the best matching report, or None if no API key
    """
    
    if not GEMINI_API_KEY:
        # Fallback to rule-based matching if no API key
        return fallback_distribution(donation_items, available_reports)
    
    try:
        # Prepare report summaries for the AI
        reports_summary = []
        for report in available_reports:
            reports_summary.append({
                "id": report.get("id"),
                "location": report.get("location", "Unknown"),
                "description": report.get("description", ""),
                "needs": report.get("needs", ""),
                "severity": report.get("severity", "Medium")
            })
        
        # Create the prompt for Gemini
        prompt = f"""You are an expert disaster relief coordinator. Your task is to match a donation with the most suitable disaster relief request by analyzing the EXACT items being donated and comparing them with the SPECIFIC needs requested in each disaster report.

DONATION ITEMS TO MATCH:
{donation_items}

MONETARY VALUE: ₹{donation_amount} (Nepali Rupees)

AVAILABLE DISASTER REPORTS WITH THEIR NEEDS:
{json.dumps(reports_summary, indent=2)}

TASK:
Carefully read the donation items and compare them word-by-word with the "needs" field of each disaster report. Find the report where the donation items MOST CLOSELY MATCH the requested needs.

MATCHING STRATEGY (IN ORDER OF PRIORITY):

1. **EXACT KEYWORD MATCHING** (Most Important):
   - Look for direct matches between donation items and the "needs" field
   - Example: If donation has "tents" and needs mentions "shelter/tents" → STRONG MATCH
   - Example: If donation has "medical supplies" and needs mentions "medical" → STRONG MATCH
   - Example: If donation has "food, water" and needs mentions "food, water" → STRONG MATCH

2. **SEMANTIC SIMILARITY**:
   - Match related items: "blankets" matches "warmth/clothing/shelter supplies"
   - Match synonyms: "medicine" matches "medical supplies/healthcare"
   - Match categories: "tents/tarps" matches "temporary shelter/housing"

3. **DESCRIPTION CONTEXT**:
   - If needs field doesn't specify, analyze the disaster description
   - Earthquake + "damaged homes" → shelter items highly relevant
   - Flood + "displaced families" → food, water, shelter
   - Health crisis → medical supplies priority

4. **SEVERITY WEIGHTING**:
   - High severity disasters get slight priority if items match multiple reports equally
   - But item-need match is MORE important than severity alone

EXAMPLES OF GOOD MATCHING:
- Donation: "50 tents, 100 sleeping bags, tarps"
  → Best Match: Report with needs = "temporary shelter, housing" (even if Medium severity)
  
- Donation: "medical kits, bandages, antibiotics"
  → Best Match: Report with needs = "medical supplies, healthcare" or description mentioning "injuries"
  
- Donation: "200 bottles water, 100 food packs, rice"
  → Best Match: Report with needs = "food, water, nutrition supplies"

- Donation: "blankets, warm clothing, heaters"
  → Best Match: Report with needs = "shelter, warmth, clothing" or cold weather disaster

RESPONSE FORMAT:
Respond with ONLY a valid JSON object (no markdown, no code blocks):
{{
    "recommended_report_id": <number>,
    "confidence": <number between 0-100>,
    "reasoning": "<explain which specific items matched which specific needs>"
}}

Choose the single best report ID based primarily on item-to-need matching."""

        # Call Gemini API
        model = genai.GenerativeModel('gemini-pro')
        response = model.generate_content(prompt)
        
        # Parse the response
        response_text = response.text.strip()
        
        # Extract JSON from response (handle markdown code blocks)
        if "```json" in response_text:
            response_text = response_text.split("```json")[1].split("```")[0].strip()
        elif "```" in response_text:
            response_text = response_text.split("```")[1].split("```")[0].strip()
        
        result = json.loads(response_text)
        
        recommended_id = result.get("recommended_report_id")
        confidence = result.get("confidence", 0)
        reasoning = result.get("reasoning", "")
        
        print(f"AI Distribution: Recommended Report #{recommended_id} (Confidence: {confidence}%)")
        print(f"Reasoning: {reasoning}")
        
        # Validate that the recommended ID exists in available reports
        if recommended_id and any(r.get("id") == recommended_id for r in available_reports):
            return recommended_id
        else:
            print("AI returned invalid report ID, using fallback")
            return fallback_distribution(donation_items, available_reports)
            
    except Exception as e:
        print(f"Error in AI distribution: {e}")
        return fallback_distribution(donation_items, available_reports)


def fallback_distribution(donation_items: str, available_reports: List[Dict]) -> Optional[int]:
    """
    Rule-based fallback distribution when AI is unavailable.
    Uses direct keyword matching between donation items and report needs.
    """
    
    if not available_reports:
        return None
    
    donation_lower = donation_items.lower()
    
    # Enhanced keyword mappings for better matching
    item_keywords = {
        "shelter": ["tent", "tarp", "shelter", "housing", "temporary shelter", "canvas", "sleeping bag", "mattress"],
        "medical": ["medical", "medicine", "first aid", "bandage", "hospital", "health", "antibiotic", "pharmacy", "doctor", "nurse", "kit"],
        "food": ["food", "meal", "rice", "grain", "nutrition", "canned", "ration", "bread", "flour", "cereal"],
        "water": ["water", "drinking water", "purification", "bottle", "aqua", "hydration"],
        "clothing": ["cloth", "blanket", "jacket", "warm", "sweater", "shirt", "pant", "shoe", "garment"],
        "tools": ["tool", "equipment", "generator", "repair", "hammer", "saw", "wrench", "flashlight", "battery"],
        "hygiene": ["soap", "sanitizer", "hygiene", "toilet", "sanitary", "clean", "disinfect", "towel"],
        "infant": ["baby", "infant", "formula", "diaper", "milk", "child"]
    }
    
    need_keywords = {
        "shelter": ["shelter", "house", "roof", "home", "displaced", "homeless", "housing", "tent", "temporary"],
        "medical": ["injur", "medical", "health", "sick", "hospital", "healthcare", "treatment", "medicine"],
        "food": ["food", "hungry", "starving", "meal", "nutrition", "eat", "sustenance"],
        "water": ["water", "thirst", "drinking", "hydration", "clean water"],
        "clothing": ["cloth", "cold", "blanket", "warm", "garment", "wear"],
        "rescue": ["rescue", "trapped", "stuck", "debris", "emergency"],
        "hygiene": ["hygiene", "sanitation", "clean", "toilet", "wash"],
        "infant": ["baby", "infant", "child", "mother", "family"]
    }
    
    # Score each report based on keyword matching
    best_score = -1
    best_report_id = None
    best_matches = []
    
    for report in available_reports:
        score = 0
        matches = []
        needs_lower = report.get("needs", "").lower()
        desc_lower = report.get("description", "").lower()
        combined_text = needs_lower + " " + desc_lower
        
        # Check item-need matches with detailed scoring
        for category, item_kws in item_keywords.items():
            # Check if donation contains items from this category
            donation_has_category = any(kw in donation_lower for kw in item_kws)
            
            if donation_has_category:
                # Check if report needs this category
                need_kws = need_keywords.get(category, [])
                
                # Direct keyword match in needs field (highest priority)
                needs_match = any(kw in needs_lower for kw in need_kws)
                if needs_match:
                    score += 15
                    matches.append(f"{category} items match needs field")
                
                # Match in description (lower priority)
                desc_match = any(kw in desc_lower for kw in need_kws)
                if desc_match and not needs_match:
                    score += 8
                    matches.append(f"{category} items match description")
                
                # Exact word matching (bonus points)
                for item_kw in item_kws:
                    if item_kw in donation_lower and item_kw in combined_text:
                        score += 3
                        matches.append(f"exact match: '{item_kw}'")
        
        # Severity bonus (but lower priority than item matching)
        severity = report.get("severity", "Medium")
        if severity == "High":
            score += 3
        elif severity == "Medium":
            score += 1
        
        if score > best_score:
            best_score = score
            best_report_id = report.get("id")
            best_matches = matches
    
    # If no good match found, pick highest severity with most similar needs
    if best_score <= 0 and available_reports:
        high_severity = [r for r in available_reports if r.get("severity") == "High"]
        if high_severity:
            best_report_id = high_severity[0].get("id")
        else:
            best_report_id = available_reports[0].get("id")
    
    print(f"Fallback Distribution: Selected Report #{best_report_id} (Score: {best_score})")
    if best_matches:
        print(f"Match reasons: {', '.join(best_matches[:3])}")
    
    return best_report_id

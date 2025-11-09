import re

def analyze_severity(text: str) -> dict:
    """
    Simple NLP-based severity analysis using keyword matching.
    Returns severity level, score, confidence, and color code.
    """
    text_lower = text.lower()
    
    # Define keyword patterns with weights
    high_keywords = ['severe', 'collapsed', 'injured', 'critical', 'emergency', 
                     'death', 'casualties', 'trapped', 'life-threatening', 'destroyed']
    medium_keywords = ['damaged', 'flooded', 'broken', 'shortage', 'need help', 
                       'urgent', 'lost', 'homeless', 'stranded']
    low_keywords = ['minor', 'slight', 'small', 'manageable']
    
    high_count = sum(1 for keyword in high_keywords if keyword in text_lower)
    medium_count = sum(1 for keyword in medium_keywords if keyword in text_lower)
    low_count = sum(1 for keyword in low_keywords if keyword in text_lower)
    
    # Calculate severity
    if high_count >= 1:
        severity = "High"
        score = min(0.7 + (high_count * 0.1), 1.0)
        color = "#ef4444"  # red
        confidence = min(0.75 + (high_count * 0.05), 0.95)
    elif medium_count >= 1:
        severity = "Medium"
        score = 0.4 + (medium_count * 0.1)
        color = "#f59e0b"  # amber
        confidence = 0.65 + (medium_count * 0.05)
    elif low_count >= 1:
        severity = "Low"
        score = 0.1 + (low_count * 0.05)
        color = "#10b981"  # green
        confidence = 0.70
    else:
        # Default based on text length and urgency indicators
        if len(text) > 100 or 'help' in text_lower or 'please' in text_lower:
            severity = "Medium"
            score = 0.5
            color = "#f59e0b"
            confidence = 0.60
        else:
            severity = "Low"
            score = 0.3
            color = "#10b981"
            confidence = 0.55
    
    return {
        "severity": severity,
        "score": round(score, 2),
        "confidence": round(confidence, 2),
        "color": color
    }

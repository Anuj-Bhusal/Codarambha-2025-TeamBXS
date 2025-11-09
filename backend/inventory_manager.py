"""
Inventory Management System for Unallocated Donations
Handles:
- Free donations (not tied to specific reports)
- Automatic matching when new needs appear
- Excess donation storage for future use
"""

from sqlalchemy.orm import Session
from models import Donation, Report, Inventory
from ai_distribution import analyze_donation_for_distribution
from typing import List, Dict, Optional
import json


def store_in_inventory(
    db: Session,
    donation_id: int,
    items: str,
    quantity: float = 0.0,
    reason: str = "unallocated"
) -> int:
    """
    Store donation items in inventory for later distribution
    
    Args:
        db: Database session
        donation_id: Original donation ID
        items: Description of items
        quantity: Amount/quantity
        reason: Why stored (unallocated/excess/waiting)
        
    Returns:
        Inventory ID
    """
    inventory_item = Inventory(
        donation_id=donation_id,
        items=items,
        quantity=quantity,
        status="available",
        reason=reason
    )
    
    db.add(inventory_item)
    db.commit()
    db.refresh(inventory_item)
    
    print(f"✅ Stored in inventory: {items} (Reason: {reason})")
    return inventory_item.id


def try_distribute_from_inventory(
    db: Session,
    report_id: int
) -> List[Dict]:
    """
    Try to match available inventory items with a new report's needs
    
    Args:
        db: Database session
        report_id: Newly created report ID
        
    Returns:
        List of matched inventory items that were distributed
    """
    # Get the report
    report = db.query(Report).filter(Report.id == report_id).first()
    if not report or not report.needs:
        return []
    
    # Get available inventory
    available_inventory = db.query(Inventory).filter(
        Inventory.status == "available"
    ).all()
    
    if not available_inventory:
        return []
    
    matched_items = []
    needs_lower = report.needs.lower()
    
    # Enhanced keyword matching
    need_categories = {
        "shelter": ["shelter", "house", "tent", "roof", "home", "housing", "temporary"],
        "medical": ["medical", "health", "medicine", "injur", "sick", "hospital", "healthcare"],
        "food": ["food", "meal", "hungry", "nutrition", "eat", "rice", "grain"],
        "water": ["water", "drinking", "hydration", "thirst"],
        "clothing": ["cloth", "blanket", "warm", "clothing", "wear", "garment"],
        "tools": ["tool", "equipment", "repair", "generator", "flashlight"],
        "hygiene": ["hygiene", "sanitation", "soap", "sanitizer", "clean", "toilet"],
        "infant": ["baby", "infant", "child", "diaper", "formula", "milk"]
    }
    
    for inv_item in available_inventory:
        items_lower = inv_item.items.lower()
        match_score = 0
        
        # Check for keyword matches
        for category, keywords in need_categories.items():
            items_has_category = any(kw in items_lower for kw in keywords)
            needs_has_category = any(kw in needs_lower for kw in keywords)
            
            if items_has_category and needs_has_category:
                match_score += 10
                
                # Exact word match bonus
                for kw in keywords:
                    if kw in items_lower and kw in needs_lower:
                        match_score += 5
        
        # If good match found, distribute it
        if match_score >= 10:
            # Create a donation record linking inventory to this report
            new_donation = Donation(
                donor_id=inv_item.donation.donor_id if inv_item.donation else None,
                report_id=report_id,
                amount=inv_item.quantity,
                items=inv_item.items,
                status="Pending"
            )
            db.add(new_donation)
            
            # Update inventory status
            inv_item.status = "distributed"
            inv_item.allocated_to_report_id = report_id
            
            matched_items.append({
                "inventory_id": inv_item.id,
                "items": inv_item.items,
                "quantity": inv_item.quantity,
                "match_score": match_score
            })
    
    db.commit()
    
    if matched_items:
        print(f"✅ Auto-distributed {len(matched_items)} inventory items to Report #{report_id}")
        for item in matched_items:
            print(f"   - {item['items']} (score: {item['match_score']})")
    
    return matched_items


def split_donation_by_needs(
    db: Session,
    donation_id: int,
    total_items: str,
    total_quantity: float,
    report_id: int
) -> Dict:
    """
    Split a donation: allocate needed amount to report, store excess in inventory
    
    Args:
        db: Database session
        donation_id: Original donation ID
        total_items: All donated items
        total_quantity: Total quantity/amount
        report_id: Report receiving donation
        
    Returns:
        Dict with allocation details
    """
    report = db.query(Report).filter(Report.id == report_id).first()
    if not report:
        return {"error": "Report not found"}
    
    # Parse needs (simplified - assumes format like "100 tents, 50 blankets")
    # In production, you'd want more sophisticated parsing
    needs_text = report.needs or ""
    
    # For now, allocate 70% to current need, store 30% as excess (simplified logic)
    # In production, you'd calculate exact quantities needed
    allocated_percentage = 0.7
    
    allocated_quantity = total_quantity * allocated_percentage
    excess_quantity = total_quantity * (1 - allocated_percentage)
    
    # Update the original donation with allocated amount
    donation = db.query(Donation).filter(Donation.id == donation_id).first()
    if donation:
        donation.amount = allocated_quantity
        donation.items = f"{total_items} (partial allocation)"
    
    # Store excess in inventory
    if excess_quantity > 0:
        excess_inv_id = store_in_inventory(
            db=db,
            donation_id=donation_id,
            items=total_items,
            quantity=excess_quantity,
            reason="excess_donation"
        )
    
    db.commit()
    
    return {
        "allocated_quantity": allocated_quantity,
        "excess_quantity": excess_quantity,
        "allocated_to_report": report_id,
        "excess_inventory_id": excess_inv_id if excess_quantity > 0 else None
    }


def get_inventory_summary(db: Session) -> Dict:
    """
    Get summary of current inventory status
    
    Returns:
        Dict with inventory statistics
    """
    available = db.query(Inventory).filter(Inventory.status == "available").all()
    distributed = db.query(Inventory).filter(Inventory.status == "distributed").all()
    
    available_items = [
        {
            "id": item.id,
            "items": item.items,
            "quantity": item.quantity,
            "reason": item.reason,
            "stored_at": item.created_at.isoformat() if item.created_at else None
        }
        for item in available
    ]
    
    return {
        "total_available": len(available),
        "total_distributed": len(distributed),
        "available_items": available_items
    }

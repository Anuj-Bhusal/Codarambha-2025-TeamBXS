from fastapi import FastAPI, Depends, HTTPException, File, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from typing import List, Optional
import shutil
import os
from datetime import datetime

from database import engine, get_db, Base
from models import User, Report, Donation, Inventory
from schemas import (
    UserCreate, UserResponse,
    ReportCreate, ReportResponse,
    DonationCreate, DonationResponse,
    InventoryCreate, InventoryResponse,
    SeverityAnalysisRequest, SeverityAnalysisResponse
)
from ai_analyzer import analyze_severity
from ai_distribution import analyze_donation_for_distribution
from inventory_manager import (
    store_in_inventory,
    try_distribute_from_inventory,
    split_donation_by_needs,
    get_inventory_summary
)
from location_service import (
    get_government_offices_nearby,
    find_optimal_collection_point,
    get_route_info,
    get_delivery_instructions,
    calculate_distance,
    calculate_travel_time
)

# Create database tables
Base.metadata.create_all(bind=engine)

app = FastAPI(title="Disaster Risk Management API")

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Create uploads directory
UPLOAD_DIR = "uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)

# ============== USER ENDPOINTS ==============

@app.post("/users", response_model=UserResponse)
def create_user(user: UserCreate, db: Session = Depends(get_db)):
    """Create a new user"""
    db_user = db.query(User).filter(User.email == user.email).first()
    if db_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    new_user = User(**user.dict())
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    return new_user

@app.get("/users", response_model=List[UserResponse])
def get_users(db: Session = Depends(get_db)):
    """Get all users"""
    return db.query(User).all()

@app.get("/users/email/{email}", response_model=UserResponse)
def get_user_by_email(email: str, db: Session = Depends(get_db)):
    """Get a user by email"""
    user = db.query(User).filter(User.email == email).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user

@app.get("/users/{user_id}", response_model=UserResponse)
def get_user(user_id: int, db: Session = Depends(get_db)):
    """Get a specific user"""
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user

# ============== REPORT ENDPOINTS ==============

@app.post("/report", response_model=ReportResponse)
def create_report(report: ReportCreate, db: Session = Depends(get_db)):
    """Submit a new disaster report"""
    # Analyze severity using AI
    analysis = analyze_severity(report.description)
    
    new_report = Report(
        user_id=report.user_id,
        description=report.description,
        location=report.location,
        latitude=report.latitude,
        longitude=report.longitude,
        needs=report.needs,
        severity=analysis["severity"],
        severity_score=analysis["score"],
        verified=1  # Auto-verify for MVP
    )
    
    db.add(new_report)
    db.commit()
    db.refresh(new_report)
    
    # Try to match with existing inventory (auto-distribute stored donations)
    if new_report.needs:
        matched = try_distribute_from_inventory(db, new_report.id)
        if matched:
            print(f"✅ Auto-distributed {len(matched)} items from inventory to new report #{new_report.id}")
    
    return new_report

@app.post("/report/{report_id}/upload")
async def upload_report_image(report_id: int, file: UploadFile = File(...), db: Session = Depends(get_db)):
    """Upload an image for a disaster report"""
    report = db.query(Report).filter(Report.id == report_id).first()
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    
    # Save file
    file_extension = os.path.splitext(file.filename)[1]
    file_path = os.path.join(UPLOAD_DIR, f"report_{report_id}{file_extension}")
    
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
    
    report.image_path = file_path
    db.commit()
    
    return {"filename": file_path, "message": "Image uploaded successfully"}

@app.get("/reports", response_model=List[ReportResponse])
def get_reports(verified_only: bool = True, db: Session = Depends(get_db)):
    """Get all disaster reports (verified by default)"""
    query = db.query(Report)
    if verified_only:
        query = query.filter(Report.verified == 1)
    return query.order_by(Report.created_at.desc()).all()

@app.get("/reports/{report_id}", response_model=ReportResponse)
def get_report(report_id: int, db: Session = Depends(get_db)):
    """Get a specific report"""
    report = db.query(Report).filter(Report.id == report_id).first()
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    return report

@app.put("/reports/{report_id}/verify")
def verify_report(report_id: int, db: Session = Depends(get_db)):
    """Admin endpoint to verify a report"""
    report = db.query(Report).filter(Report.id == report_id).first()
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    
    report.verified = 1
    db.commit()
    return {"message": "Report verified successfully"}

# ============== DONATION ENDPOINTS ==============

@app.post("/donations/recommend-report")
def recommend_report_for_donation(
    items: str,
    amount: float = 0.0,
    db: Session = Depends(get_db)
):
    """
    Use AI to recommend the best disaster report for a donation.
    This is called when a donor doesn't select a specific report.
    """
    # Get all active reports
    reports = db.query(Report).order_by(Report.created_at.desc()).all()
    
    if not reports:
        raise HTTPException(status_code=404, detail="No disaster reports available")
    
    # Convert to dict format for AI
    reports_data = [
        {
            "id": r.id,
            "location": r.location,
            "description": r.description,
            "needs": r.needs,
            "severity": r.severity
        }
        for r in reports
    ]
    
    # Get AI recommendation
    recommended_id = analyze_donation_for_distribution(items, amount, reports_data)
    
    if not recommended_id:
        raise HTTPException(status_code=500, detail="Could not determine suitable report")
    
    # Get the recommended report details
    recommended_report = db.query(Report).filter(Report.id == recommended_id).first()
    
    if not recommended_report:
        raise HTTPException(status_code=404, detail="Recommended report not found")
    
    return {
        "recommended_report_id": recommended_id,
        "report": {
            "id": recommended_report.id,
            "location": recommended_report.location,
            "description": recommended_report.description,
            "needs": recommended_report.needs,
            "severity": recommended_report.severity,
            "user_id": recommended_report.user_id
        }
    }

# ============== LOCATION & DELIVERY ENDPOINTS ==============

@app.get("/location/government-offices")
def get_nearby_government_offices(
    latitude: float,
    longitude: float,
    radius_km: float = 5.0,
    db: Session = Depends(get_db)
):
    """
    Find nearby government offices for donation collection/distribution
    """
    try:
        offices = get_government_offices_nearby(latitude, longitude, radius_km)
        return {
            "location": {"latitude": latitude, "longitude": longitude},
            "search_radius_km": radius_km,
            "offices_found": len(offices),
            "offices": offices
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error finding offices: {str(e)}")

@app.post("/location/find-collection-point")
def find_collection_point(
    donor_latitude: float,
    donor_longitude: float,
    report_id: int,
    db: Session = Depends(get_db)
):
    """
    Find optimal government office between donor and victim for donation exchange
    """
    # Get report with victim location
    report = db.query(Report).filter(Report.id == report_id).first()
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    
    if not report.latitude or not report.longitude:
        raise HTTPException(status_code=400, detail="Victim location not available")
    
    # Find optimal collection point
    optimal_office = find_optimal_collection_point(
        donor_latitude, donor_longitude,
        report.latitude, report.longitude
    )
    
    if not optimal_office:
        # Calculate direct distance if no office found
        direct_distance = calculate_distance(
            donor_latitude, donor_longitude,
            report.latitude, report.longitude
        )
        direct_time = calculate_travel_time(direct_distance)
        
        return {
            "collection_point_found": False,
            "suggestion": "No government office found nearby. Consider direct delivery.",
            "direct_route": {
                "distance_km": round(direct_distance, 2),
                "estimated_time": direct_time['display'],
                "victim_location": {
                    "latitude": report.latitude,
                    "longitude": report.longitude,
                    "address": report.location
                }
            }
        }
    
    # Get detailed route info
    route = get_route_info(
        donor_latitude, donor_longitude,
        report.latitude, report.longitude,
        via_office=optimal_office
    )
    
    return {
        "collection_point_found": True,
        "optimal_office": optimal_office,
        "route_details": route,
        "recommendation": f"Drop off donation at {optimal_office['name']} - {optimal_office['donor_distance_km']} km from you, {optimal_office['victim_distance_km']} km from victim"
    }

@app.get("/location/delivery-instructions/{donation_id}")
def get_donation_delivery_instructions(
    donation_id: int,
    db: Session = Depends(get_db)
):
    """
    Get delivery instructions for a specific donation
    """
    donation = db.query(Donation).filter(Donation.id == donation_id).first()
    if not donation:
        raise HTTPException(status_code=404, detail="Donation not found")
    
    if not donation.collection_office_name:
        raise HTTPException(status_code=400, detail="No collection point assigned to this donation")
    
    # Get report for victim location
    if not donation.report_id:
        raise HTTPException(status_code=400, detail="Donation not linked to a report")
    
    report = db.query(Report).filter(Report.id == donation.report_id).first()
    
    donor_loc = {
        "latitude": donation.donor_latitude,
        "longitude": donation.donor_longitude
    }
    
    victim_loc = {
        "latitude": report.latitude,
        "longitude": report.longitude
    }
    
    office = {
        "name": donation.collection_office_name,
        "address": donation.collection_office_address,
        "latitude": donation.collection_office_latitude,
        "longitude": donation.collection_office_longitude,
        "donor_distance_km": donation.donor_to_office_km,
        "victim_distance_km": donation.office_to_victim_km
    }
    
    instructions = get_delivery_instructions(donation_id, donor_loc, victim_loc, office)
    
    return instructions


@app.post("/location/calculate-delivery-route")
def calculate_delivery_route(
    donor_latitude: float,
    donor_longitude: float,
    victim_latitude: float,
    victim_longitude: float,
    find_donor_office: bool = True,
    find_victim_office: bool = True,
    db: Session = Depends(get_db)
):
    """
    Calculate complete delivery route with waypoints and time prediction
    Shows distance between donor and victim locations
    Finds optimal government offices for both if requested
    Returns estimated delivery days
    """
    from location_service import (
        get_government_offices_nearby,
        calculate_complete_delivery_route
    )
    
    donor_office = None
    victim_office = None
    
    # Find donor's nearest government office
    if find_donor_office:
        donor_offices = get_government_offices_nearby(donor_latitude, donor_longitude, radius_km=10)
        if donor_offices:
            donor_office = donor_offices[0]  # Closest office
    
    # Find victim's nearest government office
    if find_victim_office:
        victim_offices = get_government_offices_nearby(victim_latitude, victim_longitude, radius_km=10)
        if victim_offices:
            victim_office = victim_offices[0]  # Closest office
    
    # Calculate complete route
    route = calculate_complete_delivery_route(
        donor_latitude, donor_longitude,
        victim_latitude, victim_longitude,
        donor_office, victim_office
    )
    
    return {
        "route": route,
        "donor_office": donor_office,
        "victim_office": victim_office,
        "distance_between_locations": route['total_distance_km'],
        "estimated_delivery_days": route['estimated_delivery_days'],
        "delivery_summary": route['delivery_summary']
    }


@app.get("/location/victim-collection-office/{report_id}")
def get_victim_collection_office(
    report_id: int,
    db: Session = Depends(get_db)
):
    """
    Get the assigned collection office for a victim's report
    """
    report = db.query(Report).filter(Report.id == report_id).first()
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    
    if not report.victim_collection_office_name:
        return {"message": "No collection office assigned yet", "office": None}
    
    return {
        "office": {
            "id": report.victim_collection_office_id,
            "name": report.victim_collection_office_name,
            "latitude": report.victim_collection_office_latitude,
            "longitude": report.victim_collection_office_longitude,
            "address": report.victim_collection_office_address
        }
    }

@app.post("/donate", response_model=DonationResponse)
def create_donation(donation: DonationCreate, db: Session = Depends(get_db)):
    """
    Record a new donation
    - If report_id is provided: allocate to that specific report
    - If report_id is None: store in inventory for future auto-distribution
    - Supports both item donations and monetary donations (in NPR)
    """
    
    # If no report specified, this is a free donation - store in inventory
    if donation.report_id is None:
        # Create donation record without report linkage
        new_donation = Donation(
            donor_id=donation.donor_id,
            report_id=None,
            amount=donation.amount,
            items=donation.items,
            status="In Inventory",
            donor_latitude=donation.donor_latitude,
            donor_longitude=donation.donor_longitude,
            donor_location_name=donation.donor_location_name
        )
        db.add(new_donation)
        db.commit()
        db.refresh(new_donation)
        
        # Store in inventory for future distribution
        inventory_id = store_in_inventory(
            db=db,
            donation_id=new_donation.id,
            items=donation.items or f"₹{donation.amount or 0} monetary donation",
            quantity=donation.amount or 0.0,
            reason="free_donation_no_target"
        )
        
        print(f"✅ Free donation stored in inventory (ID: {inventory_id})")
        return new_donation
    
    # Verify report exists
    report = db.query(Report).filter(Report.id == donation.report_id).first()
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    
    # Check if this donation exceeds the report's needs
    # (Simplified check - in production you'd parse needs and compare quantities)
    donation_value = donation.amount or 0.0
    
    # Get total donations already made to this report
    existing_donations = db.query(Donation).filter(
        Donation.report_id == donation.report_id,
        Donation.status != "In Inventory"
    ).all()
    total_donated = sum(d.amount or 0.0 for d in existing_donations)
    
    # Simplified threshold - assume each report needs ₹1,000,000 max (customize as needed)
    NEED_THRESHOLD = 1000000.0
    
    if total_donated + donation_value > NEED_THRESHOLD:
        # This donation exceeds needs - split it
        needed_amount = max(0, NEED_THRESHOLD - total_donated)
        excess_amount = donation_value - needed_amount
        
        # Create donation for needed amount with location tracking
        new_donation = Donation(
            donor_id=donation.donor_id,
            report_id=donation.report_id,
            amount=needed_amount,
            items=donation.items,
            status="Pending",
            donor_latitude=donation.donor_latitude,
            donor_longitude=donation.donor_longitude,
            donor_location_name=donation.donor_location_name
        )
        
        # Find and assign collection point if locations available
        if (donation.donor_latitude and donation.donor_longitude and 
            report.latitude and report.longitude):
            from location_service import calculate_complete_delivery_route
            
            # Get donor's collection office
            donor_offices = get_government_offices_nearby(
                donation.donor_latitude, donation.donor_longitude, radius_km=10
            )
            donor_office = donor_offices[0] if donor_offices else None
            
            # Get victim's collection office (if assigned to report)
            victim_office = None
            if report.victim_collection_office_latitude and report.victim_collection_office_longitude:
                victim_office = {
                    'id': report.victim_collection_office_id,
                    'name': report.victim_collection_office_name,
                    'latitude': report.victim_collection_office_latitude,
                    'longitude': report.victim_collection_office_longitude,
                    'address': report.victim_collection_office_address
                }
            else:
                # Find victim's nearest office
                victim_offices = get_government_offices_nearby(
                    report.latitude, report.longitude, radius_km=10
                )
                victim_office = victim_offices[0] if victim_offices else None
            
            # Calculate complete delivery route
            route = calculate_complete_delivery_route(
                donation.donor_latitude, donation.donor_longitude,
                report.latitude, report.longitude,
                donor_office, victim_office
            )
            
            # Store donor's collection office
            if donor_office:
                new_donation.collection_office_id = str(donor_office['id'])
                new_donation.collection_office_name = donor_office['name']
                new_donation.collection_office_latitude = donor_office['latitude']
                new_donation.collection_office_longitude = donor_office['longitude']
                new_donation.collection_office_address = donor_office['address']
                new_donation.donor_to_office_km = donor_office['distance_km']
            
            # Store route information
            if victim_office:
                new_donation.office_to_victim_km = route['waypoints'][-1]['distance_from_previous']
            
            new_donation.total_distance_km = route['total_distance_km']
            new_donation.estimated_delivery_days = route['estimated_delivery_days']
            new_donation.estimated_delivery_time = route['delivery_summary']
            new_donation.status = "Collection Point Assigned"
        
        db.add(new_donation)
        db.commit()
        db.refresh(new_donation)
        
        # Store excess in inventory
        if excess_amount > 0:
            excess_inv_id = store_in_inventory(
                db=db,
                donation_id=new_donation.id,
                items=donation.items or f"₹{excess_amount} excess funds",
                quantity=excess_amount,
                reason="excess_donation_over_needs"
            )
            print(f"✅ Excess ₹{excess_amount} stored in inventory (ID: {excess_inv_id})")
        
        return new_donation
    else:
        # Donation within needs - allocate normally with location tracking
        new_donation = Donation(
            donor_id=donation.donor_id,
            report_id=donation.report_id,
            amount=donation.amount,
            items=donation.items,
            status="Pending",
            donor_latitude=donation.donor_latitude,
            donor_longitude=donation.donor_longitude,
            donor_location_name=donation.donor_location_name
        )
        
        # Find and assign collection point if locations available
        if (donation.donor_latitude and donation.donor_longitude and 
            report.latitude and report.longitude):
            from location_service import calculate_complete_delivery_route
            
            # Get donor's collection office
            donor_offices = get_government_offices_nearby(
                donation.donor_latitude, donation.donor_longitude, radius_km=10
            )
            donor_office = donor_offices[0] if donor_offices else None
            
            # Get victim's collection office (if assigned to report)
            victim_office = None
            if report.victim_collection_office_latitude and report.victim_collection_office_longitude:
                victim_office = {
                    'id': report.victim_collection_office_id,
                    'name': report.victim_collection_office_name,
                    'latitude': report.victim_collection_office_latitude,
                    'longitude': report.victim_collection_office_longitude,
                    'address': report.victim_collection_office_address
                }
            else:
                # Find victim's nearest office
                victim_offices = get_government_offices_nearby(
                    report.latitude, report.longitude, radius_km=10
                )
                victim_office = victim_offices[0] if victim_offices else None
            
            # Calculate complete delivery route
            route = calculate_complete_delivery_route(
                donation.donor_latitude, donation.donor_longitude,
                report.latitude, report.longitude,
                donor_office, victim_office
            )
            
            # Store donor's collection office
            if donor_office:
                new_donation.collection_office_id = str(donor_office['id'])
                new_donation.collection_office_name = donor_office['name']
                new_donation.collection_office_latitude = donor_office['latitude']
                new_donation.collection_office_longitude = donor_office['longitude']
                new_donation.collection_office_address = donor_office['address']
                new_donation.donor_to_office_km = donor_office['distance_km']
            
            # Store route information
            if victim_office:
                new_donation.office_to_victim_km = route['waypoints'][-1]['distance_from_previous']
            
            new_donation.total_distance_km = route['total_distance_km']
            new_donation.estimated_delivery_days = route['estimated_delivery_days']
            new_donation.estimated_delivery_time = route['delivery_summary']
            new_donation.status = "Collection Point Assigned"
        
        db.add(new_donation)
        db.commit()
        db.refresh(new_donation)
        return new_donation

@app.get("/donations", response_model=List[DonationResponse])
def get_donations(db: Session = Depends(get_db)):
    """Get all donations"""
    return db.query(Donation).order_by(Donation.created_at.desc()).all()

@app.get("/donations/{donation_id}", response_model=DonationResponse)
def get_donation(donation_id: int, db: Session = Depends(get_db)):
    """Get a specific donation"""
    donation = db.query(Donation).filter(Donation.id == donation_id).first()
    if not donation:
        raise HTTPException(status_code=404, detail="Donation not found")
    return donation

@app.put("/update_status/{donation_id}")
def update_donation_status(donation_id: int, status: str, db: Session = Depends(get_db)):
    """Admin endpoint to update donation status"""
    valid_statuses = ["Pending", "In Transit", "Delivered", "In Inventory", "Collection Point Assigned", "At Collection Point", "Collected by Victim"]
    if status not in valid_statuses:
        raise HTTPException(status_code=400, detail=f"Invalid status. Must be one of: {valid_statuses}")
    
    donation = db.query(Donation).filter(Donation.id == donation_id).first()
    if not donation:
        raise HTTPException(status_code=404, detail="Donation not found")
    
    donation.status = status
    db.commit()
    return {"message": f"Donation status updated to {status}"}

# ============== INVENTORY ENDPOINTS ==============

@app.get("/inventory", response_model=List[InventoryResponse])
def get_inventory(status: Optional[str] = None, db: Session = Depends(get_db)):
    """
    Get inventory items
    - status: Filter by status (available, distributed, reserved)
    """
    query = db.query(Inventory)
    if status:
        query = query.filter(Inventory.status == status)
    return query.order_by(Inventory.created_at.desc()).all()

@app.get("/inventory/summary")
def get_inventory_summary_endpoint(db: Session = Depends(get_db)):
    """Get summary statistics of current inventory"""
    return get_inventory_summary(db)

@app.post("/inventory/distribute/{inventory_id}")
def manually_distribute_inventory(
    inventory_id: int,
    report_id: int,
    db: Session = Depends(get_db)
):
    """
    Manually distribute an inventory item to a specific report
    (Admin function)
    """
    inventory_item = db.query(Inventory).filter(Inventory.id == inventory_id).first()
    if not inventory_item:
        raise HTTPException(status_code=404, detail="Inventory item not found")
    
    if inventory_item.status != "available":
        raise HTTPException(status_code=400, detail="Inventory item not available")
    
    report = db.query(Report).filter(Report.id == report_id).first()
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    
    # Create donation record
    new_donation = Donation(
        donor_id=inventory_item.donation.donor_id if inventory_item.donation else None,
        report_id=report_id,
        amount=inventory_item.quantity,
        items=inventory_item.items,
        status="Pending"
    )
    db.add(new_donation)
    
    # Update inventory
    inventory_item.status = "distributed"
    inventory_item.allocated_to_report_id = report_id
    inventory_item.distributed_at = datetime.utcnow()
    
    db.commit()
    
    return {
        "message": "Inventory distributed successfully",
        "donation_id": new_donation.id,
        "inventory_id": inventory_id,
        "report_id": report_id
    }

# ============== AI ANALYSIS ENDPOINT ==============

@app.post("/analyze_severity", response_model=SeverityAnalysisResponse)
def analyze_text_severity(request: SeverityAnalysisRequest):
    """Analyze the severity of a disaster report using AI"""
    analysis = analyze_severity(request.text)
    return analysis

# ============== HEALTH CHECK ==============

@app.get("/")
def root():
    return {
        "message": "Disaster Risk Management API",
        "version": "1.0.0",
        "status": "running"
    }

@app.get("/health")
def health_check():
    return {"status": "healthy"}

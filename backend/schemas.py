from pydantic import BaseModel
from typing import Optional
from datetime import datetime

class UserCreate(BaseModel):
    name: str
    email: str
    role: Optional[str] = "victim"

class UserResponse(BaseModel):
    id: int
    name: str
    email: str
    role: str
    created_at: datetime
    
    class Config:
        from_attributes = True

class ReportCreate(BaseModel):
    user_id: int
    description: str
    location: str
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    needs: Optional[str] = None
    # Victim's collection office (optional)
    victim_collection_office_id: Optional[str] = None
    victim_collection_office_name: Optional[str] = None
    victim_collection_office_latitude: Optional[float] = None
    victim_collection_office_longitude: Optional[float] = None
    victim_collection_office_address: Optional[str] = None

class ReportResponse(BaseModel):
    id: int
    user_id: int
    description: str
    location: str
    latitude: Optional[float]
    longitude: Optional[float]
    image_path: Optional[str]
    severity: str
    severity_score: float
    needs: Optional[str]
    verified: int
    victim_collection_office_id: Optional[str]
    victim_collection_office_name: Optional[str]
    victim_collection_office_latitude: Optional[float]
    victim_collection_office_longitude: Optional[float]
    victim_collection_office_address: Optional[str]
    created_at: datetime
    
    class Config:
        from_attributes = True

class DonationCreate(BaseModel):
    donor_id: int
    report_id: Optional[int] = None  # Now optional - can be None for free donations
    amount: Optional[float] = None
    items: Optional[str] = None
    # Location data (optional)
    donor_latitude: Optional[float] = None
    donor_longitude: Optional[float] = None
    donor_location_name: Optional[str] = None

class DonationResponse(BaseModel):
    id: int
    donor_id: int
    report_id: Optional[int]  # Can be None
    amount: Optional[float]
    items: Optional[str]
    status: str
    donor_latitude: Optional[float]
    donor_longitude: Optional[float]
    donor_location_name: Optional[str]
    collection_office_name: Optional[str]
    collection_office_address: Optional[str]
    donor_to_office_km: Optional[float]
    office_to_victim_km: Optional[float]
    total_distance_km: Optional[float]
    estimated_delivery_days: Optional[int]
    estimated_delivery_time: Optional[str]
    created_at: datetime
    
    class Config:
        from_attributes = True

class InventoryCreate(BaseModel):
    donation_id: Optional[int] = None
    items: str
    quantity: Optional[float] = 0.0
    reason: Optional[str] = "unallocated"

class InventoryResponse(BaseModel):
    id: int
    donation_id: Optional[int]
    items: str
    quantity: float
    status: str
    reason: Optional[str]
    allocated_to_report_id: Optional[int]
    created_at: datetime
    distributed_at: Optional[datetime]
    
    class Config:
        from_attributes = True

class SeverityAnalysisRequest(BaseModel):
    text: str

class SeverityAnalysisResponse(BaseModel):
    severity: str
    score: float
    confidence: float
    color: str

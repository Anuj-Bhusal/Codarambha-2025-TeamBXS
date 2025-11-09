from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey, Text
from sqlalchemy.orm import relationship
from datetime import datetime
from database import Base

class User(Base):
    __tablename__ = "users"
    
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    email = Column(String, unique=True, index=True)
    role = Column(String, default="victim")  # victim, donor, admin
    created_at = Column(DateTime, default=datetime.utcnow)
    
    reports = relationship("Report", back_populates="user")
    donations = relationship("Donation", back_populates="donor")

class Report(Base):
    __tablename__ = "reports"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    description = Column(Text, nullable=False)
    location = Column(String, nullable=False)
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)
    image_path = Column(String, nullable=True)
    severity = Column(String, default="Low")  # Low, Medium, High
    severity_score = Column(Float, default=0.0)
    needs = Column(String, nullable=True)  # comma-separated items
    verified = Column(Integer, default=0)  # 0=pending, 1=verified
    
    # Victim's collection point (government office)
    victim_collection_office_id = Column(String, nullable=True)
    victim_collection_office_name = Column(String, nullable=True)
    victim_collection_office_latitude = Column(Float, nullable=True)
    victim_collection_office_longitude = Column(Float, nullable=True)
    victim_collection_office_address = Column(String, nullable=True)
    
    created_at = Column(DateTime, default=datetime.utcnow)
    
    user = relationship("User", back_populates="reports")
    donations = relationship("Donation", back_populates="report")

class Donation(Base):
    __tablename__ = "donations"
    
    id = Column(Integer, primary_key=True, index=True)
    donor_id = Column(Integer, ForeignKey("users.id"))
    report_id = Column(Integer, ForeignKey("reports.id"), nullable=True)  # Now optional for free donations
    amount = Column(Float, nullable=True)
    items = Column(String, nullable=True)  # comma-separated items
    status = Column(String, default="Pending")  # Pending, In Transit, Delivered, At Collection Point
    
    # Donor location (optional)
    donor_latitude = Column(Float, nullable=True)
    donor_longitude = Column(Float, nullable=True)
    donor_location_name = Column(String, nullable=True)
    
    # Government office collection point
    collection_office_id = Column(String, nullable=True)
    collection_office_name = Column(String, nullable=True)
    collection_office_latitude = Column(Float, nullable=True)
    collection_office_longitude = Column(Float, nullable=True)
    collection_office_address = Column(String, nullable=True)
    
    # Distance and time calculations
    donor_to_office_km = Column(Float, nullable=True)
    office_to_victim_km = Column(Float, nullable=True)
    total_distance_km = Column(Float, nullable=True)  # Total: donor -> donor office -> victim office -> victim
    estimated_delivery_days = Column(Integer, nullable=True)  # Number of days for delivery
    estimated_delivery_time = Column(String, nullable=True)  # Detailed time breakdown
    
    created_at = Column(DateTime, default=datetime.utcnow)
    
    donor = relationship("User", back_populates="donations")
    report = relationship("Report", back_populates="donations")
    inventory = relationship("Inventory", back_populates="donation", uselist=False)


class Inventory(Base):
    __tablename__ = "inventory"
    
    id = Column(Integer, primary_key=True, index=True)
    donation_id = Column(Integer, ForeignKey("donations.id"), nullable=True)
    items = Column(String, nullable=False)
    quantity = Column(Float, default=0.0)
    status = Column(String, default="available")  # available, distributed, reserved
    reason = Column(String, nullable=True)  # unallocated, excess_donation, waiting_for_need
    allocated_to_report_id = Column(Integer, ForeignKey("reports.id"), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    distributed_at = Column(DateTime, nullable=True)
    
    donation = relationship("Donation", back_populates="inventory")
    allocated_report = relationship("Report", foreign_keys=[allocated_to_report_id])

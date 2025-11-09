"""
Script to update the donation logic in main.py to include complete delivery route calculation
"""

def update_main_file():
    with open('main.py', 'r', encoding='utf-8') as f:
        content = f.read()
    
    # Find and replace the old location assignment logic
    old_logic = """            optimal_office = find_optimal_collection_point(
                donation.donor_latitude, donation.donor_longitude,
                report.latitude, report.longitude
            )
            if optimal_office:
                new_donation.collection_office_id = str(optimal_office['id'])
                new_donation.collection_office_name = optimal_office['name']
                new_donation.collection_office_latitude = optimal_office['latitude']
                new_donation.collection_office_longitude = optimal_office['longitude']
                new_donation.collection_office_address = optimal_office['address']
                new_donation.donor_to_office_km = optimal_office['donor_distance_km']
                new_donation.office_to_victim_km = optimal_office['victim_distance_km']
                
                # Calculate estimated delivery time
                total_time = calculate_travel_time(optimal_office['total_distance_km'])
                new_donation.estimated_delivery_time = total_time['display']
                new_donation.status = "Collection Point Assigned\""""
    
    new_logic = """            from location_service import calculate_complete_delivery_route
            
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
            new_donation.status = "Collection Point Assigned\""""
    
    # Replace all occurrences
    content = content.replace(old_logic, new_logic)
    
    with open('main.py', 'w', encoding='utf-8') as f:
        f.write(content)
    
    print("✅ Updated main.py with complete delivery route calculation!")

if __name__ == "__main__":
    update_main_file()

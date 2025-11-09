"""
Location-based Donation Delivery Service
Handles government office matching, distance calculation, and route planning
"""

import requests
from typing import Dict, List, Optional, Tuple
import math


# Nepal Government Office Types (can be expanded)
GOVERNMENT_OFFICE_TYPES = [
    "government",
    "town_hall",
    "public_building",
    "municipal",
    "administrative"
]

def get_government_offices_nearby(latitude: float, longitude: float, radius_km: float = 5.0) -> List[Dict]:
    """
    Find nearby government offices using OpenStreetMap Overpass API
    
    Args:
        latitude: Location latitude
        longitude: Location longitude
        radius_km: Search radius in kilometers
        
    Returns:
        List of government offices with details
    """
    
    # Convert km to meters for Overpass API
    radius_m = radius_km * 1000
    
    # Overpass API query for government offices
    overpass_url = "http://overpass-api.de/api/interpreter"
    
    # Query for government buildings, municipal offices, ward offices
    overpass_query = f"""
    [out:json];
    (
      node["amenity"="townhall"](around:{radius_m},{latitude},{longitude});
      node["office"="government"](around:{radius_m},{latitude},{longitude});
      node["amenity"="public_building"](around:{radius_m},{latitude},{longitude});
      way["amenity"="townhall"](around:{radius_m},{latitude},{longitude});
      way["office"="government"](around:{radius_m},{latitude},{longitude});
      way["amenity"="public_building"](around:{radius_m},{latitude},{longitude});
    );
    out center;
    """
    
    try:
        response = requests.post(overpass_url, data={'data': overpass_query}, timeout=10)
        data = response.json()
        
        offices = []
        for element in data.get('elements', []):
            # Get coordinates (handle both nodes and ways)
            if element['type'] == 'node':
                office_lat = element['lat']
                office_lon = element['lon']
            elif element['type'] == 'way' and 'center' in element:
                office_lat = element['center']['lat']
                office_lon = element['center']['lon']
            else:
                continue
            
            # Extract office details
            tags = element.get('tags', {})
            office_name = tags.get('name', 'Government Office')
            
            # Calculate distance
            distance_km = calculate_distance(latitude, longitude, office_lat, office_lon)
            
            offices.append({
                'id': element['id'],
                'name': office_name,
                'type': tags.get('amenity') or tags.get('office', 'government'),
                'latitude': office_lat,
                'longitude': office_lon,
                'distance_km': round(distance_km, 2),
                'address': tags.get('addr:full') or tags.get('addr:street', 'N/A'),
                'phone': tags.get('phone', 'N/A')
            })
        
        # Sort by distance
        offices.sort(key=lambda x: x['distance_km'])
        
        # If no government offices found, use fallback Nominatim search
        if not offices:
            offices = fallback_government_office_search(latitude, longitude, radius_km)
        
        return offices[:5]  # Return top 5 nearest offices
        
    except Exception as e:
        print(f"Error fetching government offices: {e}")
        # Fallback to Nominatim
        return fallback_government_office_search(latitude, longitude, radius_km)


def fallback_government_office_search(latitude: float, longitude: float, radius_km: float) -> List[Dict]:
    """
    Fallback method using Nominatim to find government offices
    """
    try:
        # Search for municipal offices, ward offices, etc.
        search_terms = ["municipal office", "ward office", "government office", "district office"]
        
        all_offices = []
        
        for term in search_terms:
            url = f"https://nominatim.openstreetmap.org/search"
            params = {
                'q': term,
                'format': 'json',
                'limit': 3,
                'viewbox': f"{longitude-0.1},{latitude-0.1},{longitude+0.1},{latitude+0.1}",
                'bounded': 1
            }
            
            response = requests.get(url, params=params, headers={'User-Agent': 'DisasterReliefApp/1.0'})
            results = response.json()
            
            for result in results:
                office_lat = float(result['lat'])
                office_lon = float(result['lon'])
                distance_km = calculate_distance(latitude, longitude, office_lat, office_lon)
                
                if distance_km <= radius_km:
                    all_offices.append({
                        'id': result.get('place_id'),
                        'name': result.get('display_name').split(',')[0],
                        'type': 'government',
                        'latitude': office_lat,
                        'longitude': office_lon,
                        'distance_km': round(distance_km, 2),
                        'address': result.get('display_name', 'N/A'),
                        'phone': 'N/A'
                    })
        
        # Remove duplicates and sort by distance
        unique_offices = {office['id']: office for office in all_offices}.values()
        sorted_offices = sorted(unique_offices, key=lambda x: x['distance_km'])
        
        return list(sorted_offices)[:5]
        
    except Exception as e:
        print(f"Fallback search error: {e}")
        return []


def calculate_distance(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """
    Calculate distance between two coordinates using Haversine formula
    
    Returns:
        Distance in kilometers
    """
    R = 6371  # Earth's radius in kilometers
    
    lat1_rad = math.radians(lat1)
    lat2_rad = math.radians(lat2)
    delta_lat = math.radians(lat2 - lat1)
    delta_lon = math.radians(lon2 - lon1)
    
    a = math.sin(delta_lat / 2) ** 2 + \
        math.cos(lat1_rad) * math.cos(lat2_rad) * \
        math.sin(delta_lon / 2) ** 2
    c = 2 * math.asin(math.sqrt(a))
    
    return R * c


def calculate_road_distance(lat1: float, lon1: float, lat2: float, lon2: float) -> Dict:
    """
    Calculate actual road distance using OSRM (Open Source Routing Machine) API
    Falls back to Haversine distance if OSRM is unavailable
    
    Args:
        lat1, lon1: Starting coordinates
        lat2, lon2: Ending coordinates
        
    Returns:
        Dictionary with distance_km, duration_minutes, and route geometry
    """
    try:
        # OSRM API endpoint (public server)
        osrm_url = f"http://router.project-osrm.org/route/v1/driving/{lon1},{lat1};{lon2},{lat2}"
        params = {
            'overview': 'full',
            'geometries': 'geojson',
            'steps': 'true'
        }
        
        response = requests.get(osrm_url, params=params, timeout=10)
        
        if response.status_code == 200:
            data = response.json()
            
            if data.get('code') == 'Ok' and data.get('routes'):
                route = data['routes'][0]
                
                # Distance in meters, convert to km
                distance_km = route['distance'] / 1000
                
                # Duration in seconds, convert to minutes
                duration_minutes = route['duration'] / 60
                
                return {
                    'distance_km': round(distance_km, 2),
                    'duration_minutes': round(duration_minutes, 1),
                    'route_found': True,
                    'geometry': route.get('geometry'),
                    'method': 'OSRM'
                }
        
        # Fallback to Haversine if OSRM fails
        raise Exception("OSRM unavailable")
        
    except Exception as e:
        print(f"OSRM error: {e}, falling back to Haversine distance")
        
        # Fallback to straight-line distance
        distance_km = calculate_distance(lat1, lon1, lat2, lon2)
        
        # Estimate road distance as 1.3x straight line (typical road detour factor)
        road_distance_km = distance_km * 1.3
        
        # Estimate duration based on 30 km/h average speed
        duration_minutes = (road_distance_km / 30) * 60
        
        return {
            'distance_km': round(road_distance_km, 2),
            'duration_minutes': round(duration_minutes, 1),
            'route_found': False,
            'geometry': None,
            'method': 'Haversine_Estimated'
        }


def calculate_travel_time(distance_km: float, mode: str = "car") -> Dict:
    """
    Estimate travel time based on distance and mode
    
    Args:
        distance_km: Distance in kilometers
        mode: Transportation mode (car, bike, walk)
        
    Returns:
        Dictionary with time estimates
    """
    # Average speeds in km/h (conservative estimates for Nepal roads)
    speeds = {
        "car": 30,      # Accounting for traffic and road conditions
        "bike": 15,     # Motorcycle/bicycle
        "walk": 4       # Walking pace
    }
    
    speed = speeds.get(mode, speeds["car"])
    time_hours = distance_km / speed
    time_minutes = int(time_hours * 60)
    
    return {
        "mode": mode,
        "distance_km": round(distance_km, 2),
        "estimated_time_minutes": time_minutes,
        "estimated_time_hours": round(time_hours, 1),
        "display": f"{time_minutes} minutes" if time_minutes < 60 else f"{round(time_hours, 1)} hours"
    }


def calculate_delivery_days(total_distance_km: float, has_donor_office: bool = True, has_victim_office: bool = True) -> Dict:
    """
    Calculate estimated delivery days based on distance and logistics
    
    Args:
        total_distance_km: Total distance to cover
        has_donor_office: Whether donation goes through donor's government office
        has_victim_office: Whether donation goes through victim's government office
        
    Returns:
        Dictionary with delivery time prediction
    """
    # Base delivery time calculation
    # Assumptions:
    # - Donations are collected daily from donor office
    # - Transit time depends on distance (30 km/hour average with stops)
    # - Processing time at each government office: 1 day
    # - Local delivery from victim office: same day if close, +1 day if far
    
    days = 0
    breakdown = []
    
    # Donor drop-off and processing
    if has_donor_office:
        days += 1
        breakdown.append("Day 1: Donor drops off at collection office")
    
    # Transit time (assuming 6-8 hours driving per day, ~200km/day)
    transit_days = math.ceil(total_distance_km / 200)
    if transit_days > 0:
        days += transit_days
        if transit_days == 1:
            breakdown.append(f"Day {days}: In transit ({total_distance_km:.1f} km)")
        else:
            breakdown.append(f"Days {days-transit_days+1}-{days}: In transit ({total_distance_km:.1f} km)")
    
    # Victim office processing
    if has_victim_office:
        days += 1
        breakdown.append(f"Day {days}: Arrives at victim's collection office")
        
        # Final pickup by victim
        days += 1
        breakdown.append(f"Day {days}: Victim picks up donation")
    else:
        # Direct delivery adds a day
        days += 1
        breakdown.append(f"Day {days}: Direct delivery to victim")
    
    # Minimum 1 day for very close distances
    if days < 1:
        days = 1
        breakdown = ["Same day delivery (very close distance)"]
    
    return {
        "estimated_days": days,
        "total_distance_km": round(total_distance_km, 2),
        "breakdown": breakdown,
        "summary": f"{days} {'day' if days == 1 else 'days'} ({total_distance_km:.1f} km total distance)"
    }


def get_route_info(donor_lat: float, donor_lon: float, 
                   victim_lat: float, victim_lon: float,
                   via_office: Optional[Dict] = None) -> Dict:
    """
    Calculate route information for donation delivery
    
    Args:
        donor_lat, donor_lon: Donor's location
        victim_lat, victim_lon: Victim's location
        via_office: Optional government office waypoint
        
    Returns:
        Route information with distances and times
    """
    
    if via_office:
        # Route: Donor -> Office -> Victim
        donor_to_office = calculate_distance(donor_lat, donor_lon, 
                                             via_office['latitude'], via_office['longitude'])
        office_to_victim = calculate_distance(via_office['latitude'], via_office['longitude'],
                                              victim_lat, victim_lon)
        total_distance = donor_to_office + office_to_victim
        
        route = {
            "type": "via_government_office",
            "office": via_office,
            "segments": [
                {
                    "from": "Donor Location",
                    "to": via_office['name'],
                    "distance_km": round(donor_to_office, 2),
                    "travel_time": calculate_travel_time(donor_to_office, "car")
                },
                {
                    "from": via_office['name'],
                    "to": "Victim Location",
                    "distance_km": round(office_to_victim, 2),
                    "travel_time": calculate_travel_time(office_to_victim, "car")
                }
            ],
            "total_distance_km": round(total_distance, 2),
            "total_travel_time": calculate_travel_time(total_distance, "car")
        }
    else:
        # Direct route: Donor -> Victim
        direct_distance = calculate_distance(donor_lat, donor_lon, victim_lat, victim_lon)
        
        route = {
            "type": "direct",
            "total_distance_km": round(direct_distance, 2),
            "total_travel_time": calculate_travel_time(direct_distance, "car")
        }
    
    return route


def find_optimal_collection_point(donor_lat: float, donor_lon: float,
                                   victim_lat: float, victim_lon: float) -> Dict:
    """
    Find the optimal government office between donor and victim
    
    Returns:
        Best government office with route details
    """
    
    # Get government offices near donor
    donor_offices = get_government_offices_nearby(donor_lat, donor_lon, radius_km=10)
    
    # Get government offices near victim
    victim_offices = get_government_offices_nearby(victim_lat, victim_lon, radius_km=10)
    
    # Combine and find the office that minimizes total travel
    all_offices = {}
    
    for office in donor_offices:
        office_id = office['id']
        if office_id not in all_offices:
            donor_dist = office['distance_km']
            victim_dist = calculate_distance(office['latitude'], office['longitude'],
                                            victim_lat, victim_lon)
            total_dist = donor_dist + victim_dist
            
            all_offices[office_id] = {
                **office,
                'donor_distance_km': donor_dist,
                'victim_distance_km': round(victim_dist, 2),
                'total_distance_km': round(total_dist, 2),
                'role': 'donor_nearby'
            }
    
    for office in victim_offices:
        office_id = office['id']
        if office_id not in all_offices:
            victim_dist = office['distance_km']
            donor_dist = calculate_distance(office['latitude'], office['longitude'],
                                           donor_lat, donor_lon)
            total_dist = donor_dist + victim_dist
            
            all_offices[office_id] = {
                **office,
                'donor_distance_km': round(donor_dist, 2),
                'victim_distance_km': victim_dist,
                'total_distance_km': round(total_dist, 2),
                'role': 'victim_nearby'
            }
        else:
            # Office is near both - update role
            all_offices[office_id]['role'] = 'both_nearby'
    
    if not all_offices:
        return None
    
    # Find office with minimum total distance
    optimal_office = min(all_offices.values(), key=lambda x: x['total_distance_km'])
    
    return optimal_office


def get_delivery_instructions(donation_id: int, donor_location: Dict, 
                              victim_location: Dict, office: Dict) -> Dict:
    """
    Generate delivery instructions for donor and victim
    
    Returns:
        Complete delivery instructions
    """
    
    donor_to_office = calculate_travel_time(office['donor_distance_km'])
    office_to_victim = calculate_travel_time(office['victim_distance_km'])
    
    instructions = {
        "donation_id": donation_id,
        "collection_point": {
            "name": office['name'],
            "address": office['address'],
            "latitude": office['latitude'],
            "longitude": office['longitude'],
            "phone": office.get('phone', 'N/A')
        },
        "for_donor": {
            "instruction": f"Please deliver your donation to {office['name']}",
            "distance": f"{office['donor_distance_km']} km from your location",
            "estimated_travel_time": donor_to_office['display'],
            "maps_link": f"https://www.google.com/maps/dir/?api=1&origin={donor_location['latitude']},{donor_location['longitude']}&destination={office['latitude']},{office['longitude']}"
        },
        "for_victim": {
            "instruction": f"Collect your donation from {office['name']}",
            "distance": f"{office['victim_distance_km']} km from your location",
            "estimated_travel_time": office_to_victim['display'],
            "maps_link": f"https://www.google.com/maps/dir/?api=1&origin={victim_location['latitude']},{victim_location['longitude']}&destination={office['latitude']},{office['longitude']}"
        },
        "total_delivery_distance": f"{office['total_distance_km']} km",
        "status": "Collection point assigned"
    }
    
    return instructions


def calculate_complete_delivery_route(
    donor_lat: float, donor_lon: float,
    victim_lat: float, victim_lon: float,
    donor_office: Optional[Dict] = None,
    victim_office: Optional[Dict] = None
) -> Dict:
    """
    Calculate complete delivery route with all waypoints and time prediction using ACTUAL ROAD DISTANCES
    
    Route can be:
    1. Donor -> Donor Office -> Victim Office -> Victim
    2. Donor -> Donor Office -> Victim (if no victim office)
    3. Donor -> Victim Office -> Victim (if no donor office)
    4. Donor -> Victim (direct, if no offices)
    
    Returns:
        Complete route with distances, waypoints, and delivery time prediction
    """
    
    waypoints = []
    total_distance = 0
    total_duration = 0
    current_lat, current_lon = donor_lat, donor_lon
    
    # Start point
    waypoints.append({
        "type": "start",
        "label": "Donor Location",
        "latitude": donor_lat,
        "longitude": donor_lon
    })
    
    # Donor office waypoint
    if donor_office:
        road_data = calculate_road_distance(current_lat, current_lon, 
                                           donor_office['latitude'], donor_office['longitude'])
        total_distance += road_data['distance_km']
        total_duration += road_data['duration_minutes']
        
        waypoints.append({
            "type": "donor_collection_office",
            "label": f"Donor Collection Point: {donor_office['name']}",
            "latitude": donor_office['latitude'],
            "longitude": donor_office['longitude'],
            "distance_from_previous": road_data['distance_km'],
            "duration_from_previous": round(road_data['duration_minutes'], 1),
            "route_method": road_data['method'],
            "office_details": donor_office
        })
        current_lat, current_lon = donor_office['latitude'], donor_office['longitude']
    
    # Victim office waypoint
    if victim_office:
        road_data = calculate_road_distance(current_lat, current_lon,
                                           victim_office['latitude'], victim_office['longitude'])
        total_distance += road_data['distance_km']
        total_duration += road_data['duration_minutes']
        
        waypoints.append({
            "type": "victim_collection_office",
            "label": f"Victim Collection Point: {victim_office['name']}",
            "latitude": victim_office['latitude'],
            "longitude": victim_office['longitude'],
            "distance_from_previous": road_data['distance_km'],
            "duration_from_previous": round(road_data['duration_minutes'], 1),
            "route_method": road_data['method'],
            "office_details": victim_office
        })
        current_lat, current_lon = victim_office['latitude'], victim_office['longitude']
    
    # End point (victim location)
    road_data = calculate_road_distance(current_lat, current_lon, victim_lat, victim_lon)
    total_distance += road_data['distance_km']
    total_duration += road_data['duration_minutes']
    
    waypoints.append({
        "type": "end",
        "label": "Victim Location",
        "latitude": victim_lat,
        "longitude": victim_lon,
        "distance_from_previous": road_data['distance_km'],
        "duration_from_previous": round(road_data['duration_minutes'], 1),
        "route_method": road_data['method']
    })
    
    # Calculate delivery days based on actual road distance
    delivery_prediction = calculate_delivery_days(
        total_distance,
        has_donor_office=donor_office is not None,
        has_victim_office=victim_office is not None
    )
    
    # Generate Google Maps link for the route
    maps_waypoints = "&waypoints=".join([
        f"{wp['latitude']},{wp['longitude']}" 
        for wp in waypoints[1:-1]  # Exclude start and end
    ]) if len(waypoints) > 2 else ""
    
    maps_link = (
        f"https://www.google.com/maps/dir/?api=1"
        f"&origin={donor_lat},{donor_lon}"
        f"&destination={victim_lat},{victim_lon}"
        + (f"&waypoints={maps_waypoints}" if maps_waypoints else "")
    )
    
    return {
        "waypoints": waypoints,
        "total_distance_km": round(total_distance, 2),
        "estimated_delivery_days": delivery_prediction['estimated_days'],
        "delivery_breakdown": delivery_prediction['breakdown'],
        "delivery_summary": delivery_prediction['summary'],
        "route_type": _get_route_type(donor_office, victim_office),
        "maps_link": maps_link,
        "travel_time_estimate": calculate_travel_time(total_distance, "car")
    }


def _get_route_type(donor_office, victim_office) -> str:
    """Helper to determine route type"""
    if donor_office and victim_office:
        return "full_logistics"  # Both offices involved
    elif donor_office:
        return "donor_office_only"
    elif victim_office:
        return "victim_office_only"
    else:
        return "direct"

(function () {
  "use strict";

  const imageIds = [
    "1600596542815-ffad4c1539a9", "1600607687939-ce8a6c25118c", "1600585154340-be6161a56a0c",
    "1600210492486-724fe5c67fb0", "1600566753086-00f18fb6b3ea", "1600607687920-4e2a09cf159d",
    "1600047509807-ba8f99d2cdde", "1600607687920-4e2a09cf159d", "1600566753190-17f0baa2a6c3",
    "1600047509782-20d39509f26d", "1600566753190-17f0baa2a6c3", "1600607687920-4e2a09cf159d",
    "1600585154340-be6161a56a0c", "1600566753086-00f18fb6b3ea", "1600607687939-ce8a6c25118c",
    "1600047509807-ba8f99d2cdde", "1600210492486-724fe5c67fb0", "1600596542815-ffad4c1539a9",
    "1600585154340-be6161a56a0c", "1600607687920-4e2a09cf159d", "1600566753190-17f0baa2a6c3",
    "1600047509782-20d39509f26d", "1600566753086-00f18fb6b3ea", "1600607687939-ce8a6c25118c",
    "1600596542815-ffad4c1539a9", "1600210492486-724fe5c67fb0", "1600607687920-4e2a09cf159d",
    "1600585154340-be6161a56a0c", "1600047509807-ba8f99d2cdde", "1600566753086-00f18fb6b3ea"
  ];

  const records = [
    ["luxury-independent-house", "Luxury Independent House", "Independent House", "For Sale", "Mysuru", "Vijayanagar", 8500000, 3, 2, 1800, "Semi-furnished"],
    ["modern-2bhk-apartment", "Modern 2BHK Apartment", "Apartment", "For Rent", "Bengaluru", "Whitefield", 25000, 2, 2, 1200, "Fully furnished"],
    ["beautiful-family-villa", "Beautiful Family Villa", "Villa", "For Sale", "Mangaluru", "Bejai", 12000000, 4, 3, 2400, "Semi-furnished"],
    ["garden-view-1bhk-apartment", "Garden View 1BHK Apartment", "Apartment", "For Rent", "Bengaluru", "Jayanagar", 18000, 1, 1, 750, "Fully furnished"],
    ["family-home-mysuru", "Bright 3BHK Family Home", "Independent House", "For Rent", "Mysuru", "Saraswathipuram", 32000, 3, 2, 1650, "Unfurnished"],
    ["lakeview-3bhk-apartment", "Lakeview 3BHK Apartment", "Apartment", "For Sale", "Bengaluru", "Hebbal", 7800000, 3, 2, 1550, "Semi-furnished"],
    ["courtyard-family-home", "Courtyard Family Home", "Independent House", "For Sale", "Hubballi", "Vidyanagar", 6800000, 3, 2, 1700, "Semi-furnished"],
    ["indiranagar-skyline-home", "Indiranagar Skyline Residence", "Apartment", "For Sale", "Bengaluru", "Indiranagar", 11200000, 3, 3, 1850, "Fully furnished"],
    ["koramangala-studio", "Bright Koramangala Studio", "Apartment", "For Rent", "Bengaluru", "Koramangala", 22000, 1, 1, 690, "Fully furnished"],
    ["whitefield-garden-villa", "Whitefield Garden Villa", "Villa", "For Sale", "Bengaluru", "Whitefield", 18500000, 4, 4, 3100, "Semi-furnished"],
    ["mysuru-palace-road-home", "Palace Road Family Home", "Independent House", "For Sale", "Mysuru", "Lakshmipuram", 9400000, 4, 3, 2200, "Unfurnished"],
    ["mandya-green-plots", "Green Meadows Residential Plot", "Residential Plot", "For Sale", "Mandya", "Ashok Nagar", 3200000, 0, 0, 0, "Unfurnished"],
    ["mandya-family-apartment", "Mandya Central 2BHK", "Apartment", "For Rent", "Mandya", "V.V. Nagar", 14500, 2, 2, 1080, "Unfurnished"],
    ["mangaluru-coastal-home", "Coastal Breeze Duplex", "Duplex", "For Sale", "Mangaluru", "Kadri", 9800000, 3, 3, 2050, "Semi-furnished"],
    ["mangaluru-sea-view-flat", "Sea View 2BHK Apartment", "Apartment", "For Rent", "Mangaluru", "Surathkal", 21000, 2, 2, 1180, "Fully furnished"],
    ["hassan-courtyard-home", "Hassan Courtyard House", "Independent House", "For Sale", "Hassan", "Vidya Nagar", 5600000, 3, 2, 1540, "Unfurnished"],
    ["hassan-city-apartment", "Hassan City 1BHK Apartment", "Apartment", "For Rent", "Hassan", "Hemavathi Nagar", 10500, 1, 1, 720, "Semi-furnished"],
    ["hubballi-luxury-villa", "Northgate Luxury Villa", "Luxury House", "For Sale", "Hubballi", "Gokul Road", 15800000, 4, 4, 2850, "Fully furnished"],
    ["hubballi-duplex", "Vidyanagar Modern Duplex", "Duplex", "For Rent", "Hubballi", "Vidyanagar", 28000, 3, 3, 1800, "Semi-furnished"],
    ["davanagere-family-home", "Saraswati Nagar Family Home", "Independent House", "For Sale", "Davanagere", "Saraswati Nagar", 6400000, 3, 2, 1680, "Unfurnished"],
    ["davanagere-apartment", "Premium 2BHK Near City Centre", "Apartment", "For Rent", "Davanagere", "PB Road", 16000, 2, 2, 1140, "Semi-furnished"],
    ["tumakuru-plots", "Greenfield Residential Plot", "Residential Plot", "For Sale", "Tumakuru", "Siddaganga Layout", 2750000, 0, 0, 0, "Unfurnished"],
    ["tumakuru-apartment", "Tumakuru Sunrise 2BHK", "Apartment", "For Sale", "Tumakuru", "Ashok Nagar", 4800000, 2, 2, 1260, "Semi-furnished"],
    ["chennai-beach-apartment", "Marina View 2BHK", "Apartment", "For Rent", "Chennai", "Adyar", 36000, 2, 2, 1220, "Fully furnished"],
    ["chennai-duplex", "Chennai Garden Duplex", "Duplex", "For Sale", "Chennai", "Velachery", 14500000, 4, 3, 2480, "Semi-furnished"],
    ["hyderabad-highrise", "Skyline 3BHK Residence", "Apartment", "For Sale", "Hyderabad", "Gachibowli", 12600000, 3, 3, 1920, "Fully furnished"],
    ["hyderabad-townhouse", "Westside Family Townhouse", "Independent House", "For Rent", "Hyderabad", "Kondapur", 42000, 3, 3, 2100, "Semi-furnished"],
    ["bengaluru-luxury-estate", "The Canopy Luxury Estate", "Luxury House", "For Sale", "Bengaluru", "Sarjapur Road", 24500000, 4, 5, 3600, "Fully furnished"],
    ["mysuru-modern-townhouse", "Chamundi View Townhouse", "Duplex", "For Sale", "Mysuru", "Bogadi", 7200000, 3, 3, 1900, "Semi-furnished"],
    ["mangaluru-plot", "Coastal Grove Residential Plot", "Residential Plot", "For Sale", "Mangaluru", "Kottara", 4100000, 0, 0, 0, "Unfurnished"],
    ["bengaluru-urban-2bhk", "Urban Nest 2BHK Apartment", "Apartment", "For Sale", "Bengaluru", "Electronic City", 6900000, 2, 2, 1280, "Semi-furnished"],
    ["bengaluru-lakeside-rental", "Lakeside 3BHK Apartment", "Apartment", "For Rent", "Bengaluru", "Bellandur", 38000, 3, 2, 1480, "Fully furnished"],
    ["bengaluru-starter-home", "Compact Starter Apartment", "Apartment", "For Rent", "Bengaluru", "Thanisandra", 16500, 1, 1, 680, "Unfurnished"],
    ["bengaluru-family-villa", "Palm Grove Family Villa", "Villa", "For Sale", "Bengaluru", "Yelahanka", 17200000, 4, 4, 2950, "Semi-furnished"],
    ["bengaluru-townhouse-rental", "Brookfield Townhouse", "Independent House", "For Rent", "Bengaluru", "Brookfield", 52000, 3, 3, 2150, "Fully furnished"],
    ["mysuru-lake-apartment", "Kukkarahalli Lake Apartment", "Apartment", "For Sale", "Mysuru", "Kuvempunagar", 6100000, 2, 2, 1320, "Semi-furnished"],
    ["mysuru-student-rental", "Quiet 1BHK Near University", "Apartment", "For Rent", "Mysuru", "Manasagangothri", 11500, 1, 1, 720, "Unfurnished"],
    ["mysuru-garden-villa", "Sandalwood Garden Villa", "Villa", "For Sale", "Mysuru", "Dattagalli", 10800000, 4, 3, 2550, "Fully furnished"],
    ["mysuru-family-rental", "Spacious Family Duplex", "Duplex", "For Rent", "Mysuru", "Hinkal", 26000, 3, 3, 1850, "Semi-furnished"],
    ["mangaluru-harbor-apartment", "Harbor View 2BHK", "Apartment", "For Sale", "Mangaluru", "Bolar", 7400000, 2, 2, 1350, "Fully furnished"],
    ["mangaluru-family-rental", "Green Court Family Home", "Independent House", "For Rent", "Mangaluru", "Kavoor", 24000, 3, 2, 1720, "Semi-furnished"],
    ["hubballi-city-apartment", "Central Hubballi 2BHK", "Apartment", "For Sale", "Hubballi", "Deshpande Nagar", 5200000, 2, 2, 1240, "Unfurnished"],
    ["hubballi-garden-rental", "Garden Lane Family House", "Independent House", "For Rent", "Hubballi", "Keshwapur", 19000, 3, 2, 1600, "Semi-furnished"],
    ["tumakuru-city-home", "Sira Road Modern Home", "Independent House", "For Sale", "Tumakuru", "Sira Road", 5900000, 3, 2, 1580, "Semi-furnished"],
    ["tumakuru-studio-rental", "Compact City Studio", "Apartment", "For Rent", "Tumakuru", "B.H. Road", 9000, 1, 1, 560, "Fully furnished"],
    ["chennai-adyar-family-home", "Adyar Garden Residence", "Independent House", "For Sale", "Chennai", "Adyar", 19800000, 4, 3, 2600, "Semi-furnished"],
    ["chennai-omr-rental", "OMR Tech Park 2BHK", "Apartment", "For Rent", "Chennai", "Sholinganallur", 28000, 2, 2, 1160, "Fully furnished"],
    ["chennai-velachery-apartment", "Velachery Corner Apartment", "Apartment", "For Sale", "Chennai", "Velachery", 8900000, 3, 2, 1450, "Unfurnished"],
    ["hyderabad-gachibowli-rental", "Gachibowli Executive Apartment", "Apartment", "For Rent", "Hyderabad", "Gachibowli", 35000, 2, 2, 1250, "Fully furnished"],
    ["hyderabad-garden-house", "Kondapur Garden House", "Independent House", "For Sale", "Hyderabad", "Kondapur", 15400000, 4, 4, 2750, "Semi-furnished"],
    ["hyderabad-starter-rental", "Miyapur Starter Apartment", "Apartment", "For Rent", "Hyderabad", "Miyapur", 16000, 2, 2, 1050, "Unfurnished"],
    ["pune-hillside-apartment", "Hillside 3BHK Residence", "Apartment", "For Sale", "Pune", "Baner", 13200000, 3, 3, 1680, "Semi-furnished"],
    ["pune-it-park-rental", "Modern Hinjawadi Apartment", "Apartment", "For Rent", "Pune", "Hinjawadi", 27000, 2, 2, 1120, "Fully furnished"],
    ["pune-family-villa", "Maple Grove Villa", "Villa", "For Sale", "Pune", "Wakad", 18500000, 4, 4, 2850, "Semi-furnished"],
    ["kochi-waterfront-apartment", "Backwater View Apartment", "Apartment", "For Sale", "Kochi", "Vyttila", 9600000, 3, 3, 1580, "Fully furnished"],
    ["kochi-city-rental", "City Centre 2BHK Rental", "Apartment", "For Rent", "Kochi", "Kakkanad", 23000, 2, 2, 1180, "Semi-furnished"],
    ["coimbatore-garden-home", "Race Course Garden Home", "Independent House", "For Sale", "Coimbatore", "Race Course", 11800000, 4, 3, 2450, "Semi-furnished"],
    ["coimbatore-apartment-rental", "Peelamedu 2BHK Apartment", "Apartment", "For Rent", "Coimbatore", "Peelamedu", 18000, 2, 2, 1100, "Unfurnished"],
    ["jaipur-courtyard-villa", "Pink City Courtyard Villa", "Villa", "For Sale", "Jaipur", "Vaishali Nagar", 14200000, 4, 4, 2700, "Fully furnished"],
    ["mandya-riverside-rental", "Riverside 2BHK Family Home", "Independent House", "For Rent", "Mandya", "K.R. Road", 13000, 2, 2, 1100, "Semi-furnished"]
  ];

  const amenities = ["24/7 security", "Covered parking", "Power backup", "Lift", "Water supply", "Children's play area", "Landscaped gardens", "Community hall"];
  const cityCoordinates = {
    Bengaluru: { lat: 12.9716, lng: 77.5946, state: "Karnataka" },
    Mysuru: { lat: 12.2958, lng: 76.6394, state: "Karnataka" },
    Mangaluru: { lat: 12.9141, lng: 74.8560, state: "Karnataka" },
    Hubballi: { lat: 15.3647, lng: 75.1240, state: "Karnataka" },
    Chennai: { lat: 13.0827, lng: 80.2707, state: "Tamil Nadu" },
    Hyderabad: { lat: 17.3850, lng: 78.4867, state: "Telangana" },
    Mandya: { lat: 12.5242, lng: 76.8951, state: "Karnataka" },
    Hassan: { lat: 13.0050, lng: 76.1025, state: "Karnataka" },
    Davanagere: { lat: 14.4644, lng: 75.9240, state: "Karnataka" },
    Tumakuru: { lat: 13.3409, lng: 77.1134, state: "Karnataka" },
    Pune: { lat: 18.5204, lng: 73.8567, state: "Maharashtra" },
    Kochi: { lat: 9.9312, lng: 76.2673, state: "Kerala" },
    Coimbatore: { lat: 11.0168, lng: 76.9558, state: "Tamil Nadu" },
    Jaipur: { lat: 26.9124, lng: 75.7873, state: "Rajasthan" }
  };
  const homes = records.map((record, index) => {
    const [id, title, type, listing, city, location, price, bedrooms, bathrooms, area, furnishing] = record;
    const plotArea = type === "Residential Plot" ? 1200 + index * 45 : Math.round(area * (1.2 + (index % 4) * .12));
    const image = `https://images.unsplash.com/photo-${imageIds[index % imageIds.length]}?auto=format&fit=crop&w=960&q=85`;
    const coordinateSet = cityCoordinates[city] || { lat: 12.9716, lng: 77.5946, state: "Karnataka" };
    const latitude = Number((coordinateSet.lat + (((index % 5) - 2) * 0.018) + ((index % 3) * 0.004)).toFixed(5));
    const longitude = Number((coordinateSet.lng + (((index % 6) - 3) * 0.018) + ((index % 4) * 0.005)).toFixed(5));
    const address = `${index + 12}, ${location}, ${city}, ${coordinateSet.state}, India`;
    return {
      id, title, type, listing, city, location, price, bedrooms, bathrooms, area, furnishing, image,
      images: [image, `https://images.unsplash.com/photo-${imageIds[(index + 5) % imageIds.length]}?auto=format&fit=crop&w=960&q=85`, `https://images.unsplash.com/photo-${imageIds[(index + 11) % imageIds.length]}?auto=format&fit=crop&w=960&q=85`],
      description: `${title} offers a thoughtfully planned home in ${location}, ${city}. Enjoy comfortable living, excellent connectivity, and convenient access to local shopping, schools, and everyday essentials.`,
      address,
      latitude,
      longitude,
      propertyId: `EH-${String(1001 + index)}`,
      plotArea,
      parking: type !== "Residential Plot",
      floor: bedrooms ? 1 + index % 8 : 0,
      totalFloors: bedrooms ? 4 + index % 12 : 0,
      age: 1 + index % 12,
      gym: index % 3 === 0,
      pool: index % 4 === 0,
      amenities: amenities.slice(0, 4 + index % 5),
      waterSupply: index % 3 === 0 ? "24-hour municipal & borewell" : "Municipal with overhead storage",
      security: index % 2 === 0 ? "Gated community, CCTV & security staff" : "Secure building access",
      ownerName: ["Ananya Rao", "Rahul Mehta", "Priya Shetty", "Arjun Nair"][index % 4],
      ownerPhone: `+91 98${String(76543210 + index * 127).slice(0, 8)}`,
      availability: index % 9 === 0 ? "Available soon" : "Available now"
    };
  });

  const storage = {
    read(key, fallback) {
      try {
        const value = localStorage.getItem(key);
        return value ? JSON.parse(value) : fallback;
      } catch (error) {
        console.error("Could not read saved E-Housing data.", error);
        return fallback;
      }
    },
    write(key, value) {
      try {
        localStorage.setItem(key, JSON.stringify(value));
        return true;
      } catch (error) {
        console.error("Could not save E-Housing data.", error);
        return false;
      }
    }
  };

  window.HousingData = { homes, storage };

  // Replace these Pannellum demo panoramas with real 2:1 equirectangular room photos.
  const sampleTourRooms = [
    { id: "living-room", name: "Living Room", image: "https://pannellum.org/images/alma.jpg" },
    { id: "bedroom", name: "Bedroom", image: "https://pannellum.org/images/bma-1.jpg" },
    { id: "kitchen", name: "Kitchen", image: "https://pannellum.org/images/cerro-toco-0.jpg" },
    { id: "bathroom", name: "Bathroom", image: "https://pannellum.org/images/cerro-toco-1.jpg" },
    { id: "balcony", name: "Balcony", image: "https://pannellum.org/images/alma.jpg" }
  ];
  window.HousingTours = {
    "luxury-independent-house": sampleTourRooms,
    "modern-2bhk-apartment": sampleTourRooms,
    "beautiful-family-villa": sampleTourRooms
  };
})();

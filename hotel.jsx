// Hotel Service Module

// Hotel availability data
export const hotelRooms = {
  'Deluxe Suite': {
    pricePerNight: 299,
    maxGuests: 4,
    amenities: ['King Bed', 'Ocean View', 'Jacuzzi', 'Mini Bar'],
    availability: {
      '2025-01-15': ['available', 'available', 'available'],
      '2025-01-16': ['available', 'available', 'booked'],
      '2025-01-17': ['available', 'booked', 'booked']
    },
    isActive: true
  },
  'Standard Room': {
    pricePerNight: 149,
    maxGuests: 2,
    amenities: ['Queen Bed', 'City View', 'Work Desk', 'WiFi'],
    availability: {
      '2025-01-15': ['available', 'available', 'available'],
      '2025-01-16': ['available', 'available', 'available'],
      '2025-01-17': ['available', 'available', 'available']
    },
    isActive: true
  },
  'Family Room': {
    pricePerNight: 399,
    maxGuests: 6,
    amenities: ['2 Bedrooms', 'Kitchen', 'Living Area', 'Balcony'],
    availability: {
      '2025-01-15': ['available', 'available', 'booked'],
      '2025-01-16': ['available', 'booked', 'booked'],
      '2025-01-17': ['available', 'available', 'available']
    },
    isActive: true
  },
  'Luxury Penthouse': {
    pricePerNight: 599,
    maxGuests: 8,
    amenities: ['2 Bedrooms', 'Private Pool', 'Concierge', 'Fine Dining Access'],
    availability: {
      '2025-01-15': ['booked', 'available', 'booked'],
      '2025-01-16': ['available', 'booked', 'available'],
      '2025-01-17': ['available', 'available', 'booked']
    },
    isActive: true
  }
};

// Hotel amenities
export const hotelAmenities = {
  'Swimming Pool': 'Olympic-sized heated pool with cabanas',
  'Spa & Wellness': '5-star spa with massage and treatments',
  'Restaurant': '3 on-site restaurants with international cuisine',
  'Gym': '24-hour fitness center with personal trainers',
  'Business Center': 'Full conference and meeting facilities',
  'Concierge': 'Round-the-clock concierge service',
  'Room Service': '24-hour room service and dining',
  'Parking': 'Complimentary valet and self-parking',
  'WiFi': 'High-speed internet throughout property',
  'Beach Access': 'Direct access to private beach'
};

// Validate room booking
export function validateRoomBooking(roomType, checkInDate, nights, numGuests) {
  if (!roomType || !hotelRooms[roomType]) {
    return { valid: false, error: 'Room type not found' };
  }
  
  const room = hotelRooms[roomType];
  
  if (!room.isActive) {
    return { valid: false, error: 'This room type is currently unavailable' };
  }
  
  if (numGuests > room.maxGuests) {
    return { valid: false, error: `Maximum ${room.maxGuests} guests allowed for this room` };
  }
  
  if (!checkInDate || !room.availability[checkInDate]) {
    return { valid: false, error: 'No availability on selected check-in date' };
  }
  
  if (!nights || parseInt(nights) < 1) {
    return { valid: false, error: 'Please specify at least 1 night stay' };
  }
  
  // Simple availability check
  const hasAvailable = room.availability[checkInDate].some(slot => slot === 'available');
  if (!hasAvailable) {
    return { valid: false, error: 'All rooms fully booked for selected date' };
  }
  
  return { valid: true };
}

// Calculate stay cost based on check-in date and number of nights
export function calculateStayCost(roomType, checkInDate, nights) {
  const room = hotelRooms[roomType];
  if (!room) return { nights: 0, totalCost: 0, costPerNight: 0 };
  
  const validNights = Math.max(1, parseInt(nights) || 1);
  
  return {
    nights: validNights,
    costPerNight: room.pricePerNight,
    totalCost: room.pricePerNight * validNights,
    checkInDate: checkInDate
  };
}

// Token generation function
function generateBookingToken() {
  const timestamp = new Date().getTime();
  const random = Math.floor(Math.random() * 10000);
  return `BOOK-${timestamp}-${random}`.substring(0, 20);
}

// Save booking details to JSON file (mock implementation for frontend)
export function saveBookingToJSON(bookingData, userName) {
  const bookingRecord = {
    bookingId: generateBookingToken(),
    userName: userName || 'Guest',
    bookingDate: new Date().toISOString(),
    roomType: bookingData.roomType,
    checkInDate: bookingData.checkInDate,
    nights: bookingData.nights,
    numGuests: bookingData.numGuests,
    costPerNight: bookingData.costPerNight,
    totalCost: bookingData.totalCost,
    status: 'confirmed'
  };
  
  // In a real application, this would send to backend to save to file
  // For now, we log it and store in localStorage as backup
  console.log('Booking Record:', bookingRecord);
  
  // Store in localStorage for persistence
  const existingBookings = JSON.parse(localStorage.getItem('hotelBookings') || '[]');
  existingBookings.push(bookingRecord);
  localStorage.setItem('hotelBookings', JSON.stringify(existingBookings));
  
  // Simulate file save by logging
  console.log('Saved to file: hotelBookings.json', bookingRecord);
  
  return bookingRecord;
}
export function handleHotelWorkflow(message, context = {}) {
  // Get current stage and data from context to maintain conversation flow
  const currentStage = context?.stage || 'initial';
  const currentActivity = context?.activity || null;
  const roomType = context?.roomType || null;
  const checkInDate = context?.checkInDate || null;
  const nights = context?.nights || null;
  const numGuests = context?.numGuests || null;
  
  if (!message || !message.trim()) {
    if (currentStage === 'initial') {
      return {
        response: 'Welcome to our hotel booking service! Would you like to book a room, view available rooms, check availability, or see our amenities?',
        suggestions: ['Book Room', 'View Rooms', 'Check Availability', 'Amenities'],
        requiresInfo: true,
        activityContext: { activity: null, stage: 'choose-action' }
      };
    }
  }
  
  const lowerMessage = message.toLowerCase();
  
  // Detect user intent from message
  const intentPatterns = {
    booking: /\b(book|reserve|want|need|looking for|search for|i'd like to)\b/,
    availability: /\b(check|check availability|available|availability|when|date)\b/,
    viewRooms: /\b(view|show|see|display|list|types?|what rooms?)\b/,
    amenities: /\b(amenities?|facilities?|services?|gym|pool|spa|restaurant)\b/
  };
  
  const hasBookingIntent = intentPatterns.booking.test(lowerMessage);
  const hasAvailabilityIntent = intentPatterns.availability.test(lowerMessage);
  const hasViewRoomsIntent = intentPatterns.viewRooms.test(lowerMessage);
  const hasAmenitiesIntent = intentPatterns.amenities.test(lowerMessage);
  
  // Extract check-in date from message
  // Matches formats like: 2025-01-25, 2025/01/25, 25-01-2025, 25 January, 25th January
  const checkInPattern = /(\d{4}[-\/]\d{1,2}[-\/]\d{1,2})|(\d{1,2}(?:st|nd|rd|th)?\s+(?:january|february|march|april|may|june|july|august|september|october|november|december))/i;
  const checkInMatch = message.match(checkInPattern);
  let extractedCheckInDate = null;
  if (checkInMatch) {
    extractedCheckInDate = checkInMatch[0];
    // Normalize date format to YYYY-MM-DD if it's in day-month format
    const dayMonthPattern = /(\d{1,2})(?:st|nd|rd|th)?\s+(january|february|march|april|may|june|july|august|september|october|november|december)/i;
    const dayMonthMatch = extractedCheckInDate.match(dayMonthPattern);
    if (dayMonthMatch) {
      const day = dayMonthMatch[1].padStart(2, '0');
      const monthName = dayMonthMatch[2].toLowerCase();
      const monthMap = {
        'january': '01', 'february': '02', 'march': '03', 'april': '04',
        'may': '05', 'june': '06', 'july': '07', 'august': '08',
        'september': '09', 'october': '10', 'november': '11', 'december': '12'
      };
      const month = monthMap[monthName];
      extractedCheckInDate = `2025-${month}-${day}`;
    }
  }
  
  // Extract number of nights/days from message
  const nightsPattern = /(\d+)\s*(?:nights?|days?|stay)/i;
  const nightsMatch = message.match(nightsPattern);
  const extractedNights = nightsMatch ? nightsMatch[1] : null;
  
  // Extract number of guests from message
  const guestMatch = message.match(/(\d+)\s*(?:guests?|people|adults)/i);
  let extractedNumGuests = null;
  if (guestMatch) {
    extractedNumGuests = parseInt(guestMatch[1]);
  }
  
  // Room type matching
  let selectedRoomType = null;
  const roomTypes = Object.keys(hotelRooms);
  for (const rt of roomTypes) {
    if (lowerMessage.includes(rt.toLowerCase())) {
      selectedRoomType = rt;
      break;
    }
  }
  
  // Use context values if available, otherwise use extracted values
  const finalCheckInDate = checkInDate || extractedCheckInDate;
  const finalNights = nights || extractedNights;
  const finalNumGuests = numGuests || extractedNumGuests;
  const finalRoomType = roomType || selectedRoomType;
  
  // Handle amenities intent
  if (hasAmenitiesIntent) {
    const amenityList = Object.entries(hotelAmenities)
      .map(([name, desc]) => `• ${name}: ${desc}`)
      .join('\n');
    
    return {
      response: `Our hotel features premium amenities:\n\n${amenityList}\n\nWhat else can I help you with?`,
      suggestions: ['Book Room', 'View Rooms', 'Check Availability'],
      requiresInfo: false,
      activityContext: { activity: 'View Amenities', stage: 'amenities-display' }
    };
  }
  
  // Handle view rooms intent
  if (hasViewRoomsIntent && !hasBookingIntent) {
    const roomList = roomTypes
      .map(rt => {
        const room = hotelRooms[rt];
        return `• ${rt} - $${room.pricePerNight}/night (Max ${room.maxGuests} guests)`;
      })
      .join('\n');
    
    return {
      response: `Available room types:\n\n${roomList}\n\nWhich room would you like to book?`,
      suggestions: roomTypes,
      requiresInfo: true,
      activityContext: { activity: 'View Rooms', stage: 'select-room-from-view' }
    };
  }
  
  // Handle booking intent with linear flow
  if (hasBookingIntent) {
    // Step 1: Ask for room type if not provided
    if (!finalRoomType) {
      const roomList = roomTypes
        .map(rt => {
          const room = hotelRooms[rt];
          return `• ${rt} - $${room.pricePerNight}/night`;
        })
        .join('\n');
      
      return {
        response: `Great! Let's book your room. Which room type would you prefer?\n\n${roomList}`,
        suggestions: roomTypes,
        requiresInfo: true,
        activityContext: {
          activity: 'Book Room',
          checkInDate: finalCheckInDate,
          nights: finalNights,
          numGuests: finalNumGuests,
          stage: 'enter-room-type'
        }
      };
    }
    
    // Step 2: Ask for check-in date if not provided
    if (!finalCheckInDate) {
      return {
        response: `Perfect! You've selected ${finalRoomType}. What's your check-in date? (format: YYYY-MM-DD or e.g., "25th January")`,
        suggestions: ['2025-01-25', '2025-01-26', '2025-01-27'],
        requiresInfo: true,
        activityContext: {
          activity: 'Book Room',
          roomType: finalRoomType,
          nights: finalNights,
          numGuests: finalNumGuests,
          stage: 'enter-check-in-date'
        }
      };
    }
    
    // Step 3: Ask for number of nights if not provided
    if (!finalNights) {
      return {
        response: `Check-in on ${finalCheckInDate}. How many nights will you be staying?`,
        suggestions: ['1 Night', '2 Nights', '3 Nights', '5 Nights', '7 Nights'],
        requiresInfo: true,
        activityContext: {
          activity: 'Book Room',
          roomType: finalRoomType,
          checkInDate: finalCheckInDate,
          numGuests: finalNumGuests,
          stage: 'enter-nights'
        }
      };
    }
    
    // Step 4: Ask for number of guests if not provided
    if (!finalNumGuests) {
      return {
        response: `${finalRoomType} for ${finalNights} night${finalNights > 1 ? 's' : ''} on ${finalCheckInDate}. How many guests will be staying?`,
        suggestions: ['1 Guest', '2 Guests', '3 Guests', '4 Guests', '5+ Guests'],
        requiresInfo: true,
        activityContext: {
          activity: 'Book Room',
          roomType: finalRoomType,
          checkInDate: finalCheckInDate,
          nights: finalNights,
          stage: 'enter-guests'
        }
      };
    }
    
    // Step 5: All details provided - validate and confirm
    if (finalRoomType && finalCheckInDate && finalNights && finalNumGuests) {
      const validation = validateRoomBooking(finalRoomType, finalCheckInDate, finalNights, finalNumGuests);
      
      if (!validation.valid) {
        return {
          response: `⚠️ Booking unavailable: ${validation.error}. Please try different dates or room type.`,
          suggestions: ['Try Different Dates', 'Change Room Type', 'Start Over'],
          requiresInfo: true,
          activityContext: {
            activity: 'Book Room',
            roomType: finalRoomType,
            checkInDate: finalCheckInDate,
            nights: finalNights,
            numGuests: finalNumGuests,
            stage: 'booking-failed'
          }
        };
      }
      
      const costInfo = calculateStayCost(finalRoomType, finalCheckInDate, finalNights);
      const bookingData = {
        roomType: finalRoomType,
        checkInDate: finalCheckInDate,
        nights: costInfo.nights,
        numGuests: finalNumGuests,
        costPerNight: costInfo.costPerNight,
        totalCost: costInfo.totalCost
      };
      
      return {
        response: `Perfect! ${finalRoomType} on ${finalCheckInDate} for ${costInfo.nights} night${costInfo.nights > 1 ? 's' : ''} for ${finalNumGuests} guest${finalNumGuests > 1 ? 's' : ''}.\n\nTotal cost: $${costInfo.totalCost}\n\nConfirm this booking?`,
        suggestions: ['Confirm Booking', 'Cancel'],
        requiresInfo: false,
        readyToExecute: true,
        activityContext: {
          activity: 'Book Room',
          roomType: finalRoomType,
          checkInDate: finalCheckInDate,
          nights: costInfo.nights,
          numGuests: finalNumGuests,
          totalCost: costInfo.totalCost,
          bookingData: bookingData,
          stage: 'confirm-booking'
        }
      };
    }
  }
  
  // Handle availability check
  if (hasAvailabilityIntent && !hasBookingIntent) {
    if (!finalRoomType) {
      return {
        response: `I'll help you check availability. Which room type are you interested in?`,
        suggestions: roomTypes,
        requiresInfo: true,
        activityContext: {
          activity: 'Check Availability',
          stage: 'enter-room-type-for-availability'
        }
      };
    }
    
    if (!finalCheckInDate) {
      return {
        response: `Checking ${finalRoomType}. What's your check-in date?`,
        suggestions: ['2025-01-25', '2025-01-26', '2025-01-27'],
        requiresInfo: true,
        activityContext: {
          activity: 'Check Availability',
          roomType: finalRoomType,
          stage: 'enter-check-in-date-for-availability'
        }
      };
    }
    
    const room = hotelRooms[finalRoomType];
    const availability = room?.availability[finalCheckInDate];
    
    if (!availability) {
      return {
        response: `No availability data for ${finalRoomType} on ${finalCheckInDate}. Please try a different date.`,
        suggestions: ['Try Different Date', 'View Other Rooms'],
        requiresInfo: true,
        activityContext: {
          activity: 'Check Availability',
          roomType: finalRoomType,
          stage: 'availability-not-found'
        }
      };
    }
    
    const availableCount = availability.filter(a => a === 'available').length;
    const bookedCount = availability.filter(a => a === 'booked').length;
    
    return {
      response: `${finalRoomType} on ${finalCheckInDate}: ${availableCount} available, ${bookedCount} booked.\n\nWould you like to book one?`,
      suggestions: ['Book This Room', 'Check Another Date', 'View Other Rooms'],
      requiresInfo: false,
      activityContext: {
        activity: 'Check Availability',
        roomType: finalRoomType,
        checkInDate: finalCheckInDate,
        stage: 'availability-shown'
      }
    };
  }
  
  // Default: Ask user what they want to do
  return {
    response: 'What would you like to do? (Book Room, View Rooms, Check Availability, or See Amenities)',
    suggestions: ['Book Room', 'View Rooms', 'Check Availability', 'Amenities'],
    requiresInfo: true,
    activityContext: { activity: null, stage: 'choose-action' }
  };
}

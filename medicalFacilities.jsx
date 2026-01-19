// Medical Facilities Service Module

// Doctors and their specializations
export const doctors = {
  'Dr. Sarah Johnson': { department: 'Cardiology', availability: { '2025-01-15': ['09:00', '10:00', '14:00'], '2025-01-16': ['11:00', '15:00'] }, isActive: true },
  'Dr. Michael Chen': { department: 'Neurology', availability: { '2025-01-15': ['10:30', '13:00'], '2025-01-16': ['09:00', '16:00'] }, isActive: true },
  'Dr. Emily Davis': { department: 'Orthopedics', availability: { '2025-01-15': ['11:00', '14:30'], '2025-01-16': ['10:00', '15:30'] }, isActive: true },
  'Dr. James Wilson': { department: 'Gastroenterology', availability: { '2025-01-15': ['09:30', '15:00'], '2025-01-16': ['11:30', '14:00'] }, isActive: true },
  'Dr. Lisa Anderson': { department: 'Dermatology', availability: { '2025-01-15': ['10:00', '13:30'], '2025-01-16': ['09:30', '16:30'] }, isActive: true },
  'Dr. Robert Martinez': { department: 'Pulmonology', availability: { '2025-01-15': ['11:00', '14:00'], '2025-01-16': ['10:30', '15:00'] }, isActive: true }
};

// Problem to department mapping
export const problemToDepartment = {
  'chest pain|heart|cardiac|palpitation|arrhythmia': 'Cardiology',
  'headache|migraine|dizziness|brain|memory loss|confusion': 'Neurology',
  'bone|fracture|joint|orthopedic|spine|back pain': 'Orthopedics',
  'stomach|gastric|digestive|acid|ulcer|nausea|vomiting': 'Gastroenterology',
  'skin|rash|acne|eczema|dermatology|hives|itching': 'Dermatology',
  'cough|breathing|lung|respiratory|asthma|shortness of breath': 'Pulmonology'
};

// Emergency keywords detection
export const emergencyKeywords = [
  'emergency', 'urgent', 'critical', 'severe', 'life-threatening',
  'unconscious', 'bleeding', 'chest pain', 'difficulty breathing',
  'cannot move', 'loss of consciousness', 'poisoning', 'overdose',
  'stroke', 'heart attack', 'seizure'
];

// Assess symptom severity
export function assessSymptomSeverity(message) {
  const lowerMessage = message.toLowerCase();
  const severeKeywords = ['severe', 'unbearable', 'intense', 'extreme', 'cannot', 'unable to', 'worse'];
  const hasSevereIndicator = severeKeywords.some(keyword => lowerMessage.includes(keyword));
  
  return {
    severity: hasSevereIndicator ? 'high' : 'normal',
    confidenceScore: Math.random() * 0.5 + 0.5
  };
}

// Validate slot availability
export function validateSlotAvailability(doctorName, date, time) {
  if (!doctorName || !doctors[doctorName]) {
    return { valid: false, error: 'Doctor not found' };
  }
  
  const doctor = doctors[doctorName];
  
  if (!doctor.isActive) {
    return { valid: false, error: 'Doctor is not currently available' };
  }
  
  if (!doctor.availability[date]) {
    return { valid: false, error: 'Doctor has no availability on this date' };
  }
  
  if (!doctor.availability[date].includes(time)) {
    return { valid: false, error: 'Selected time slot is not available' };
  }
  
  return { valid: true };
}

// Hospital workflow handler
export function handleHospitalWorkflow(message, context) {
  if (!message || !message.trim()) {
    return {
      response: 'Please describe your concern or specify a doctor you\'d like to consult.',
      suggestions: ['Schedule Appointment', 'View Doctors', 'Medical Records', 'Emergency'],
      requiresInfo: true,
      activityContext: { activity: null, stage: 'initial' }
    };
  }
  
  const lowerMessage = message.toLowerCase();
  
  // Check for emergency first - priority handling
  const isEmergency = emergencyKeywords.some(keyword => lowerMessage.includes(keyword));
  if (isEmergency) {
    return {
      response: '🚨 EMERGENCY DETECTED \n\nThis appears to be a medical emergency. Please call emergency services (911/112) immediately or go to the nearest emergency room. We will also alert our emergency team.',
      suggestions: ['Call Emergency', 'Go to ER', 'Continue Booking'],
      requiresInfo: false,
      isEmergency: true,
      activityContext: {
        activity: 'Emergency',
        problem: message,
        stage: 'emergency',
        priority: 'critical'
      }
    };
  }
  
  // Extract mentioned doctor - match by any part of the name
  let mentionedDoctor = Object.keys(doctors).find(doc => lowerMessage.includes(doc.toLowerCase()));
  
  // If no exact match, try partial name matching
  if (!mentionedDoctor) {
    mentionedDoctor = Object.keys(doctors).find(doc => {
      const nameParts = doc.toLowerCase().split(' ');
      return nameParts.some(part => part.length > 2 && lowerMessage.includes(part));
    });
  }
  
  // Extract mentioned date
  const datePatterns = [
    /(\d{4}[-\/]\d{1,2}[-\/]\d{1,2})/,
    /(\d{1,2}[-\/]\d{1,2}[-\/]\d{2,4})/,
    /(?:on|for|at)?\s+(january|february|march|april|may|june|july|august|september|october|november|december)?\s+(\d{1,2})/i
  ];
  let mentionedDate = null;
  for (const pattern of datePatterns) {
    const match = message.match(pattern);
    if (match) {
      mentionedDate = match[1] || match[0];
      break;
    }
  }
  
  // Extract mentioned time
  const timeMatch = message.match(/(\d{1,2}):(\d{2})\s*(am|pm)?/i);
  let mentionedTime = null;
  if (timeMatch) {
    mentionedTime = `${timeMatch[1]}:${timeMatch[2]}`;
  }
  
  // If all details are provided: doctor + date + time
  if (mentionedDoctor && mentionedDate && mentionedTime) {
    const doctorInfo = doctors[mentionedDoctor];
    const validation = validateSlotAvailability(mentionedDoctor, mentionedDate, mentionedTime);
    
    if (!validation.valid) {
      return {
        response: `⚠️ Slot unavailable: ${validation.error}. Please select another time or doctor.`,
        suggestions: doctorInfo.availability[mentionedDate] || ['Cancel'],
        requiresInfo: true,
        activityContext: {
          activity: 'Schedule Appointment',
          doctor: mentionedDoctor,
          department: doctorInfo.department,
          date: mentionedDate,
          stage: 'select-time',
          error: validation.error
        }
      };
    } else {
      // Time slot available - confirm booking
      return {
        response: `Perfect! I've found an available slot for ${mentionedDoctor} on ${mentionedDate} at ${mentionedTime}. Please confirm to proceed with the booking.`,
        suggestions: ['Confirm Booking', 'Change Time', 'Cancel'],
        requiresInfo: false,
        readyToExecute: true,
        activityContext: {
          activity: 'Schedule Appointment',
          doctor: mentionedDoctor,
          department: doctorInfo.department,
          date: mentionedDate,
          time: mentionedTime,
          stage: 'confirm-booking'
        }
      };
    }
  }
  
  // If doctor + date mentioned (but no time)
  if (mentionedDoctor && mentionedDate) {
    const doctorInfo = doctors[mentionedDoctor];
    const availableTimes = doctorInfo.availability[mentionedDate] || [];
    return {
      response: `Great! ${mentionedDoctor} is available on ${mentionedDate}. Available times are: ${availableTimes.join(', ')}. Which time would you prefer?`,
      suggestions: availableTimes,
      requiresInfo: true,
      activityContext: {
        activity: 'Schedule Appointment',
        doctor: mentionedDoctor,
        department: doctorInfo.department,
        date: mentionedDate,
        stage: 'select-time'
      }
    };
  }
  
  // If only doctor is mentioned (no date or time) - book earliest available
  if (mentionedDoctor) {
    const doctorInfo = doctors[mentionedDoctor];
    const availableDates = Object.keys(doctorInfo.availability);
    const earliestDate = availableDates[0];
    const earliestTime = doctorInfo.availability[earliestDate][0];
    
    return {
      response: `Perfect! I've found an available slot for ${mentionedDoctor} on ${earliestDate} at ${earliestTime}. Please confirm to proceed with the booking.`,
      suggestions: ['Confirm Booking', 'Change Time', 'Cancel'],
      requiresInfo: false,
      readyToExecute: true,
      activityContext: {
        activity: 'Schedule Appointment',
        doctor: mentionedDoctor,
        department: doctorInfo.department,
        date: earliestDate,
        time: earliestTime,
        stage: 'confirm-booking'
      }
    };
  }
  
  // If patient describes problem but no doctor specified
  if (!mentionedDoctor) {
    const severity = assessSymptomSeverity(message);
    
    let recommendedDepartment = null;
    for (const [keywords, dept] of Object.entries(problemToDepartment)) {
      if (keywords.split('|').some(keyword => lowerMessage.includes(keyword))) {
        recommendedDepartment = dept;
        break;
      }
    }
    
    if (recommendedDepartment) {
      const departmentDoctors = Object.entries(doctors)
        .filter(([_, info]) => info.department === recommendedDepartment && info.isActive)
        .map(([name, _]) => name);
      
      if (departmentDoctors.length === 0) {
        return {
          response: `No ${recommendedDepartment} doctors are currently available. Would you like to see a different specialist?`,
          suggestions: Object.keys(doctors).slice(0, 3),
          requiresInfo: true,
          activityContext: {
            activity: 'Schedule Appointment',
            problem: message,
            recommendedDepartment,
            stage: 'select-doctor'
          }
        };
      }
      
      return {
        response: `Based on your symptoms (severity: ${severity.severity}), I recommend consulting our ${recommendedDepartment} specialists. We have the following doctors available:\n${departmentDoctors.join('\n')}\nWhich doctor would you like to consult?`,
        suggestions: departmentDoctors,
        requiresInfo: true,
        activityContext: {
          activity: 'Schedule Appointment',
          problem: message,
          recommendedDepartment,
          symptomSeverity: severity.severity,
          timestamp: new Date().toISOString(),
          stage: 'select-doctor'
        }
      };
    }
    
    const firstDoctor = Object.entries(doctors)[0];
    
    if (firstDoctor) {
      const [doctorName, doctorInfo] = firstDoctor;
      const availableDates = Object.keys(doctorInfo.availability);
      const earliestDate = availableDates[0];
      const earliestTime = doctorInfo.availability[earliestDate][0];
      
      return {
        response: `Based on your concern, I recommend our General Practice services. I've found an available appointment with ${doctorName} on ${earliestDate} at ${earliestTime}. Please confirm to proceed with the booking.`,
        suggestions: ['Confirm Booking', 'Change Doctor', 'Cancel'],
        requiresInfo: false,
        readyToExecute: true,
        activityContext: {
          activity: 'Schedule Appointment',
          problem: message,
          doctor: doctorName,
          department: doctorInfo.department,
          date: earliestDate,
          time: earliestTime,
          stage: 'confirm-booking'
        }
      };
    }
    
    return {
      response: 'Thank you for sharing your concern. Our team can help. Which doctor would you prefer to consult?',
      suggestions: Object.keys(doctors).slice(0, 3),
      requiresInfo: true,
      activityContext: {
        activity: 'Schedule Appointment',
        problem: message,
        stage: 'select-doctor'
      }
    };
  }
  
  return {
    response: 'How can I help you with your hospital appointment?',
    suggestions: ['Schedule Appointment', 'View Doctors', 'Medical Records'],
    requiresInfo: true,
    activityContext: { activity: null, stage: 'initial' }
  };
}

import React, { useState, useRef, useEffect } from 'react';
import { Send, Mic, MicOff, Menu, X, Paperclip, Stethoscope, Home, ShoppingCart, User, Bot } from 'lucide-react';
import { handleHospitalWorkflow, doctors as medicalDoctors } from './medicalFacilities.jsx';
import { handleHotelWorkflow, hotelRooms, saveBookingToJSON } from './hotel.jsx';
import { handleShoppingWorkflow, productCatalog } from './shopping.jsx';

// Activity definitions with required parameters
const activities = {
  hospital: {
    'Schedule Appointment': { required: ['doctor', 'date', 'time'], questions: ['Which doctor?', 'What date?', 'What time?'] },
    'View Doctors': { required: [], questions: [] },
    'Medical Records': { required: ['patientId'], questions: ['Patient ID?'] },
    'Emergency': { required: [], questions: [] }
  },
  hotel: {
    'Check Availability': { required: ['checkIn', 'checkOut', 'roomType'], questions: ['Check-in date?', 'Check-out date?', 'Room type?'] },
    'View Rooms': { required: [], questions: [] },
    'Book Room': { required: ['roomType', 'checkIn', 'checkOut', 'guests'], questions: ['Room type?', 'Check-in date?', 'Check-out date?', 'Number of guests?'] },
    'Amenities': { required: [], questions: [] }
  },
  shopping: {
    'Browse Products': { required: ['category'], questions: ['Product category?'] },
    'View Cart': { required: [], questions: [] },
    'Track Order': { required: ['orderId'], questions: ['Order ID?'] },
    'Returns': { required: ['orderId'], questions: ['Order ID?'] }
  }
};

// Hospital-specific data: Doctors and their specializations
// Now imported from medicalFacilities.jsx
const doctors = medicalDoctors;

// Mock API for testing - Replace with your actual backend endpoints
const mockAPI = {
  // POST endpoint for sending chat messages with activity processing
  // Endpoint: /api/chat
  // Body: { message: string, context: { service: string, files?: File[] } }
  sendMessage: async (message, context) => {
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    // For hospital service, handle medical problem workflow
    if (context.service === 'hospital') {
      return handleHospitalWorkflow(message, context);
    }
    
    // For hotel service, handle hotel booking workflow
    if (context.service === 'hotel') {
      return handleHotelWorkflow(message, context.activityContext);
    }
    
    // For other services, use standard activity analysis
    const analysis = analyzeUserMessage(message, context.service);
    
    if (analysis.missingParams.length > 0) {
      return {
        response: `I'd like to help you with ${analysis.activity || 'your request'}. ${analysis.missingParams.map(p => `I need: ${p}`).join('. ')}`,
        suggestions: analysis.nextQuestions || ['Cancel'],
        requiresInfo: true,
        activityContext: analysis
      };
    }
    
    return {
      response: `Great! Processing your ${analysis.activity} request with the information: ${Object.entries(analysis.params).map(([k, v]) => `${k}: ${v}`).join(', ')}. This would be sent to /api/services/${context.service}/${analysis.activity.toLowerCase().replace(/\s/g, '-')}`,
      suggestions: ['Confirm', 'Modify', 'Cancel'],
      readyToExecute: true,
      activityContext: analysis
    };
  },
  
  // Analyze user message and extract activities
  analyzeUserMessage: async (message, service) => {
    await new Promise(resolve => setTimeout(resolve, 300));
    return analyzeUserMessage(message, service);
  },

  // POST endpoint for voice-to-text conversion
  // Endpoint: /api/voice/transcribe
  // Body: FormData with 'audio' field (audio blob)
  transcribeAudio: async (audioBlob) => {
    await new Promise(resolve => setTimeout(resolve, 1500));
    return {
      text: 'This is a mock transcription of your voice input'
    };
  },

  // POST endpoint for file upload
  // Endpoint: /api/upload
  // Body: FormData with 'files' field
  uploadFiles: async (files) => {
    await new Promise(resolve => setTimeout(resolve, 800));
    return {
      fileIds: files.map((_, i) => `file_${Date.now()}_${i}`),
      urls: files.map(f => URL.createObjectURL(f))
    };
  },

  // GET endpoint for service-specific actions
  // Hospital: GET /api/services/hospital/appointments
  // Hotel: GET /api/services/hotel/rooms
  // Shopping: GET /api/services/shop/products
  getServiceOptions: async (service) => {
    await new Promise(resolve => setTimeout(resolve, 600));
    const options = {
      hospital: ['Schedule Appointment', 'View Doctors', 'Medical Records', 'Emergency'],
      hotel: ['Check Availability', 'View Rooms', 'Book Room', 'Amenities'],
      shopping: ['Browse Products', 'View Cart', 'Track Order', 'Returns']
    };
    return options[service] || [];
  },

  // POST endpoint to save appointment data
  // Endpoint: /api/appointments/save
  // Body: { appointment: {...}, user: {name, age, userId} }
  saveAppointment: async (appointmentData, userData) => {
    await new Promise(resolve => setTimeout(resolve, 800));
    const timestamp = new Date().toISOString();
    const appointment = {
      id: `APT-${Date.now()}`,
      ...appointmentData,
      userId: userData.id,
      userName: userData.name,
      userAge: userData.age,
      bookedAt: timestamp,
      status: 'confirmed'
    };
    
    console.log('Saving appointment:', appointment);
    return { success: true, appointmentId: appointment.id };
  }
};

// Emergency keywords detection - Now imported from medicalFacilities.jsx
// const emergencyKeywords = [...]

// Hospital-specific workflow handler - Now imported from medicalFacilities.jsx
// function handleHospitalWorkflow(message, context) { ... }

// Helper function to analyze user messages and extract activities
function analyzeUserMessage(message, service) {
  if (!service || !message || !message.trim()) {
    return { activity: null, params: {}, missingParams: [], nextQuestions: ['Please provide input'] };
  }

  const lowerMessage = message.toLowerCase();
  const serviceActivities = activities[service] || {};
  
  // Try to match activity keywords
  let matchedActivity = null;
  for (const activity of Object.keys(serviceActivities)) {
    if (lowerMessage.includes(activity.toLowerCase())) {
      matchedActivity = activity;
      break;
    }
  }
  
  if (!matchedActivity) {
    const availableActivities = Object.keys(serviceActivities);
    return {
      activity: null,
      params: {},
      missingParams: availableActivities,
      nextQuestions: availableActivities
    };
  }
  
  const activityConfig = serviceActivities[matchedActivity];
  const extractedParams = {};
  const missingParams = [];
  
  // Extract parameters from message
  activityConfig.required.forEach((param, idx) => {
    // Simple extraction logic - in production, use NLP
    const patterns = {
      doctor: /doctor:\s*([^,]+)|with\s+([^,]+)/i,
      date: /date:\s*([^,]+)|\b(\d{1,2}[-\/]\d{1,2}[-\/]\d{2,4})\b/,
      time: /time:\s*([^,]+)|\b(\d{1,2}:\d{2}\s*(?:am|pm)?)\b/i,
      patientId: /id:\s*([^\s,]+)|patient[^\s]*\s+([^\s,]+)/i,
      checkIn: /check.?in:\s*([^,]+)|\b(\d{1,2}[-\/]\d{1,2}[-\/]\d{2,4})\b/i,
      checkOut: /check.?out:\s*([^,]+)|\b(\d{1,2}[-\/]\d{1,2}[-\/]\d{2,4})\b/i,
      roomType: /room:\s*([^,]+)|type:\s*([^,]+)|(\b(?:single|double|suite|deluxe)\b)/i,
      guests: /guests?:\s*(\d+)|(\d+)\s*(?:people|person)/i,
      category: /category:\s*([^,]+)|for\s+([^,]+)/i,
      orderId: /order[^\s]*:\s*([^\s,]+)|#([^\s,]+)/i
    };
    
    const pattern = patterns[param];
    if (pattern) {
      const match = message.match(pattern);
      if (match) {
        extractedParams[param] = match[1] || match[2] || match[3] || 'provided';
      } else {
        missingParams.push(activityConfig.questions[idx] || `${param}?`);
      }
    }
  });
  
  return {
    activity: matchedActivity,
    params: extractedParams,
    missingParams,
    nextQuestions: missingParams.length > 0 ? missingParams : ['Confirm', 'Modify', 'Cancel'],
    requiredCount: activityConfig.required.length,
    providedCount: Object.keys(extractedParams).length
  };
}

const ChatBot = () => {
  const [messages, setMessages] = useState([
    {
      id: 1,
      type: 'bot',
      text: 'Hello!. How can I help you today?',
      timestamp: new Date()
    }
  ]);
  const [inputMessage, setInputMessage] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [selectedService, setSelectedService] = useState(null);
  const [attachedFiles, setAttachedFiles] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [activityContext, setActivityContext] = useState(null);
  const [conversationState, setConversationState] = useState('idle'); // idle, collecting-info, confirming, collecting-user-data
  const [hospitalContext, setHospitalContext] = useState({ selectedDoctor: null, selectedDate: null, selectedTime: null }); // Track doctor, date, time for hospital workflow
  const [userData, setUserData] = useState({ id: null, name: null, age: null }); // Collect user data for appointment
  const [collectingField, setCollectingField] = useState(null); // Track which field is being collected
  
  const messagesEndRef = useRef(null);
  const fileInputRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);

  // Load patient data from localStorage on component mount
  useEffect(() => {
    const savedPatientData = localStorage.getItem('patientData');
    if (savedPatientData) {
      try {
        const patientData = JSON.parse(savedPatientData);
        setUserData(patientData);
      } catch (error) {
        console.error('Error loading patient data:', error);
      }
    }
  }, []);

  const services = [
    { id: 'hospital', name: 'Hospital', icon: Stethoscope, color: '#ef4444', gradient: 'from-red-500 to-pink-500' },
    { id: 'hotel', name: 'Hotel', icon: Home, color: '#3b82f6', gradient: 'from-blue-500 to-cyan-500' },
    { id: 'shopping', name: 'Shopping', icon: ShoppingCart, color: '#8b5cf6', gradient: 'from-purple-500 to-indigo-500' }
  ];

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  // Save patient data to localStorage
  const savePatientData = (name, age) => {
    const patientData = {
      id: `USER-${Date.now()}`,
      name,
      age
    };
    localStorage.setItem('patientData', JSON.stringify(patientData));
    setUserData(patientData);
    return patientData;
  };

  // Extract patient name from message
  const extractNameFromMessage = (message) => {
    // Pattern: "my name is [name]" or "I am [name]" or "I'm [name]" or just "[name] here"
    const patterns = [
      /my name is\s+([a-zA-Z\s]+?)(?:\.|,|$)/i,
      /i(?:'m| am)\s+([a-zA-Z\s]+?)(?:\.|,|$)/i,
      /name[:\s]+([a-zA-Z\s]+?)(?:\.|,|$)/i,
      /i'm\s+([a-zA-Z\s]+?)(?:\.|,|$)/i
    ];
    
    for (const pattern of patterns) {
      const match = message.match(pattern);
      if (match && match[1]) {
        const extractedName = match[1].trim();
        if (extractedName.length > 2) {
          return extractedName;
        }
      }
    }
    return null;
  };

  const handleSendMessage = async () => {
    if (!inputMessage.trim() && attachedFiles.length === 0) return;
    
    // Handle user data collection (name, age)
    if (conversationState === 'collecting-user-data' && collectingField) {
      const userMessage = {
        id: Date.now(),
        type: 'user',
        text: inputMessage,
        timestamp: new Date(),
        service: selectedService
      };
      setMessages(prev => [...prev, userMessage]);
      
      if (collectingField === 'name') {
        setUserData(prev => ({ ...prev, name: inputMessage }));
        
        // Check if this is a hotel booking
        if (selectedService === 'hotel' && activityContext?.bookingData) {
          // Save hotel booking with the name
          const bookingRecord = saveBookingToJSON(activityContext.bookingData, inputMessage);
          
          const successMessage = {
            id: Date.now() + 1,
            type: 'bot',
            text: `✅ Your hotel booking has been confirmed!\n\n👤 Guest Name: ${inputMessage}\n🏨 Room Type: ${activityContext.roomType}\n📅 Check-in: ${activityContext.checkInDate}\n🌙 Nights: ${activityContext.nights}\n👥 Guests: ${activityContext.numGuests}\n💰 Total Cost: $${activityContext.totalCost}\n\n🎫 Booking ID: ${bookingRecord.bookingId}\n\nDetails saved to file. Enjoy your stay!`,
            suggestions: ['Book Another', 'View Rooms', 'Amenities'],
            timestamp: new Date(),
            isBooking: true,
            bookingId: bookingRecord.bookingId
          };
          setMessages(prev => [...prev, successMessage]);
          
          setConversationState('idle');
          setActivityContext(null);
          setCollectingField(null);
          setInputMessage('');
          
          console.log('Hotel booking completed:', bookingRecord);
          return;
        }
        
        // For hospital bookings, ask for age
        setCollectingField('age');
        
        const askAgeMessage = {
          id: Date.now() + 1,
          type: 'bot',
          text: 'What is your age?',
          suggestions: [],
          timestamp: new Date(),
          collectingUserData: true,
          dataField: 'age'
        };
        setMessages(prev => [...prev, askAgeMessage]);
        setInputMessage('');
        return;
      } else if (collectingField === 'age') {
        const age = parseInt(inputMessage);
        if (isNaN(age) || age < 1 || age > 150) {
          const errorMessage = {
            id: Date.now() + 1,
            type: 'bot',
            text: 'Please enter a valid age.',
            suggestions: [],
            timestamp: new Date()
          };
          setMessages(prev => [...prev, errorMessage]);
          setInputMessage('');
          return;
        }
        
        // Save patient data to localStorage
        const savedData = savePatientData(userData.name, age);
        setCollectingField(null);
        setConversationState('confirming');
        
        // Now save and show success
        const token = generateToken();
        
        mockAPI.saveAppointment(
          {
            doctor: activityContext.doctor,
            department: activityContext.department,
            date: activityContext.date,
            time: activityContext.time,
            token: token
          },
          savedData
        );
        
        const successMessage = {
          id: Date.now() + 1,
          type: 'bot',
          text: `✅ Your appointment has been successfully booked!\n\n👤 Patient Information:\n• Name: ${userData.name}\n• Age: ${age}\n\n📋 Appointment Details:\n• Doctor: ${activityContext.doctor}\n• Department: ${activityContext.department}\n• Date: ${activityContext.date}\n• Time: ${activityContext.time}\n\n🎫 Your Appointment Token: ${token}\n\nPlease save this token for reference.`,
          suggestions: ['View Details', 'Print Confirmation', 'Schedule Another'],
          timestamp: new Date(),
          isToken: true,
          token
        };
        setMessages(prev => [...prev, successMessage]);
        
        setConversationState('idle');
        setActivityContext(null);
        setHospitalContext({ selectedDoctor: null, selectedDate: null, selectedTime: null });
        setInputMessage('');
        
        // Log context for audit trail
        console.log('Appointment completed - Context:', {
          patientId: userData.id,
          patientName: userData.name,
          patientAge: userData.age,
          doctor: activityContext.doctor,
          timestamp: new Date().toISOString()
        });
        return;
      }
    }
    
    if (!selectedService) {
      const errorMessage = {
        id: Date.now(),
        type: 'bot',
        text: 'Please select a service first (Hospital, Hotel, or Shopping) from the menu.',
        suggestions: ['Select Service'],
        timestamp: new Date()
      };
      setMessages(prev => [...prev, errorMessage]);
      return;
    }

    const userMessage = {
      id: Date.now(),
      type: 'user',
      text: inputMessage,
      files: attachedFiles,
      timestamp: new Date(),
      service: selectedService
    };

    setMessages(prev => [...prev, userMessage]);
    setInputMessage('');
    setAttachedFiles([]);
    
    // Extract name from message if provided
    const extractedName = extractNameFromMessage(inputMessage);
    if (extractedName && !userData.name) {
      setUserData(prev => ({ ...prev, name: extractedName }));
    }
    
    setIsLoading(true);

    try {
      const response = await mockAPI.sendMessage(inputMessage, {
        service: selectedService,
        files: attachedFiles,
        selectedDoctor: hospitalContext?.selectedDoctor,
        selectedDate: hospitalContext?.selectedDate,
        selectedTime: hospitalContext?.selectedTime
      });

      if (response.activityContext) {
        setActivityContext(response.activityContext);
        
        if (response.requiresInfo) {
          setConversationState('collecting-info');
        } else if (response.readyToExecute) {
          setConversationState('confirming');
        }
      }

      const botMessage = {
        id: Date.now() + 1,
        type: 'bot',
        text: response.response,
        suggestions: response.suggestions,
        timestamp: new Date(),
        activityInfo: response.activityContext
      };

      setMessages(prev => [...prev, botMessage]);
    } catch (error) {
      console.error('Error sending message:', error);
      const errorMessage = {
        id: Date.now() + 1,
        type: 'bot',
        text: 'Sorry, I encountered an error. Please try again.',
        suggestions: ['Try Again'],
        timestamp: new Date()
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaRecorderRef.current = new MediaRecorder(stream);
      audioChunksRef.current = [];

      mediaRecorderRef.current.ondataavailable = (event) => {
        audioChunksRef.current.push(event.data);
      };

      mediaRecorderRef.current.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        
        setIsLoading(true);
        try {
          // API Call: POST /api/voice/transcribe
          const result = await mockAPI.transcribeAudio(audioBlob);
          setInputMessage(result.text);
        } catch (error) {
          console.error('Error transcribing audio:', error);
        } finally {
          setIsLoading(false);
        }

        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorderRef.current.start();
      setIsRecording(true);
    } catch (error) {
      console.error('Error accessing microphone:', error);
      alert('Could not access microphone. Please check permissions.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const handleFileSelect = async (event) => {
    const files = Array.from(event.target.files);
    
    try {
      // API Call: POST /api/upload
      const uploadResult = await mockAPI.uploadFiles(files);
      
      setAttachedFiles(prev => [...prev, ...files.map((file, index) => ({
        file,
        id: uploadResult.fileIds[index],
        url: uploadResult.urls[index]
      }))]);
    } catch (error) {
      console.error('Error uploading files:', error);
    }
  };

  const handleServiceSelect = async (serviceId) => {
    setSelectedService(serviceId);
    setShowMenu(false);

    // API Call: GET /api/services/{serviceId}/options
    const options = await mockAPI.getServiceOptions(serviceId);
    
    const service = services.find(s => s.id === serviceId);
    const botMessage = {
      id: Date.now(),
      type: 'bot',
      text: `Great! You've selected ${service.name} services. How can I assist you?`,
      suggestions: options,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, botMessage]);
  };

  const handleSuggestionClick = (suggestion) => {
    // Handle hospital appointment workflow
    if (selectedService === 'hospital' && activityContext?.stage) {
      // Check if suggestion is a department - if so, get doctors from that department
      const departments = Object.values(doctors).map(d => d.department).filter((v, i, a) => a.indexOf(v) === i);
      if (departments.includes(suggestion)) {
        // User clicked on a department
        const departmentDoctors = Object.entries(doctors)
          .filter(([_, info]) => info.department === suggestion)
          .map(([name, _]) => name);
        
        const userMessage = {
          id: Date.now(),
          type: 'user',
          text: `I would like to consult with ${suggestion} specialist`,
          timestamp: new Date(),
          service: selectedService
        };
        setMessages(prev => [...prev, userMessage]);
        
        const botMessage = {
          id: Date.now() + 1,
          type: 'bot',
          text: `Great! We have the following ${suggestion} doctors available:\n${departmentDoctors.join('\n')}\nWhich doctor would you prefer?`,
          suggestions: departmentDoctors,
          timestamp: new Date()
        };
        setMessages(prev => [...prev, botMessage]);
        
        setActivityContext(prev => ({
          ...prev,
          recommendedDepartment: suggestion,
          stage: 'select-doctor'
        }));
        return;
      }
      
      if (activityContext.stage === 'select-doctor') {
        // User selected a doctor
        setHospitalContext(prev => ({ ...prev, selectedDoctor: suggestion }));
        const doctorInfo = doctors[suggestion];
        const availableDates = Object.keys(doctorInfo.availability);
        
        const userMessage = {
          id: Date.now(),
          type: 'user',
          text: `I would like to consult with ${suggestion}`,
          timestamp: new Date(),
          service: selectedService
        };
        setMessages(prev => [...prev, userMessage]);
        
        const botMessage = {
          id: Date.now() + 1,
          type: 'bot',
          text: `Great! ${suggestion} is available on: ${availableDates.join(', ')}. Which date would you prefer?`,
          suggestions: availableDates,
          timestamp: new Date()
        };
        setMessages(prev => [...prev, botMessage]);
        
        setActivityContext(prev => ({
          ...prev,
          doctor: suggestion,
          stage: 'select-date',
          availableDates
        }));
        return;
      }
      
      if (activityContext.stage === 'select-date') {
        // User selected a date
        setHospitalContext(prev => ({ ...prev, selectedDate: suggestion }));
        const doctorInfo = doctors[activityContext.doctor];
        const availableTimes = doctorInfo.availability[suggestion] || [];
        
        const userMessage = {
          id: Date.now(),
          type: 'user',
          text: `I prefer ${suggestion}`,
          timestamp: new Date(),
          service: selectedService
        };
        setMessages(prev => [...prev, userMessage]);
        
        const botMessage = {
          id: Date.now() + 1,
          type: 'bot',
          text: `Available times on ${suggestion} are: ${availableTimes.join(', ')}. Please select a time.`,
          suggestions: availableTimes,
          timestamp: new Date()
        };
        setMessages(prev => [...prev, botMessage]);
        
        setActivityContext(prev => ({
          ...prev,
          date: suggestion,
          stage: 'select-time',
          availableTimes
        }));
        return;
      }
      
      if (activityContext.stage === 'select-time') {
        // User selected a time
        setHospitalContext(prev => ({ ...prev, selectedTime: suggestion }));
        
        const userMessage = {
          id: Date.now(),
          type: 'user',
          text: `I prefer ${suggestion}`,
          timestamp: new Date(),
          service: selectedService
        };
        setMessages(prev => [...prev, userMessage]);
        
        const botMessage = {
          id: Date.now() + 1,
          type: 'bot',
          text: `Perfect! I've found an available slot for ${activityContext.doctor} on ${activityContext.date} at ${suggestion}. Please confirm to proceed with the booking.`,
          suggestions: ['Confirm Booking', 'Choose Another Time', 'Cancel'],
          timestamp: new Date()
        };
        setMessages(prev => [...prev, botMessage]);
        
        setActivityContext(prev => ({
          ...prev,
          time: suggestion,
          stage: 'confirm-booking'
        }));
        return;
      }
      
      if (activityContext.stage === 'confirm-booking') {
        if (suggestion === 'Confirm Booking') {
          // Check if user data is complete
          if (!userData.name || !userData.age) {
            const userMessage = {
              id: Date.now(),
              type: 'user',
              text: 'Confirm Booking',
              timestamp: new Date(),
              service: selectedService
            };
            setMessages(prev => [...prev, userMessage]);
            
            const askNameMessage = {
              id: Date.now() + 1,
              type: 'bot',
              text: !userData.name 
                ? 'Before we confirm, could you please provide your full name?'
                : 'What is your age?',
              suggestions: [],
              timestamp: new Date(),
              collectingUserData: true
            };
            setMessages(prev => [...prev, askNameMessage]);
            setConversationState('collecting-user-data');
            setCollectingField(!userData.name ? 'name' : 'age');
            return;
          }

          const token = generateToken();
          
          const userMessage = {
            id: Date.now(),
            type: 'user',
            text: 'Confirm Booking',
            timestamp: new Date(),
            service: selectedService
          };
          setMessages(prev => [...prev, userMessage]);
          
          // Validate patient identification
          if (!userData.id) {
            userData.id = `USER-${Date.now()}`;
          }
          if (!userData.name || userData.name.length < 2) {
            const botMessage = {
              id: Date.now() + 1,
              type: 'bot',
              text: 'Patient name is required for appointment booking.',
              suggestions: [],
              timestamp: new Date()
            };
            setMessages(prev => [...prev, botMessage]);
            return;
          }
          
          // Prevent duplicate bookings with same patient and time
          const isDuplicate = messages.some(msg => 
            msg.isToken && 
            msg.activityInfo?.doctor === activityContext.doctor &&
            msg.activityInfo?.date === activityContext.date &&
            msg.activityInfo?.time === activityContext.time
          );
          if (isDuplicate) {
            const duplicateMessage = {
              id: Date.now() + 1,
              type: 'bot',
              text: 'ℹ️ You already have a booking for this time slot. Would you like to reschedule instead?',
              suggestions: ['View Appointment', 'Reschedule', 'Continue'],
              timestamp: new Date()
            };
            setMessages(prev => [...prev, duplicateMessage]);
            return;
          }
          
          // Save appointment data with existing patient info
          mockAPI.saveAppointment(
            {
              doctor: activityContext.doctor,
              department: activityContext.department,
              date: activityContext.date,
              time: activityContext.time,
              token: token,
              patientId: userData.id,
              symptom: activityContext.problem || 'General checkup'
            },
            userData
          );
          
          // Mock patient history
          const patientHistoryText = `📋 Patient History:\n• Previous Visits: 2\n• Last Visit: 2025-12-10\n• Allergies: None recorded\n• Medical Notes: Regular checkups`;
          
          const successMessage = {
            id: Date.now() + 1,
            type: 'bot',
            text: `✅ Your appointment has been successfully booked!\n\n👤 Patient Information:\n• Name: ${userData.name}\n• Age: ${userData.age}\n\n${patientHistoryText}\n\n📋 Appointment Details:\n• Doctor: ${activityContext.doctor}\n• Department: ${activityContext.department}\n• Date: ${activityContext.date}\n• Time: ${activityContext.time}\n\n🎫 Your Appointment Token: ${token}\n\nPlease save this token for reference.`,
            suggestions: ['View Details', 'Print Confirmation', 'Schedule Another'],
            timestamp: new Date(),
            isToken: true,
            token
          };
          setMessages(prev => [...prev, successMessage]);
          
          setConversationState('idle');
          setActivityContext(null);
          setHospitalContext({ selectedDoctor: null, selectedDate: null, selectedTime: null });
          setUserData({ id: null, name: null, age: null });
          return;
        } else if (suggestion === 'Choose Another Time') {
          const doctorInfo = doctors[activityContext.doctor];
          const availableTimes = doctorInfo.availability[activityContext.date] || [];
          
          const userMessage = {
            id: Date.now(),
            type: 'user',
            text: 'I would like to choose another time',
            timestamp: new Date(),
            service: selectedService
          };
          setMessages(prev => [...prev, userMessage]);
          
          const botMessage = {
            id: Date.now() + 1,
            type: 'bot',
            text: `Available times on ${activityContext.date} are: ${availableTimes.join(', ')}. Please select a time.`,
            suggestions: availableTimes,
            timestamp: new Date()
          };
          setMessages(prev => [...prev, botMessage]);
          
          setActivityContext(prev => ({
            ...prev,
            stage: 'select-time'
          }));
          return;
        } else if (suggestion === 'Cancel') {
          const userMessage = {
            id: Date.now(),
            type: 'user',
            text: 'Cancel',
            timestamp: new Date(),
            service: selectedService
          };
          setMessages(prev => [...prev, userMessage]);
          
          const botMessage = {
            id: Date.now() + 1,
            type: 'bot',
            text: 'Booking cancelled. How else can I help you?',
            suggestions: ['Schedule Appointment', 'View Doctors', 'Medical Records', 'Emergency'],
            timestamp: new Date()
          };
          setMessages(prev => [...prev, botMessage]);
          
          setConversationState('idle');
          setActivityContext(null);
          setHospitalContext({ selectedDoctor: null, selectedDate: null, selectedTime: null });
          return;
        }
      }
    }
    
    // Handle hotel booking workflow
    if (selectedService === 'hotel' && activityContext?.stage === 'confirm-booking') {
      if (suggestion === 'Confirm Booking') {
        const userMessage = {
          id: Date.now(),
          type: 'user',
          text: 'Confirm Booking',
          timestamp: new Date(),
          service: selectedService
        };
        setMessages(prev => [...prev, userMessage]);
        
        // Check if user data is complete
        if (!userData.name) {
          const askNameMessage = {
            id: Date.now() + 1,
            type: 'bot',
            text: 'Before we confirm, could you please provide your full name?',
            suggestions: [],
            timestamp: new Date(),
            collectingUserData: true
          };
          setMessages(prev => [...prev, askNameMessage]);
          setConversationState('collecting-user-data');
          setCollectingField('name');
          setActivityContext(prev => ({
            ...prev,
            bookingData: activityContext.bookingData
          }));
          return;
        }
        
        // Save booking to JSON file
        const bookingRecord = saveBookingToJSON(activityContext.bookingData, userData.name);
        
        const successMessage = {
          id: Date.now() + 1,
          type: 'bot',
          text: `✅ Your hotel booking has been confirmed!\n\n👤 Guest Name: ${userData.name}\n🏨 Room Type: ${activityContext.roomType}\n📅 Check-in: ${activityContext.checkInDate}\n🌙 Nights: ${activityContext.nights}\n👥 Guests: ${activityContext.numGuests}\n💰 Total Cost: $${activityContext.totalCost}\n\n🎫 Booking ID: ${bookingRecord.bookingId}\n\nDetails saved to file. Enjoy your stay!`,
          suggestions: ['Book Another', 'View Rooms', 'Amenities'],
          timestamp: new Date(),
          isBooking: true,
          bookingId: bookingRecord.bookingId
        };
        setMessages(prev => [...prev, successMessage]);
        
        setConversationState('idle');
        setActivityContext(null);
        setInputMessage('');
        
        console.log('Hotel booking completed:', bookingRecord);
        return;
      } else if (suggestion === 'Change Dates') {
        setActivityContext(prev => ({
          ...prev,
          stage: 'enter-check-in-date'
        }));
        const botMessage = {
          id: Date.now() + 1,
          type: 'bot',
          text: 'Please provide a new check-in date.',
          suggestions: ['Provide Date'],
          timestamp: new Date()
        };
        setMessages(prev => [...prev, botMessage]);
        return;
      } else if (suggestion === 'Change Room') {
        const roomTypes = Object.keys(hotelRooms);
        setActivityContext(prev => ({
          ...prev,
          stage: 'select-room-for-booking'
        }));
        const botMessage = {
          id: Date.now() + 1,
          type: 'bot',
          text: 'Which room type would you prefer instead?',
          suggestions: roomTypes,
          timestamp: new Date()
        };
        setMessages(prev => [...prev, botMessage]);
        return;
      }
    }
    
    // If we're collecting info, add the suggestion as input
    if (conversationState === 'collecting-info') {
      setInputMessage(suggestion);
    } else if (conversationState === 'confirming') {
      // Handle action buttons like Confirm, Modify, Cancel
      if (suggestion === 'Confirm') {
        const confirmMessage = {
          id: Date.now(),
          type: 'user',
          text: `Confirmed: ${activityContext?.activity || 'Activity'} with ${Object.entries(activityContext?.params || {}).map(([k, v]) => `${k}: ${v}`).join(', ')}`,
          timestamp: new Date(),
          service: selectedService
        };
        setMessages(prev => [...prev, confirmMessage]);
        
        const successMessage = {
          id: Date.now() + 1,
          type: 'bot',
          text: `✓ Your ${activityContext?.activity} request has been processed successfully!\n\nDetails:\n${Object.entries(activityContext?.params || {}).map(([k, v]) => `• ${k}: ${v}`).join('\n')}\n\nA confirmation has been sent to you.`,
          suggestions: ['New Request', 'View History', 'Need Help'],
          timestamp: new Date()
        };
        setMessages(prev => [...prev, successMessage]);
        setConversationState('idle');
        setActivityContext(null);
      } else if (suggestion === 'Modify') {
        const modifyMessage = {
          id: Date.now(),
          type: 'user',
          text: 'I would like to modify my request',
          timestamp: new Date(),
          service: selectedService
        };
        setMessages(prev => [...prev, modifyMessage]);
        
        const modifyBotMessage = {
          id: Date.now() + 1,
          type: 'bot',
          text: `What would you like to change? Current details:\n${Object.entries(activityContext?.params || {}).map(([k, v]) => `• ${k}: ${v}`).join('\n')}`,
          suggestions: [...Object.keys(activityContext?.params || {}), 'Cancel'],
          timestamp: new Date()
        };
        setMessages(prev => [...prev, modifyBotMessage]);
      } else if (suggestion === 'Cancel') {
        const cancelMessage = {
          id: Date.now(),
          type: 'user',
          text: 'Cancel',
          timestamp: new Date(),
          service: selectedService
        };
        setMessages(prev => [...prev, cancelMessage]);
        
        const cancelBotMessage = {
          id: Date.now() + 1,
          type: 'bot',
          text: 'Request cancelled. How else can I help you?',
          suggestions: Object.keys(activities[selectedService] || {}),
          timestamp: new Date()
        };
        setMessages(prev => [...prev, cancelBotMessage]);
        setConversationState('idle');
        setActivityContext(null);
      }
    } else {
      // Normal suggestion - use as input
      setInputMessage(suggestion);
    }
  };

  return (
    <div className="chatbot-container">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700&family=Space+Mono:wght@400;700&display=swap');

        * {
          margin: 0;
          padding: 0;
          box-sizing: border-box;
        }

        body {
          font-family: 'Outfit', sans-serif;
          overflow: hidden;
        }

        .chatbot-container {
          height: 100vh;
          width: 100vw;
          background: linear-gradient(135deg, #0f0f23 0%, #1a1a3e 50%, #16213e 100%);
          display: flex;
          flex-direction: column;
          position: relative;
          overflow: hidden;
        }

        .chatbot-container::before {
          content: '';
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: 
            radial-gradient(circle at 20% 50%, rgba(59, 130, 246, 0.1) 0%, transparent 50%),
            radial-gradient(circle at 80% 80%, rgba(139, 92, 246, 0.1) 0%, transparent 50%),
            radial-gradient(circle at 40% 20%, rgba(239, 68, 68, 0.05) 0%, transparent 50%);
          pointer-events: none;
        }

        .chat-header {
          padding: 1.5rem 2rem;
          background: rgba(255, 255, 255, 0.03);
          backdrop-filter: blur(20px);
          border-bottom: 1px solid rgba(255, 255, 255, 0.1);
          display: flex;
          justify-content: space-between;
          align-items: center;
          position: relative;
          z-index: 10;
        }

        .header-title {
          display: flex;
          align-items: center;
          gap: 0.75rem;
        }

        .header-title h1 {
          font-size: 1.5rem;
          font-weight: 700;
          background: linear-gradient(135deg, #60a5fa, #a78bfa);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
          letter-spacing: -0.02em;
        }

        .logo-icon {
          width: 36px;
          height: 36px;
          background: linear-gradient(135deg, #3b82f6, #8b5cf6);
          border-radius: 10px;
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow: 0 4px 12px rgba(59, 130, 246, 0.3);
          animation: pulse-glow 3s ease-in-out infinite;
        }

        @keyframes pulse-glow {
          0%, 100% {
            box-shadow: 0 4px 12px rgba(59, 130, 246, 0.3);
          }
          50% {
            box-shadow: 0 4px 20px rgba(59, 130, 246, 0.5);
          }
        }

        .menu-button {
          background: rgba(255, 255, 255, 0.05);
          border: 1px solid rgba(255, 255, 255, 0.1);
          color: white;
          padding: 0.75rem;
          border-radius: 12px;
          cursor: pointer;
          transition: all 0.3s ease;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .menu-button:hover {
          background: rgba(255, 255, 255, 0.1);
          border-color: rgba(255, 255, 255, 0.2);
          transform: translateY(-2px);
        }

        .service-menu {
          position: absolute;
          top: 100%;
          right: 2rem;
          margin-top: 0.5rem;
          background: rgba(15, 15, 35, 0.95);
          backdrop-filter: blur(20px);
          border: 1px solid rgba(255, 255, 255, 0.1);
          border-radius: 16px;
          padding: 1rem;
          min-width: 250px;
          box-shadow: 0 20px 40px rgba(0, 0, 0, 0.5);
          z-index: 100;
          animation: slideDown 0.3s ease-out;
        }

        @keyframes slideDown {
          from {
            opacity: 0;
            transform: translateY(-10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .service-item {
          display: flex;
          align-items: center;
          gap: 1rem;
          padding: 1rem;
          border-radius: 12px;
          cursor: pointer;
          transition: all 0.3s ease;
          margin-bottom: 0.5rem;
          background: rgba(255, 255, 255, 0.03);
          border: 1px solid transparent;
        }

        .service-item:hover {
          background: rgba(255, 255, 255, 0.08);
          border-color: rgba(255, 255, 255, 0.1);
          transform: translateX(5px);
        }

        .service-icon {
          width: 40px;
          height: 40px;
          border-radius: 10px;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        .service-name {
          color: white;
          font-weight: 500;
          font-size: 0.95rem;
        }

        .messages-container {
          flex: 1;
          overflow-y: auto;
          padding: 2rem;
          display: flex;
          flex-direction: column;
          gap: 1rem;
          scroll-behavior: smooth;
        }

        .messages-container::-webkit-scrollbar {
          width: 8px;
        }

        .messages-container::-webkit-scrollbar-track {
          background: rgba(255, 255, 255, 0.05);
          border-radius: 10px;
        }

        .messages-container::-webkit-scrollbar-thumb {
          background: rgba(255, 255, 255, 0.1);
          border-radius: 10px;
        }

        .messages-container::-webkit-scrollbar-thumb:hover {
          background: rgba(255, 255, 255, 0.15);
        }

        .message {
          display: flex;
          gap: 0.75rem;
          animation: messageSlide 0.4s ease-out;
          max-width: 70%;
        }

        @keyframes messageSlide {
          from {
            opacity: 0;
            transform: translateY(10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .message.user {
          align-self: flex-end;
          flex-direction: row-reverse;
        }

        .message-avatar {
          width: 36px;
          height: 36px;
          border-radius: 10px;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
        }

        .message.bot .message-avatar {
          background: linear-gradient(135deg, #3b82f6, #8b5cf6);
        }

        .message.user .message-avatar {
          background: linear-gradient(135deg, #10b981, #059669);
        }

        .message-content {
          flex: 1;
        }

        .message-bubble {
          padding: 1rem 1.25rem;
          border-radius: 16px;
          color: white;
          font-size: 0.95rem;
          line-height: 1.6;
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
        }

        .message.bot .message-bubble {
          background: rgba(59, 130, 246, 0.1);
          border: 1px solid rgba(59, 130, 246, 0.2);
          border-top-left-radius: 4px;
        }

        .message.user .message-bubble {
          background: rgba(16, 185, 129, 0.15);
          border: 1px solid rgba(16, 185, 129, 0.2);
          border-top-right-radius: 4px;
        }

        .message-time {
          font-size: 0.75rem;
          color: rgba(255, 255, 255, 0.4);
          margin-top: 0.5rem;
          font-family: 'Space Mono', monospace;
        }

        .suggestions {
          display: flex;
          flex-wrap: wrap;
          gap: 0.5rem;
          margin-top: 0.75rem;
        }

        .suggestion-chip {
          padding: 0.5rem 1rem;
          background: rgba(255, 255, 255, 0.05);
          border: 1px solid rgba(255, 255, 255, 0.1);
          border-radius: 20px;
          color: rgba(255, 255, 255, 0.8);
          font-size: 0.85rem;
          cursor: pointer;
          transition: all 0.3s ease;
        }

        .suggestion-chip:hover {
          background: rgba(59, 130, 246, 0.2);
          border-color: rgba(59, 130, 246, 0.4);
          color: white;
          transform: translateY(-2px);
        }

        .attached-files {
          display: flex;
          gap: 0.5rem;
          flex-wrap: wrap;
          margin-top: 0.5rem;
        }

        .file-chip {
          padding: 0.4rem 0.75rem;
          background: rgba(139, 92, 246, 0.15);
          border: 1px solid rgba(139, 92, 246, 0.3);
          border-radius: 8px;
          color: rgba(255, 255, 255, 0.9);
          font-size: 0.8rem;
          display: flex;
          align-items: center;
          gap: 0.5rem;
        }

        .service-badge {
          display: inline-block;
          padding: 0.25rem 0.75rem;
          border-radius: 12px;
          font-size: 0.75rem;
          font-weight: 600;
          margin-top: 0.5rem;
          background: rgba(255, 255, 255, 0.1);
          color: white;
          border: 1px solid rgba(255, 255, 255, 0.2);
        }

        .input-container {
          padding: 1.5rem 2rem;
          background: rgba(255, 255, 255, 0.03);
          backdrop-filter: blur(20px);
          border-top: 1px solid rgba(255, 255, 255, 0.1);
          position: relative;
          z-index: 10;
        }

        .selected-service-indicator {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          padding: 0.5rem 1rem;
          background: rgba(255, 255, 255, 0.05);
          border-radius: 12px;
          margin-bottom: 1rem;
          border: 1px solid rgba(255, 255, 255, 0.1);
        }

        .selected-service-indicator span {
          color: rgba(255, 255, 255, 0.8);
          font-size: 0.9rem;
        }

        .clear-service {
          margin-left: auto;
          background: none;
          border: none;
          color: rgba(255, 255, 255, 0.5);
          cursor: pointer;
          padding: 0.25rem;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: color 0.3s ease;
        }

        .clear-service:hover {
          color: rgba(255, 255, 255, 0.8);
        }

        .input-wrapper {
          display: flex;
          gap: 0.75rem;
          align-items: flex-end;
        }

        .input-field {
          flex: 1;
          background: rgba(255, 255, 255, 0.05);
          border: 1px solid rgba(255, 255, 255, 0.1);
          border-radius: 16px;
          padding: 1rem 1.25rem;
          color: white;
          font-size: 0.95rem;
          font-family: 'Outfit', sans-serif;
          resize: none;
          max-height: 120px;
          transition: all 0.3s ease;
        }

        .input-field:focus {
          outline: none;
          border-color: rgba(59, 130, 246, 0.5);
          background: rgba(255, 255, 255, 0.08);
          box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
        }

        .input-field::placeholder {
          color: rgba(255, 255, 255, 0.3);
        }

        .action-button {
          width: 48px;
          height: 48px;
          border-radius: 12px;
          border: none;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: all 0.3s ease;
          flex-shrink: 0;
        }

        .attach-button {
          background: rgba(139, 92, 246, 0.15);
          border: 1px solid rgba(139, 92, 246, 0.3);
          color: #a78bfa;
        }

        .attach-button:hover {
          background: rgba(139, 92, 246, 0.25);
          transform: translateY(-2px);
        }

        .voice-button {
          background: rgba(239, 68, 68, 0.15);
          border: 1px solid rgba(239, 68, 68, 0.3);
          color: #f87171;
        }

        .voice-button.recording {
          background: rgba(239, 68, 68, 0.3);
          animation: recording-pulse 1.5s ease-in-out infinite;
        }

        @keyframes recording-pulse {
          0%, 100% {
            box-shadow: 0 0 0 0 rgba(239, 68, 68, 0.4);
          }
          50% {
            box-shadow: 0 0 0 10px rgba(239, 68, 68, 0);
          }
        }

        .voice-button:hover {
          background: rgba(239, 68, 68, 0.25);
          transform: translateY(-2px);
        }

        .send-button {
          background: linear-gradient(135deg, #3b82f6, #8b5cf6);
          color: white;
          box-shadow: 0 4px 12px rgba(59, 130, 246, 0.3);
        }

        .send-button:hover:not(:disabled) {
          transform: translateY(-2px);
          box-shadow: 0 6px 16px rgba(59, 130, 246, 0.4);
        }

        .send-button:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .loading-indicator {
          display: flex;
          gap: 0.5rem;
          align-items: center;
          padding: 1rem;
        }

        .loading-dot {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          background: rgba(59, 130, 246, 0.6);
          animation: loadingDots 1.4s ease-in-out infinite;
        }

        .loading-dot:nth-child(2) {
          animation-delay: 0.2s;
        }

        .loading-dot:nth-child(3) {
          animation-delay: 0.4s;
        }

        @keyframes loadingDots {
          0%, 80%, 100% {
            opacity: 0.3;
            transform: scale(0.8);
          }
          40% {
            opacity: 1;
            transform: scale(1.2);
          }
        }

        input[type="file"] {
          display: none;
        }
      `}</style>

      {/* Header */}
      <div className="chat-header">
        <div className="header-title">
          <div className="logo-icon">
            <Bot size={20} color="white" />
          </div>
          <h1>Booking Assist</h1>
        </div>
        <button className="menu-button" onClick={() => setShowMenu(!showMenu)}>
          {showMenu ? <X size={20} /> : <Menu size={20} />}
        </button>

        {showMenu && (
          <div className="service-menu">
            {services.map(service => (
              <div
                key={service.id}
                className="service-item"
                onClick={() => handleServiceSelect(service.id)}
              >
                <div
                  className="service-icon"
                  style={{ background: `linear-gradient(135deg, ${service.color}, ${service.color}dd)` }}
                >
                  <service.icon size={20} color="white" />
                </div>
                <span className="service-name">{service.name}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Messages */}
      <div className="messages-container">
        {messages.map(message => (
          <div key={message.id} className={`message ${message.type}`}>
            <div className="message-avatar">
              {message.type === 'bot' ? <Bot size={20} color="white" /> : <User size={20} color="white" />}
            </div>
            <div className="message-content">
              <div className="message-bubble">
                {message.text}
                {message.files && message.files.length > 0 && (
                  <div className="attached-files">
                    {message.files.map((file, idx) => (
                      <div key={idx} className="file-chip">
                        <Paperclip size={14} />
                        {file.file.name}
                      </div>
                    ))}
                  </div>
                )}
                {message.service && (
                  <div className="service-badge">
                    {services.find(s => s.id === message.service)?.name}
                  </div>
                )}
              </div>
              {message.suggestions && (
                <div className="suggestions">
                  {message.suggestions.map((suggestion, idx) => (
                    <button
                      key={idx}
                      className="suggestion-chip"
                      onClick={() => handleSuggestionClick(suggestion)}
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              )}
              <div className="message-time">
                {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </div>
            </div>
          </div>
        ))}
        {isLoading && (
          <div className="message bot">
            <div className="message-avatar">
              <Bot size={20} color="white" />
            </div>
            <div className="loading-indicator">
              <div className="loading-dot"></div>
              <div className="loading-dot"></div>
              <div className="loading-dot"></div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="input-container">
        {selectedService && (
          <div className="selected-service-indicator">
            {React.createElement(services.find(s => s.id === selectedService).icon, { size: 16, color: 'white' })}
            <span>{services.find(s => s.id === selectedService).name} Service</span>
            <button className="clear-service" onClick={() => setSelectedService(null)}>
              <X size={16} />
            </button>
          </div>
        )}
        
        <div className="input-wrapper">
          <button
            className="action-button attach-button"
            onClick={() => fileInputRef.current?.click()}
            title="Attach files"
          >
            <Paperclip size={20} />
          </button>
          <input
            ref={fileInputRef}
            type="file"
            multiple
            onChange={handleFileSelect}
          />

          <textarea
            className="input-field"
            placeholder={
              selectedService === 'hospital' 
                ? "e.g., 'I have chest pain' or 'I want to see Dr. Sarah Johnson'"
                : selectedService === 'hotel'
                ? "e.g., 'Book a room for 25th January' or 'Show me Deluxe Suite for 3 nights'"
                : selectedService === 'shopping'
                ? "e.g., 'Search for wireless headphones' or 'Track order ORD-2025001'"
                : "Describe what you're looking for..."
            }
            value={inputMessage}
            onChange={(e) => setInputMessage(e.target.value)}
            onKeyPress={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSendMessage();
              }
            }}
            rows={1}
          />

          <button
            className={`action-button voice-button ${isRecording ? 'recording' : ''}`}
            onClick={isRecording ? stopRecording : startRecording}
            title={isRecording ? 'Stop recording' : 'Start voice input'}
          >
            {isRecording ? <MicOff size={20} /> : <Mic size={20} />}
          </button>

          <button
            className="action-button send-button"
            onClick={handleSendMessage}
            disabled={!inputMessage.trim() && attachedFiles.length === 0}
            title="Send message"
          >
            <Send size={20} />
          </button>
        </div>

        {attachedFiles.length > 0 && (
          <div className="attached-files" style={{ marginTop: '1rem' }}>
            {attachedFiles.map((file, idx) => (
              <div key={idx} className="file-chip">
                <Paperclip size={14} />
                {file.file.name}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default ChatBot;

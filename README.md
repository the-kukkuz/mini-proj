# SmartAssist AI Chatbot

A modern, feature-rich chatbot interface built with React and Vite, designed for hospital bookings, hotel reservations, and shopping assistance.

## Features

- 🎤 **Voice Input** - Speak your messages using the microphone button
- 📎 **File Attachments** - Upload documents, images, and other files
- 🏥 **Multiple Services** - Hospital, Hotel, and Shopping integrations
- 💬 **Smart Suggestions** - Context-aware quick reply options
- 🎨 **Modern UI** - Beautiful gradient design with smooth animations
- ⚡ **Real-time Chat** - Fast, responsive messaging experience

## Getting Started

### Prerequisites

- Node.js (v16 or higher)
- npm or yarn

### Installation

1. Install dependencies:
```bash
npm install
```

2. Start the development server:
```bash
npm run dev
```

3. Open your browser to `http://localhost:3000`

### Build for Production

```bash
npm run build
```

## Backend Integration

The chatbot is designed to connect to your backend API. Below are the endpoints you need to implement:

### API Endpoints

#### 1. Send Chat Message
```
POST /api/chat
Content-Type: application/json

Request Body:
{
  "message": "I need to book a doctor's appointment",
  "context": {
    "service": "hospital",  // Optional: "hospital" | "hotel" | "shopping"
    "files": []             // Optional: Array of file IDs
  }
}

Response:
{
  "response": "I'd be happy to help you book an appointment. What specialty are you looking for?",
  "suggestions": ["General Physician", "Specialist", "Emergency"]
}
```

#### 2. Voice Transcription
```
POST /api/voice/transcribe
Content-Type: multipart/form-data

Request Body:
- audio: (audio file, webm format)

Response:
{
  "text": "I want to book a hotel room for next week"
}
```

#### 3. File Upload
```
POST /api/upload
Content-Type: multipart/form-data

Request Body:
- files: (one or more files)

Response:
{
  "fileIds": ["file_1234567890_0", "file_1234567890_1"],
  "urls": ["https://your-cdn.com/file1.pdf", "https://your-cdn.com/file2.jpg"]
}
```

#### 4. Service Options
```
GET /api/services/hospital/options
GET /api/services/hotel/options
GET /api/services/shop/options

Response:
{
  "options": ["Schedule Appointment", "View Doctors", "Medical Records", "Emergency"]
}
```

### Example Backend Implementation (Node.js/Express)

```javascript
const express = require('express');
const multer = require('multer');
const app = express();

// Middleware
app.use(express.json());
const upload = multer({ dest: 'uploads/' });

// Chat endpoint
app.post('/api/chat', async (req, res) => {
  const { message, context } = req.body;
  
  // Process message with your AI/logic
  const response = await processChatMessage(message, context);
  
  res.json({
    response: response.text,
    suggestions: response.suggestions
  });
});

// Voice transcription endpoint
app.post('/api/voice/transcribe', upload.single('audio'), async (req, res) => {
  const audioFile = req.file;
  
  // Use speech-to-text service (Google Cloud, AWS Transcribe, etc.)
  const transcription = await transcribeAudio(audioFile.path);
  
  res.json({ text: transcription });
});

// File upload endpoint
app.post('/api/upload', upload.array('files'), async (req, res) => {
  const files = req.files;
  
  // Store files and generate URLs
  const fileData = await storeFiles(files);
  
  res.json({
    fileIds: fileData.ids,
    urls: fileData.urls
  });
});

// Service options endpoint
app.get('/api/services/:service/options', async (req, res) => {
  const { service } = req.params;
  
  const optionsMap = {
    hospital: ['Schedule Appointment', 'View Doctors', 'Medical Records', 'Emergency'],
    hotel: ['Check Availability', 'View Rooms', 'Book Room', 'Amenities'],
    shopping: ['Browse Products', 'View Cart', 'Track Order', 'Returns']
  };
  
  res.json({ options: optionsMap[service] || [] });
});

app.listen(5000, () => {
  console.log('API server running on port 5000');
});
```

## Connecting to Your Backend

In the `chatbot.jsx` file, find the `mockAPI` object and replace the mock functions with actual API calls:

```javascript
// Replace this mock API
const mockAPI = {
  sendMessage: async (message, context) => {
    // Replace with actual API call
    const response = await fetch('https://your-api.com/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message, context })
    });
    return await response.json();
  },
  
  transcribeAudio: async (audioBlob) => {
    const formData = new FormData();
    formData.append('audio', audioBlob);
    
    const response = await fetch('https://your-api.com/api/voice/transcribe', {
      method: 'POST',
      body: formData
    });
    return await response.json();
  },
  
  uploadFiles: async (files) => {
    const formData = new FormData();
    files.forEach(file => formData.append('files', file));
    
    const response = await fetch('https://your-api.com/api/upload', {
      method: 'POST',
      body: formData
    });
    return await response.json();
  },
  
  getServiceOptions: async (service) => {
    const response = await fetch(`https://your-api.com/api/services/${service}/options`);
    return await response.json();
  }
};
```

## Environment Variables

Create a `.env` file in the root directory:

```env
VITE_API_BASE_URL=https://your-api.com
VITE_WS_URL=wss://your-api.com/ws  # Optional: for WebSocket support
```

Access in your code:
```javascript
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;
```

## Project Structure

```
smartassist-chatbot/
├── index.html          # HTML entry point
├── main.jsx           # React entry point
├── chatbot.jsx        # Main chatbot component
├── package.json       # Dependencies
├── vite.config.js     # Vite configuration
└── README.md          # This file
```

## Customization

### Adding New Services

Edit the `services` array in `chatbot.jsx`:

```javascript
const services = [
  { 
    id: 'hospital', 
    name: 'Hospital', 
    icon: Hospital, 
    color: '#ef4444', 
    gradient: 'from-red-500 to-pink-500' 
  },
  // Add your new service here
  { 
    id: 'restaurant', 
    name: 'Restaurant', 
    icon: Utensils, 
    color: '#f59e0b', 
    gradient: 'from-orange-500 to-yellow-500' 
  }
];
```

### Styling

All styles are contained within the component. Modify the `<style>` tag in `chatbot.jsx` to customize:

- Colors and gradients
- Typography
- Animations
- Layout spacing

### Features Toggle

Enable/disable features by modifying the state variables:

```javascript
const [enableVoice, setEnableVoice] = useState(true);
const [enableFileUpload, setEnableFileUpload] = useState(true);
const [enableServices, setEnableServices] = useState(true);
```

## Browser Support

- Chrome/Edge (latest)
- Firefox (latest)
- Safari (latest)
- Opera (latest)

Note: Voice input requires HTTPS in production.

## Testing the Chatbot

The chatbot includes mock API responses for testing. You can:

1. Type messages and see mock responses
2. Click service buttons to see service-specific options
3. Test voice input (returns mock transcription)
4. Attach files (simulated upload)
5. Click suggestion chips for quick replies

## Deployment

### Deploy to Vercel
```bash
npm run build
vercel --prod
```

### Deploy to Netlify
```bash
npm run build
netlify deploy --prod --dir=dist
```

### Deploy to GitHub Pages
Add to `vite.config.js`:
```javascript
export default defineConfig({
  base: '/your-repo-name/',
  // ... rest of config
})
```

## Troubleshooting

### Voice input not working
- Ensure you're using HTTPS (required for microphone access)
- Check browser permissions for microphone access
- Verify MediaRecorder API support

### File uploads failing
- Check file size limits in your backend
- Verify CORS settings on your API
- Ensure proper Content-Type headers

### Styling issues
- Clear browser cache
- Check for CSS conflicts
- Verify Google Fonts are loading

## Contributing

Feel free to submit issues and enhancement requests!

## License

MIT License - feel free to use this in your projects.

## Support

For questions or issues, please open an issue on GitHub or contact support.

---

Built with ❤️ using React, Vite, and Lucide Icons

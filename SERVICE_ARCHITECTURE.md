# Chatbot Service Architecture

The chatbot application has been refactored into modular service files for better organization and maintainability.

## File Structure

### 1. **medicalFacilities.jsx**
Healthcare/Medical facility service module

**Exports:**
- `doctors` - Database of 6 doctors with specializations and availability
- `problemToDepartment` - Symptom-to-department mapping for triage
- `emergencyKeywords` - Keywords that trigger emergency protocols
- `assessSymptomSeverity(message)` - Evaluates symptom severity
- `validateSlotAvailability(doctorName, date, time)` - Validates appointment slots
- `handleHospitalWorkflow(message, context)` - Main hospital booking workflow

**Features:**
- Doctor appointment scheduling
- Emergency detection and priority handling
- Symptom-based triage to appropriate departments
- Slot availability validation
- Patient history display

---

### 2. **hotel.jsx**
Hotel booking service module

**Exports:**
- `hotelRooms` - Catalog of 4 room types with pricing and amenities
- `hotelAmenities` - Hotel facilities and services
- `validateRoomBooking(roomType, checkInDate, checkOutDate, numGuests)` - Validates room availability
- `calculateStayCost(roomType, checkInDate, checkOutDate)` - Calculates booking cost
- `handleHotelWorkflow(message, context)` - Main hotel booking workflow

**Features:**
- Multiple room type selection (Deluxe Suite, Standard Room, Family Room, Luxury Penthouse)
- Availability checking
- Cost calculation based on stay duration
- Amenities display
- Booking confirmation

---

### 3. **shopping.jsx**
E-commerce shopping service module

**Exports:**
- `productCatalog` - 5 categories with 25+ products
- `defaultCart` - Shopping cart structure
- `searchProducts(query)` - Search for products
- `getProductsByCategory(category)` - Browse products by category
- `validateOrder(orderId)` - Validate order IDs
- `getRecommendations(purchaseHistory)` - Get product recommendations
- `handleShoppingWorkflow(message, context)` - Main shopping workflow

**Features:**
- Product browsing by category
- Product search functionality
- Order tracking
- Return/refund handling
- Product recommendations

---

### 4. **chatbot.jsx** (Main Component)
Central orchestrator component that:
- Imports service modules
- Manages UI and user interaction
- Routes messages to appropriate service handlers
- Manages conversation state
- Handles user authentication and data persistence
- Provides voice input and file upload capabilities

---

## Service Integration

The main `chatbot.jsx` imports all three service modules:

```javascript
import { handleHospitalWorkflow, doctors as medicalDoctors } from './medicalFacilities.jsx';
import { handleHotelWorkflow, hotelRooms } from './hotel.jsx';
import { handleShoppingWorkflow, productCatalog } from './shopping.jsx';
```

When a user selects a service, the appropriate workflow handler is called:
- Hospital → `handleHospitalWorkflow()`
- Hotel → `handleHotelWorkflow()`
- Shopping → `handleShoppingWorkflow()`

---

## Data Models

### Medical Facilities
- Doctors with departments, availability schedules, active status
- Problem-to-department mappings for triage
- Emergency keyword detection
- Symptom severity assessment

### Hotel
- Room types with pricing, capacity, amenities
- Availability matrices per date
- Amenities catalog

### Shopping
- Product catalog organized by 5 categories
- Product details: price, stock, rating
- Order validation system
- Recommendation engine

---

## Usage

1. User selects a service from the menu
2. User describes their need (appointment, booking, shopping)
3. The corresponding service handler processes the message
4. Bot provides interactive suggestions and guidance
5. User completes their transaction (appointment/booking/purchase)

---

## Benefits of Modular Architecture

✅ **Separation of Concerns** - Each service is independent  
✅ **Easier Maintenance** - Update one service without affecting others  
✅ **Scalability** - Add new services by creating new modules  
✅ **Code Reusability** - Import and use service logic elsewhere  
✅ **Testing** - Test each service independently  
✅ **Collaboration** - Teams can work on different services simultaneously  

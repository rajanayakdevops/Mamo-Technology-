# GST Lookup Feature Documentation

## Overview
The GST lookup feature automatically fetches and verifies Indian GST (GSTIN) details from RapidAPI and auto-fills customer information to streamline data entry.

## How It Works

### 1. Customer Form (CustomersPage.jsx)
- **Location**: Customers → New Customer / Edit Customer
- **Trigger**: When a 15-character GSTIN is entered
- **Auto-fill**: Company name, legal name, address, state, state code

### 2. Invoice Editor (InvoiceEditor.jsx)  
- **Location**: New Invoice → Buyer Information section
- **Trigger**: When a 15-character GSTIN is entered in the buyer's Tax ID field
- **Auto-fill**: Company name, customer name, address, state, place of supply
- **Additional**: Automatically updates tax type (INTRA_STATE/INTER_STATE) based on seller and buyer states

## Features

### Automatic Verification
- ✅ Format validation (15-character GSTIN format)
- ✅ Real-time API lookup when 15 characters are entered
- ✅ Manual "Verify" button for on-demand lookup
- ✅ Loading indicators and status icons
- ✅ Error handling with descriptive messages

### Visual Indicators
- 🔄 **Loading**: Spinner icon while fetching data
- ✅ **Success**: Green checkmark with company verification message
- ❌ **Error**: Red alert icon with error message
- 🔘 **Manual**: Blue "Verify" button when GSTIN is complete but not yet verified

### Auto-fill Capabilities
- Company/Business name
- Legal name  
- Complete address (building, street, location, district, pincode)
- State and state code
- Country (automatically set to India)
- GST status verification

### Smart Integration
- **Place of Supply**: Automatically updates based on GSTIN state code
- **Tax Type**: Auto-determines INTRA_STATE vs INTER_STATE based on seller/buyer locations
- **Customer Selection**: Shows verified status when selecting saved customers with GSTIN
- **State Reset**: Clears verification status when manually editing GSTIN

## API Configuration

### Backend Endpoint
```
GET /api/gst-verify/:gstin
```

### Supported APIs (RapidAPI)
1. GST Return Status API
2. GST Verification API  
3. Indian GST API
4. Multiple fallback endpoints for reliability

### Environment Setup
```env
# RapidAPI Configuration
RAPIDAPI_KEY=your_rapidapi_key_here
```

### Security
- ✅ Requires authentication (JWT token)
- ✅ Rate limiting applied
- ✅ Input validation and sanitization
- ✅ Error logging for debugging

## Usage Instructions

### For Users
1. **In Customer Form**: Enter 15-digit GSTIN and information fills automatically
2. **In Invoice Editor**: Enter buyer's GSTIN and details populate with tax calculations
3. **Manual Verification**: Click "Verify" button if auto-lookup didn't trigger
4. **Error Handling**: Check error message if GSTIN is invalid or not found

### For Developers
1. **Adding New APIs**: Add endpoints to `gstApiEndpoints` array in server.js
2. **Custom Fields**: Modify the response mapping in `transformedResponse` object
3. **UI Customization**: Update styles and layouts in respective component files
4. **Error Messages**: Customize error handling in try-catch blocks

## State Management

### Frontend State
```javascript
const [gstLoading, setGstLoading] = useState(false);
const [gstStatus, setGstStatus] = useState(""); // "success" | "error" | ""
const [gstMessage, setGstMessage] = useState("");
```

### Backend Response Format
```javascript
{
  gstin: "22AAAAA0000A1Z5",
  tradeName: "Company Trade Name",
  legalName: "Company Legal Name", 
  status: "Active",
  registrationDate: "01/04/2017",
  address: {
    buildingName: "Building Name",
    street: "Street Address", 
    location: "Location",
    district: "District Name",
    state: "State Name",
    pincode: "123456"
  }
}
```

## Error Handling

### Common Errors
- **Invalid Format**: GSTIN doesn't match 15-character format
- **Not Found**: GSTIN not registered or inactive
- **API Limit**: RapidAPI quota exceeded
- **Network**: Connection or timeout issues
- **Authentication**: JWT token expired or invalid

### User-Friendly Messages
- Format validation errors show immediately
- API errors show descriptive messages
- Network errors suggest trying again later
- Success shows company name and status

## Testing

### Manual Testing
1. Test valid GSTIN: `22AAAAA0000A1Z5` (sample format)
2. Test invalid format: `INVALID123` 
3. Test network timeout
4. Test with expired authentication
5. Test manual customer selection with existing GSTIN

### Automated Testing
- Unit tests for format validation
- Integration tests for API calls
- UI tests for loading states and error handling
- End-to-end tests for complete workflow

## Performance Considerations

### Optimization
- ✅ Debounced input (triggers only on complete 15-char entry)
- ✅ Caching could be implemented for repeated lookups
- ✅ Multiple API fallbacks for reliability
- ✅ Client-side format validation before API calls

### Rate Limiting
- Server-side rate limiting prevents abuse
- Client shows appropriate messages when limits hit
- Graceful degradation if APIs unavailable

## Future Enhancements

### Potential Improvements
- [ ] Offline GSTIN database for basic validation
- [ ] Bulk GSTIN verification for multiple customers
- [ ] GSTIN history and change tracking
- [ ] Integration with additional government APIs
- [ ] Caching layer for frequently accessed GSTINs
- [ ] Enhanced error recovery and retry logic

### Integration Opportunities
- [ ] Link with e-invoicing systems
- [ ] Connect to GST return filing systems
- [ ] Integration with accounting software
- [ ] Vendor verification workflows

## Troubleshooting

### Common Issues
1. **No Auto-fill**: Check RAPIDAPI_KEY configuration
2. **Invalid GSTIN**: Verify format and registration status
3. **API Errors**: Check RapidAPI subscription and quota
4. **Authentication**: Ensure user is logged in with valid session
5. **Network**: Check internet connection and server status

### Debug Steps
1. Check browser console for JavaScript errors
2. Check server logs for API call details
3. Verify environment variables are loaded
4. Test API endpoints directly with tools like Postman
5. Check network requests in browser developer tools

---

## Summary

The GST lookup feature provides seamless integration with Indian GST verification services, automatically filling customer and buyer information to reduce manual data entry and improve accuracy. It includes comprehensive error handling, visual feedback, and smart integration with existing tax calculation workflows.
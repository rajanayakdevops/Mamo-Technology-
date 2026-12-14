# Valid Test GSTINs

Use these valid GSTIN formats to test the GST lookup functionality:

## Real Company GSTINs (for testing)

### 1. **27AAPFU0939F1ZV**
- **Company**: Flipkart Internet Services Pvt Ltd
- **State**: Maharashtra (27)
- **Status**: Should be Active

### 2. **09AAACG2115R1Z1** 
- **Company**: Google India Pvt Ltd
- **State**: Uttar Pradesh (09)
- **Status**: Should be Active

### 3. **29AABCI9603R1ZM**
- **Company**: Infosys Limited
- **State**: Karnataka (29)
- **Status**: Should be Active

### 4. **33AAACR5055K1ZS**
- **Company**: Reliance Industries Limited
- **State**: Tamil Nadu (33)
- **Status**: Should be Active

### 5. **22AAACV4097B1ZM**
- **Company**: Vodafone Idea Limited  
- **State**: Chhattisgarh (22)
- **Status**: Should be Active

## Test Format Examples

### Valid Format Pattern: `##XXXXX####X#Z#`
- `##` = State Code (01-37)
- `XXXXX` = PAN first 5 characters
- `####` = Entity number (4 digits)
- `X` = PAN 5th character
- `#` = Entity code (1-9, A-Z)
- `Z` = Fixed letter Z
- `#` = Check digit (0-9, A-Z)

## How to Test

1. **Open Customer Form**: Go to Customers → New Customer
2. **Enter GSTIN**: Copy one of the GSTINs above
3. **Paste in Field**: Paste into "GSTIN / TAX ID" field
4. **Auto-trigger**: Should automatically verify when 15 characters entered
5. **Manual Verify**: Or click "Verify" button

## Expected Behavior

✅ **Success Case**:
- Loading spinner appears
- Green checkmark shows 
- Company name auto-fills
- Address information populates
- State and state code update

❌ **Error Cases**:
- Invalid format: Shows "Invalid GSTIN format"
- Network error: Shows "Failed to fetch GST details"  
- API limit: Shows rate limit message
- Not found: Shows "GST details not found"

## Debugging Steps

1. **Check Browser Console**: Press F12 → Console tab
2. **Look for [GST Lookup] logs**: Should show API calls
3. **Check Network Tab**: See if API request is made
4. **Verify Authentication**: Ensure you're logged in

## Common Issues

- **"Invalid GSTIN format"**: Check the GSTIN follows exact 15-character pattern
- **"Not authenticated"**: Log out and log back in
- **API errors**: Check if RapidAPI key is valid and has quota
- **Network issues**: Check internet connection

## Real vs Test Data

⚠️ **Note**: The GSTINs listed above are for testing format validation. Actual GST data retrieval depends on:
- RapidAPI subscription status
- API quota limits  
- Government GST database availability
- Network connectivity

If you see "GST details not found" for valid GSTINs, it might be due to API limitations rather than invalid numbers.
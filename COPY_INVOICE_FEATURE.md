# Copy Invoice Button in Invoice Editor - Feature Update

## Summary

Added a "Copy Invoice" button directly inside the invoice editor interface, allowing users to quickly duplicate invoices while editing.

## Changes Made

### 1. Updated `CreateInvoicePage` Component (App.jsx)

**Added:**
- New prop: `onCopy` - callback function for copy action
- Copy button in the Topbar actions area
- Button only appears for **saved invoices** (when `invoice.savedAt` exists)
- Positioned between "Back" and "Save Invoice" buttons

**Button Features:**
- Icon: Copy icon (from lucide-react)
- Style: Secondary button (matches "Back" button style)
- Tooltip: "Create a copy of this invoice"
- Conditional rendering: Only shows for existing (saved) invoices

### 2. Wired Up `handleCopyInvoice` Function

**Connected:**
- Passed `onCopy={() => handleCopyInvoice(currentInvoice)}` to CreateInvoicePage
- Uses existing `handleCopyInvoice` logic (no changes needed)

## How It Works

### User Flow:
1. User opens an existing invoice in the editor
2. "Copy" button appears in the top action bar (between "Back" and "Save")
3. User clicks "Copy"
4. System creates a duplicate with:
   - New invoice ID
   - New sequential invoice number
   - Today's date
   - Status reset to "Unpaid"
   - Same buyer, items, and settings
   - Linked to current financial year
5. User is kept in editor with the new copy ready to edit

### Technical Flow:
```javascript
// When user clicks Copy button:
onCopy={() => handleCopyInvoice(currentInvoice)}

// handleCopyInvoice creates a copy:
- Generates new invoice number
- Resets dates and payment status
- Copies all buyer/item data
- Creates new unique IDs
- Opens in editor immediately
```

## Visual Layout

```
┌────────────────────────────────────────────────────────┐
│  Invoice Editor                     INV-DD-001-2026/27 │
│  ┌─────────┐  ┌──────┐  ┌──────────────┐             │
│  │ ← Back  │  │ Copy │  │ Save Invoice │             │
│  └─────────┘  └──────┘  └──────────────┘             │
└────────────────────────────────────────────────────────┘
              ↑
         New button!
```

## Benefits

1. **Faster Workflow**: No need to go back to invoice list to copy
2. **Context Preservation**: Stay in editor while duplicating
3. **Intuitive UX**: Copy button appears where users expect it
4. **Consistent Design**: Matches existing button styles
5. **Smart Display**: Only shows for saved invoices (prevents confusion)

## Edge Cases Handled

✅ **New Invoice**: Button hidden (can't copy unsaved invoice)
✅ **Saved Invoice**: Button visible and functional
✅ **After Copying**: New invoice immediately loads in editor
✅ **Financial Year**: Automatically links to active FY

## Testing Checklist

- [ ] Open existing invoice → Copy button visible
- [ ] Create new invoice → Copy button hidden
- [ ] Click Copy → Creates duplicate with new number
- [ ] Verify copied invoice has today's date
- [ ] Verify copied invoice status is "Unpaid"
- [ ] Verify buyer and items are preserved
- [ ] Verify new invoice is editable immediately
- [ ] Save copied invoice → Works correctly

## Code Quality

- ✅ No breaking changes
- ✅ Reuses existing copy logic
- ✅ Follows existing code patterns
- ✅ Maintains consistency with invoice list copy feature
- ✅ Clean conditional rendering
- ✅ Proper prop passing

## Before & After

### Before:
- Copy button only in invoice list table
- Users had to: View invoice → Go back → Find in list → Click copy

### After:
- Copy button in both invoice list AND editor
- Users can: View invoice → Click copy (stay in editor)

## Related Features

This complements the existing copy functionality:
- **Invoice List Copy**: Creates copy and stays on list page
- **Editor Copy** (NEW): Creates copy and stays in editor

Both use the same `handleCopyInvoice` logic for consistency.

---

**Feature Status**: ✅ Complete and Ready to Test
**Breaking Changes**: None
**Migration Required**: None

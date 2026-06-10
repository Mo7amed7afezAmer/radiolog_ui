# dnd-kit Sortable Implementation

## Overview
The radiology reporting workstation has been upgraded from native HTML5 drag-and-drop to **dnd-kit**, a modern, accessible, and performant drag-and-drop toolkit. This provides a significantly better user experience with enhanced accessibility, touch support, and keyboard interactions.

## What Changed

### Before: HTML5 Native Drag-and-Drop
```javascript
// Old approach: manual state management
const [draggedIndex, setDraggedIndex] = useState(null);
const [dragOverIndex, setDragOverIndex] = useState(null);

<div draggable={!isSigned}
  onDragStart={(e) => setDraggedIndex(index)}
  onDragOver={(e) => setDragOverIndex(index)}
  onDrop={(e) => handleDrop(e, index)}
>
```

**Issues with native approach:**
- Limited accessibility for keyboard users
- Poor touch device support (mobile, tablets)
- Manual state management complexity
- Browser inconsistencies across devices
- Limited visual feedback options
- No built-in collision detection

### After: dnd-kit Sortable
```javascript
// New approach: declarative drag-and-drop
<DndContext onDragEnd={handleDragEnd}>
  <SortableContext items={nodeIds} strategy={verticalListSortingStrategy}>
    <SortableReportNode {...props} />
  </SortableContext>
</DndContext>

function SortableReportNode() {
  const { attributes, listeners, transform } = useSortable({ id: node.id });
  return <div {...attributes} {...listeners} />
}
```

**Benefits of dnd-kit:**
- Built-in keyboard accessibility (arrow keys, spacebar)
- Excellent touch device support
- Simple, declarative API
- Automatic DOM diffing
- Sub-millisecond drag performance
- Customizable collision detection
- Active drag state awareness
- No dependency on external browser APIs (works in iframes, web workers)

## Architecture

### File Structure
```
components/workstation/
├── ReportPanel.tsx                    # Main workstation component
├── SortableReportNodes.tsx           # NEW: dnd-kit integration
└── (other components)

styles/workstation/
├── ReportPanel.module.css             # Updated for dnd-kit states
└── (other styles)
```

### Key Components

#### 1. SortableReportNodesContainer
The main container that sets up the dnd-kit context:

```typescript
<DndContext
  sensors={sensors}                    // Pointer + Keyboard
  collisionDetection={closestCenter}   // Smart drop zones
  onDragStart={handleDragStart}        // Optional: custom start logic
  onDragEnd={handleDragEnd}            // Main: update node order
>
  <SortableContext items={nodeIds} strategy={verticalListSortingStrategy}>
    {/* Individual sortable nodes */}
  </SortableContext>
</DndContext>
```

**Sensors Configuration:**
- **PointerSensor**: Handles mouse, pen, and touch with 8px activation distance
- **KeyboardSensor**: Enables arrow key navigation and spacebar to activate/release

**Collision Detection:**
- **closestCenter**: Finds the closest droppable based on element centers
- Intelligent: doesn't require explicit drop zones

#### 2. SortableReportNode
Individual draggable/sortable report node:

```typescript
const { attributes, listeners, transform, isDragging, isOver } = useSortable({ 
  id: node.id,
  disabled: isSigned  // Disable drag when report is signed
});

// CSS transform applied automatically
style={{ transform: CSS.Transform.toString(transform) }}

// Drag handle only accepts drag events
<div {...attributes} {...listeners}>
  <GripVertical />
</div>
```

**Hook Return Values:**
- `attributes`: Props for accessibility (role, aria-*, etc)
- `listeners`: Event handlers for drag interactions
- `transform`: CSS transform to position element during drag
- `isDragging`: Is this item currently being dragged
- `isOver`: Is this item the current drop target

#### 3. ReportPanel Integration
ReportPanel now delegates node rendering to the new sortable component:

```typescript
<SortableReportNodesContainer
  nodes={nodes}
  isSigned={isSigned}
  displayMode={displayMode}
  onNodesReorder={handleNodesReorder}  // Replaces old handleDrop
  onNodeChange={handleNodeChange}
  onDeleteNode={deleteNode}
  // ... other props
/>
```

**New Handler:**
```typescript
const handleNodesReorder = (reorderedNodes: ReportNode[]) => {
  setNodes(reorderedNodes);
  showFeedback('Sections reordered.', 'info');
};
```

## Accessibility Features

### Keyboard Navigation
- **Arrow Keys**: Move focused item up/down in the list
- **Spacebar**: Activate/release drag when focused on drag handle
- **Escape**: Cancel ongoing drag operation
- **Tab**: Focus navigation through all interactive elements

### Screen Reader Support
dnd-kit automatically provides:
- ARIA live regions for drop target announcements
- Semantic role attributes
- Descriptive text for draggable items
- Status updates during drag operations

### Touch Support
- Works seamlessly on mobile and tablet devices
- Long-press gesture to initiate drag (configurable)
- Smooth gesture handling
- Works in viewport-constrained contexts

## CSS Styling

### Updated Classes

#### Visual States
```css
/* Node dragging state (opacity change) */
.nodeDragging { opacity: 0.5; }

/* Node is over drop zone */
.nodeDragOver { 
  border-color: var(--accent);
  background: var(--accent-dim);
}
```

#### Transform Application
dnd-kit automatically applies transforms via `CSS.Transform.toString()`:
```typescript
style={{ transform: CSS.Transform.toString(transform) }}
// Produces: "translate3d(0, 50px, 0)" or similar
```

## Performance Optimizations

### 1. Collision Detection
- **closestCenter**: O(n) but typically much faster than alternatives
- Minimizes recalculations during drag

### 2. Transform Updates
- Uses browser `transform` property (no layout thrashing)
- Sub-millisecond performance even with hundreds of items
- GPU-accelerated when available

### 3. Memoization
- SortableReportNode uses proper React keys
- Parent passes stable references to callbacks
- Minimal re-renders during drag

## Migration Guide

### For Developers

If you need to extend the drag-and-drop functionality:

#### Adding Custom Collision Detection
```typescript
import { pointerWithin } from '@dnd-kit/core';

<DndContext collisionDetection={pointerWithin}>
  {/* ... */}
</DndContext>
```

#### Custom Sensor Configuration
```typescript
const sensors = useSensors(
  useSensor(PointerSensor, {
    distance: 10,  // Increase activation distance
  }),
  useSensor(KeyboardSensor, {
    coordinateGetter: sortableKeyboardCoordinates,
  })
);
```

#### Adding Animation
```typescript
import { CSS } from '@dnd-kit/utilities';
import { Transition } from '@dnd-kit/core';

<SortableContext 
  items={nodeIds}
  strategy={verticalListSortingStrategy}
  transition={undefined}  // Remove default transition
>
  {/* Use CSS transitions instead */}
</SortableContext>
```

## Browser Support

dnd-kit works in all modern browsers:
- Chrome/Edge 90+
- Firefox 88+
- Safari 14+
- Mobile Safari 14+
- Chrome Mobile (Android)

For older browsers, the drag functionality will gracefully degrade (drag will not work, but the app remains functional).

## Testing

### Manual Testing
1. **Basic Drag**: Click and drag report section
2. **Touch Drag**: Long-press on mobile device
3. **Keyboard**: Tab to section, press spacebar, use arrow keys
4. **Accessibility**: Use screen reader to navigate

### Programmatic Testing
```typescript
// Test if node is being dragged
if (isDragging) {
  // Node is currently being dragged
}

// Test if this is the drop target
if (isOver) {
  // This node is the current drop zone
}
```

## Dependencies

```json
{
  "@dnd-kit/core": "^6.x",
  "@dnd-kit/sortable": "^8.x",
  "@dnd-kit/utilities": "^3.x",
  "@dnd-kit/modifiers": "^6.x"
}
```

All dependencies are peer dependencies of React 18+. No additional configuration needed.

## Future Enhancements

Possible improvements for future iterations:

1. **Multi-select Drag**: Select multiple sections and drag together
2. **Drag Animation**: Add spring animations during drag
3. **Drop Animations**: Smooth animations when dropping
4. **Custom Modifiers**: Add restrictions (e.g., "can't drag above first item")
5. **Nested Sorting**: If report structure becomes hierarchical
6. **Copy-on-Drag**: Duplicate sections while dragging with modifier key
7. **Drag Preview**: Custom drag image (currently uses default)

## Troubleshooting

### Drag doesn't work
- Check if `isSigned` prop is `true` (drag is disabled when signed)
- Verify `node.id` is unique across all nodes
- Check browser console for errors

### Touch drag not working
- Ensure `PointerSensor` is configured
- Check if element is not preventing default pointer events
- Some browsers require longer press duration (configurable)

### Performance issues
- Reduce number of nodes being sorted
- Check for excessive re-renders (React DevTools Profiler)
- Consider virtual scrolling for very long lists

### Keyboard navigation not working
- Ensure `KeyboardSensor` is configured
- Check if browser is capturing keyboard events
- Verify no other scripts are preventing key events

## References

- **Official Docs**: https://docs.dnd-kit.com/
- **GitHub**: https://github.com/clauderic/dnd-kit
- **Examples**: https://examples.dnd-kit.com/
- **Issue Tracker**: https://github.com/clauderic/dnd-kit/issues

## Code Examples

### Basic Usage
See `components/workstation/SortableReportNodes.tsx` for complete implementation.

### Custom Handler
```typescript
const handleDragEnd = (event: DragEndEvent) => {
  const { active, over } = event;
  
  if (over && active.id !== over.id) {
    // Reorder nodes
    const oldIndex = nodes.findIndex(n => n.id === active.id);
    const newIndex = nodes.findIndex(n => n.id === over.id);
    const reordered = arrayMove(nodes, oldIndex, newIndex);
    
    // Update state or persist
    setNodes(reordered);
  }
};
```

### Debugging
```typescript
const handleDragStart = (event: DragStartEvent) => {
  console.log('[v0] Drag started:', event.active.id);
};

const handleDragEnd = (event: DragEndEvent) => {
  console.log('[v0] Drag ended:', {
    active: event.active.id,
    over: event.over?.id,
  });
};
```

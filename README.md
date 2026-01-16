# Version Control for Adobe Express

A production-ready Git-style version control system for Adobe Express designs. This add-on enables designers to save named versions, view history, and safely rollback to previous states.

## Features

### ✨ Core Functionality

- **Manual Version Commits**: Save named design versions with descriptive messages
- **Semantic Versioning**: Automatic version numbering (v1.0, v1.1, v2.0, etc.)
- **Visual Timeline**: Beautiful chronological history with snapshot previews
- **Safe Rollback**: Non-destructive rollback that creates new commits (like Git revert)
- **Thumbnail Previews**: Visual snapshots of each version for quick identification

### 🎨 Design Philosophy

- **Calm & Professional**: Minimal, modern UI that feels native to Adobe Express
- **Designer-Focused**: Built for creatives, not developers
- **Safe Experimentation**: Work without fear - all history is preserved
- **Visual First**: See your design evolution at a glance

## Architecture

### Frontend (UI Panel)
- **React Components**: Modular, reusable UI components
- **Storage Service**: Manages commits using Adobe ClientStorage API
- **Thumbnail Service**: Generates preview images using createRenditions API

### Backend (Document Sandbox)
- **Snapshot Service**: Captures document structure and state
- **Document API**: Direct access to Express document model

### Data Flow
1. User creates a commit → Document structure captured in sandbox
2. Thumbnail generated in UI context → Both stored together
3. Rollback → New commit created (non-destructive)

## Project Structure

```
src/
├── ui/
│   ├── components/
│   │   ├── App.jsx          # Main application component
│   │   ├── Header.jsx       # Project name and version badge
│   │   ├── CommitPanel.jsx  # Commit message input
│   │   ├── HistoryTimeline.jsx  # Version history display
│   │   └── RollbackModal.jsx    # Rollback confirmation
│   └── services/
│       ├── storage.js        # ClientStorage wrapper
│       ├── versionService.js # Version numbering logic
│       └── thumbnailService.js # Thumbnail generation
└── sandbox/
    ├── code.js               # Sandbox entry point
    └── services/
        └── snapshotService.js # Document capture logic
```

## Setup

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Build the add-on**
   ```bash
   npm run build
   ```

3. **Start development server**
   ```bash
   npm run start
   ```

## Usage

### Creating a Version

1. Make changes to your design
2. Enter a commit message describing the changes
3. Click "Save Version" or press Cmd/Ctrl + Enter
4. Your version is saved with a snapshot and thumbnail

### Viewing History

- Scroll through the timeline to see all versions
- Each entry shows:
  - Visual thumbnail preview
  - Version number (e.g., v1.2)
  - Commit message
  - Author and timestamp
  - Current version indicator

### Rolling Back

1. Find the version you want to restore
2. Click "Rollback" button
3. Review the preview and details in the confirmation modal
4. Confirm to create a new commit restoring that state

**Note**: Rollback is non-destructive - your current work is preserved in history.

## Technical Details

### Storage

- Uses Adobe Express ClientStorage API
- Commits stored as JSON with base64-encoded thumbnails
- Persistent across sessions
- Per-user, per-addon storage

### Snapshot Format

Each commit stores:
- `versionId`: Semantic version (e.g., "v1.2")
- `author`: User ID
- `commitMessage`: User-provided description
- `timestamp`: Unix timestamp
- `designSnapshot`: Document structure JSON
- `thumbnailPreview`: Base64-encoded PNG image

### Limitations

- Full document restoration is simplified - complex node relationships may need manual adjustment
- Thumbnails are generated at 400x300px (maintains aspect ratio)
- Storage quota limits apply (ClientStorage has size limits)

## Development

### Key Technologies

- **React 18**: UI framework
- **Adobe Express Add-on SDK**: Platform APIs
- **Express Document SDK**: Document manipulation
- **Spectrum Web Components**: UI components

### API Usage

- `addOnUISdk.app.document.createRenditions()`: Generate thumbnails
- `addOnUISdk.instance.clientStorage`: Persistent storage
- `editor.documentRoot`: Document structure access
- `sandboxProxy`: Communication between UI and sandbox

## Future Enhancements

Potential improvements:
- [ ] Diff visualization between versions
- [ ] Branching and merging
- [ ] Export version history
- [ ] Collaborative version notes
- [ ] Auto-save drafts (optional)
- [ ] Version comparison tool

## License

This project is created for Adobe Express Add-on development.

## Support

For issues or questions, refer to the [Adobe Express Add-on documentation](https://developer.adobe.com/express/add-ons/).

/**
 * Thumbnail service for generating preview images
 * This runs in the UI context where we have access to addOnUISdk
 */

class ThumbnailService {
    constructor(addOnUISdk) {
        this.addOnUISdk = addOnUISdk;
    }

    /**
     * Generate a thumbnail preview of the current design
     * Returns null if thumbnail generation fails (e.g., renditionPreview not enabled)
     */
    async generateThumbnail() {
        try {
            const { app, constants } = this.addOnUISdk;
            
            // Check if renditionPreview is available by checking for the error message
            // If the flag is missing, we'll catch it and return null
            
            // Create a PNG rendition for preview
            const renditions = await app.document.createRenditions(
                {
                    range: constants.Range.entireDocument,
                    format: constants.RenditionFormat.png,
                    requestedSize: {
                        width: 400, // Thumbnail width
                        height: 300  // Thumbnail height (will maintain aspect ratio)
                    }
                },
                constants.RenditionIntent.preview
            );

            // Return the first rendition blob
            if (renditions && renditions.length > 0) {
                return renditions[0].blob;
            }

            console.warn('No renditions generated');
            return null;
        } catch (error) {
            // Check if it's the renditionPreview error
            if (error.message && error.message.includes('renditionPreview')) {
                console.warn('renditionPreview flag not enabled in manifest. Thumbnails will not be available.');
                return null;
            }
            console.error('Error generating thumbnail:', error);
            return null; // Return null instead of throwing to allow graceful degradation
        }
    }
}

export default ThumbnailService;

/**
 * Storage service for managing version control commits
 * Uses Adobe Express ClientStorage API for persistent storage
 */

class StorageService {
    constructor(clientStorage) {
        this.storage = clientStorage;
        this.COMMITS_KEY = 'versionControl_commits';
        this.CURRENT_VERSION_KEY = 'versionControl_currentVersion';
    }

    /**
     * Convert base64 string back to Blob
     */
    base64ToBlob(base64, mimeType = 'image/png') {
        const byteCharacters = atob(base64);
        const byteNumbers = new Array(byteCharacters.length);
        for (let i = 0; i < byteCharacters.length; i++) {
            byteNumbers[i] = byteCharacters.charCodeAt(i);
        }
        const byteArray = new Uint8Array(byteNumbers);
        return new Blob([byteArray], { type: mimeType });
    }

    /**
     * Convert Blob to base64 string
     */
    async blobToBase64(blob) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => {
                const base64 = reader.result.split(',')[1]; // Remove data:image/png;base64, prefix
                resolve(base64);
            };
            reader.onerror = reject;
            reader.readAsDataURL(blob);
        });
    }

    /**
     * Get all commits from storage
     */
    async getCommits() {
        try {
            const commitsData = await this.storage.getItem(this.COMMITS_KEY);
            if (!commitsData) return [];
            
            const commits = JSON.parse(commitsData);
            
            // Convert base64 thumbnails back to Blobs
            return commits.map(commit => {
                if (commit.thumbnailPreviewBase64) {
                    commit.thumbnailPreview = this.base64ToBlob(commit.thumbnailPreviewBase64, 'image/png');
                    delete commit.thumbnailPreviewBase64;
                }
                return commit;
            });
        } catch (error) {
            console.error('Error getting commits:', error);
            return [];
        }
    }

    /**
     * Save commits to storage
     */
    async saveCommits(commits) {
        try {
            // Convert Blob thumbnails to base64 for storage
            const commitsToStore = await Promise.all(commits.map(async (commit) => {
                const commitCopy = { ...commit };
                if (commit.thumbnailPreview instanceof Blob) {
                    commitCopy.thumbnailPreviewBase64 = await this.blobToBase64(commit.thumbnailPreview);
                    delete commitCopy.thumbnailPreview; // Remove blob, store base64 instead
                }
                return commitCopy;
            }));
            
            await this.storage.setItem(this.COMMITS_KEY, JSON.stringify(commitsToStore));
        } catch (error) {
            console.error('Error saving commits:', error);
            throw error;
        }
    }

    /**
     * Add a new commit
     */
    async addCommit(commit) {
        const commits = await this.getCommits();
        commits.unshift(commit); // Add to beginning (newest first)
        await this.saveCommits(commits);
        return commit;
    }

    /**
     * Get current version
     */
    async getCurrentVersion() {
        try {
            const version = await this.storage.getItem(this.CURRENT_VERSION_KEY);
            return version || null;
        } catch (error) {
            console.error('Error getting current version:', error);
            return null;
        }
    }

    /**
     * Set current version
     */
    async setCurrentVersion(versionId) {
        try {
            await this.storage.setItem(this.CURRENT_VERSION_KEY, versionId);
        } catch (error) {
            console.error('Error setting current version:', error);
            throw error;
        }
    }

    /**
     * Get commit by versionId
     */
    async getCommitByVersionId(versionId) {
        const commits = await this.getCommits();
        return commits.find(c => c.versionId === versionId) || null;
    }

    /**
     * Clear all commits (for testing/reset)
     */
    async clearAll() {
        try {
            await this.storage.removeItem(this.COMMITS_KEY);
            await this.storage.removeItem(this.CURRENT_VERSION_KEY);
        } catch (error) {
            console.error('Error clearing storage:', error);
            throw error;
        }
    }
}

export default StorageService;
